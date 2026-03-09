/**
 * World ID Agent Verifier Workflow
 *
 * This CRE workflow orchestrates on-chain World ID verification for AI agents:
 * 1. Receives verification request via HTTP trigger
 * 2. Validates World ID proof with World ID API
 * 3. Submits proof to on-chain verifier contract
 * 4. Returns verification result
 */

import { cre, http, evm, cron } from '@chainlink/cre-sdk-typescript';

// ==================== CONFIGURATION ====================

interface Config {
  // World ID Configuration
  worldIdApiUrl: string;
  worldIdRpId: string;

  // Blockchain Configuration
  chainId: number;
  rpcUrl: string;
  verifierContractAddress: string;

  // Secrets
  privateKey: string; // For signing transactions
  worldIdApiKey: string; // If needed for API calls
}

// ==================== TYPES ====================

interface WorldIDProof {
  protocol_version: string;
  nonce: string;
  action: string;
  responses: Array<{
    identifier: string;
    nullifier: string;
    signal_hash: string;
    expires_at_min: number;
    issuer_schema_id: number;
    credential_genesis_issued_at_min: number;
    proof: string[]; // Array of 5 uint256 values as hex strings
  }>;
}

interface VerificationRequest {
  agentId: string;
  agentName: string;
  owner: string;
  worldIdProof: WorldIDProof;
}

interface VerificationResult {
  success: boolean;
  agentId: string;
  nullifier: string;
  txHash?: string;
  error?: string;
  timestamp: number;
}

// ==================== WORKFLOW HANDLERS ====================

/**
 * HTTP Trigger: Verify agent World ID
 * POST /verify-agent
 */
const httpTrigger = http.Trigger({
  path: '/verify-agent',
  method: 'POST',
});

cre.Handler(httpTrigger, async (runtime, request) => {
  const config = runtime.getConfig<Config>();

  try {
    // Parse request body
    const body: VerificationRequest = JSON.parse(request.body);
    const { agentId, agentName, owner, worldIdProof } = body;

    runtime.log(`🔍 Verifying agent: ${agentId}`);

    // Step 1: Validate with World ID API
    const apiValidation = await validateWithWorldIDAPI(
      runtime,
      config,
      worldIdProof
    );

    if (!apiValidation.success) {
      runtime.log(`❌ World ID API validation failed: ${apiValidation.error}`);
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          error: apiValidation.error,
        }),
      };
    }

    runtime.log(`✅ World ID API validation passed`);

    // Step 2: Submit to on-chain verifier
    const onchainResult = await submitToOnchainVerifier(
      runtime,
      config,
      agentId,
      agentName,
      owner,
      worldIdProof
    );

    if (!onchainResult.success) {
      runtime.log(`❌ On-chain verification failed: ${onchainResult.error}`);
      return {
        statusCode: 500,
        body: JSON.stringify({
          success: false,
          error: onchainResult.error,
        }),
      };
    }

    runtime.log(`✅ On-chain verification successful: ${onchainResult.txHash}`);

    // Return success response
    const result: VerificationResult = {
      success: true,
      agentId,
      nullifier: worldIdProof.responses[0].nullifier,
      txHash: onchainResult.txHash,
      timestamp: Date.now(),
    };

    return {
      statusCode: 200,
      body: JSON.stringify(result),
    };
  } catch (error: any) {
    runtime.log(`❌ Workflow error: ${error.message}`);
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: error.message,
      }),
    };
  }
});

/**
 * Cron Trigger: Check and sync verification status
 * Runs every hour to ensure on-chain state is synced
 */
const cronTrigger = cron.Trigger({
  schedule: '0 * * * *', // Every hour
});

cre.Handler(cronTrigger, async (runtime) => {
  const config = runtime.getConfig<Config>();

  runtime.log('🔄 Running verification status sync...');

  // Query recent verification events from contract
  const evmClient = evm.Client({
    chainId: config.chainId,
    rpcUrl: config.rpcUrl,
  });

  // Get recent AgentVerified events
  const currentBlock = await evmClient.getBlockNumber().result();
  const fromBlock = currentBlock - 1000n; // Last ~1000 blocks

  const logs = await evmClient
    .getLogs({
      address: config.verifierContractAddress,
      fromBlock,
      toBlock: currentBlock,
      topics: [
        // AgentVerified event signature
        '0x' +
          Buffer.from('AgentVerified(string,uint256,string,uint256)').toString(
            'hex'
          ),
      ],
    })
    .result();

  runtime.log(
    `📊 Found ${logs.length} verification events in last 1000 blocks`
  );

  return {
    syncedEvents: logs.length,
    fromBlock: fromBlock.toString(),
    toBlock: currentBlock.toString(),
  };
});

// ==================== HELPER FUNCTIONS ====================

/**
 * Validate World ID proof with World ID API
 */
async function validateWithWorldIDAPI(
  runtime: any,
  config: Config,
  proof: WorldIDProof
): Promise<{ success: boolean; error?: string }> {
  const httpClient = http.Client();

  try {
    const response = await httpClient
      .fetch({
        url: `${config.worldIdApiUrl}/api/v4/verify/${config.worldIdRpId}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(proof),
      })
      .result();

    if (response.statusCode !== 200) {
      const errorBody = JSON.parse(response.body);
      return {
        success: false,
        error: errorBody.detail || errorBody.error || 'API validation failed',
      };
    }

    const result = JSON.parse(response.body);
    return {
      success: result.success === true,
      error: result.success ? undefined : 'API returned success=false',
    };
  } catch (error: any) {
    return {
      success: false,
      error: `API call failed: ${error.message}`,
    };
  }
}

/**
 * Submit verification to on-chain contract
 */
async function submitToOnchainVerifier(
  runtime: any,
  config: Config,
  agentId: string,
  agentName: string,
  owner: string,
  proof: WorldIDProof
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  const evmClient = evm.Client({
    chainId: config.chainId,
    rpcUrl: config.rpcUrl,
  });

  try {
    const response = proof.responses[0];

    // Convert action to uint256 (keccak256 hash)
    const actionHash = evmClient.keccak256(proof.action);

    // Parse RP ID to uint64
    const rpId = parseInt(config.worldIdRpId.replace('rp_', ''), 16);

    // Parse nonce to uint256
    const nonceHash = evmClient.keccak256(proof.nonce);

    // Create signal hash from agent metadata
    const signal = `${agentId}:${agentName}:${owner}`;
    const signalHash = evmClient.keccak256(signal);

    // Parse proof array (5 uint256 values)
    const proofArray = response.proof.slice(0, 5);

    // Encode function call
    const calldata = evmClient.encodeFunctionData({
      abi: VERIFIER_ABI,
      functionName: 'verifyAndRegisterAgent',
      args: [
        agentId,
        BigInt(response.nullifier),
        BigInt(actionHash),
        BigInt(rpId),
        BigInt(nonceHash),
        BigInt(signalHash),
        BigInt(response.expires_at_min),
        BigInt(response.issuer_schema_id),
        BigInt(response.credential_genesis_issued_at_min || 0),
        proofArray.map((p: string) => BigInt(p)),
        response.identifier, // verification level
      ],
    });

    // Submit transaction
    const privateKey = await runtime.getSecret(config.privateKey);

    const txHash = await evmClient
      .sendTransaction({
        to: config.verifierContractAddress,
        data: calldata,
        privateKey,
      })
      .result();

    runtime.log(`📝 Transaction submitted: ${txHash}`);

    // Wait for confirmation
    const receipt = await evmClient
      .waitForTransactionReceipt({
        hash: txHash,
        confirmations: 1,
      })
      .result();

    if (receipt.status === 'success') {
      return {
        success: true,
        txHash,
      };
    } else {
      return {
        success: false,
        error: 'Transaction reverted',
      };
    }
  } catch (error: any) {
    return {
      success: false,
      error: `On-chain submission failed: ${error.message}`,
    };
  }
}

// ==================== CONTRACT ABI ====================

const VERIFIER_ABI = [
  {
    type: 'function',
    name: 'verifyAndRegisterAgent',
    inputs: [
      { name: 'agentId', type: 'string' },
      { name: 'nullifier', type: 'uint256' },
      { name: 'action', type: 'uint256' },
      { name: 'rpId', type: 'uint64' },
      { name: 'nonce', type: 'uint256' },
      { name: 'signalHash', type: 'uint256' },
      { name: 'expiresAtMin', type: 'uint64' },
      { name: 'issuerSchemaId', type: 'uint64' },
      { name: 'credentialGenesisIssuedAtMin', type: 'uint256' },
      { name: 'proof', type: 'uint256[5]' },
      { name: 'verificationLevel', type: 'string' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'checkAgentVerification',
    inputs: [{ name: 'agentId', type: 'string' }],
    outputs: [
      { name: 'isVerified', type: 'bool' },
      { name: 'nullifier', type: 'uint256' },
      { name: 'verifiedAt', type: 'uint256' },
      { name: 'level', type: 'string' },
    ],
    stateMutability: 'nonpayable',
  },
  {
    type: 'event',
    name: 'AgentVerified',
    inputs: [
      { name: 'agentId', type: 'string', indexed: true },
      { name: 'nullifier', type: 'uint256', indexed: true },
      { name: 'verificationLevel', type: 'string', indexed: false },
      { name: 'timestamp', type: 'uint256', indexed: false },
    ],
  },
] as const;

export default cre.Workflow({
  name: 'worldid-agent-verifier',
  version: '1.0.0',
  description:
    'On-chain World ID verification for AI agents using Chainlink CRE',
});

/**
 * Agent Executor Workflow - Main Entry Point
 * HTTP-triggered workflow that executes AI agent tasks using Gemini AI
 */

import {
  HTTPCapability,
  HTTPClient,
  EVMClient,
  handler,
  Runner,
  encodeCallMsg,
  LAST_FINALIZED_BLOCK_NUMBER,
  type Runtime,
  type HTTPPayload,
  bytesToHex,
  hexToBase64, sendErrorResponse,
} from '@chainlink/cre-sdk';
import { z } from 'zod';
import { type Address, zeroAddress } from 'viem';

// Config schema
const configSchema = z.object({
  authorizedEVMAddress: z.string(),
  geminiApiEndpoint: z.string(),
  geminiModel: z.string().default('gemini-2.5-flash'),
  ipfsGateway: z.string(),
  agentRegistryAddress: z.string(),
  x402PaymentHubAddress: z.string(),
  chainSelectorName: z.string(),
  maxExecutionTime: z.number().default(30),
  geminiTimeout: z.number().default(30),
});

type Config = z.infer<typeof configSchema>;

interface AgentTaskRequest {
  agentId: string;
  taskInput: string;
  paymentId: string;
  userId?: string;
}

interface AgentTaskResult {
  agentId: string;
  taskInput: string;
  result: string;
  timestamp: number;
  executionTime: number;
  ipfsUri?: string;
}

/**
 * Parse HTTP payload
 */
const parsePayload = (payload: HTTPPayload): AgentTaskRequest => {
  const bodyText = new TextDecoder().decode(payload.input);
  const data = JSON.parse(bodyText);

  if (!data.agentId || !data.taskInput || !data.paymentId) {
    throw new Error(
      'Missing required fields: agentId, taskInput, or paymentId',
    );
  }

  return data as AgentTaskRequest;
};

/**
 * Call Gemini AI API
 */
const callGeminiAI = (
  runtime: Runtime<Config>,
  httpClient: HTTPClient,
  systemPrompt: string,
  taskInput: string,
): string => {
  runtime.log('Calling Gemini AI...');

  // Get API key from secrets
  const apiKey = runtime.getSecret('GEMINI_API_KEY').result();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY secret not found');
  }

  // Prepare request
  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: systemPrompt ? `${systemPrompt}\n\n${taskInput}` : taskInput,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048,
      topP: 0.95,
      topK: 40,
    },
  };

  const url = `${runtime.config.geminiApiEndpoint}/models/${runtime.config.geminiModel}:generateContent?key=${apiKey}`;

  runtime.log(`Gemini API URL: ${url}`);

  // Make API call
  const response = httpClient
    .sendRequest(runtime, {
      url,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: new TextEncoder().encode(JSON.stringify(requestBody)),
      timeout: `${runtime.config.geminiTimeout}s`,
    })
    .result();

  if (response.statusCode !== 200) {
    const errorText = new TextDecoder().decode(response.body);
    runtime.log(`Gemini API error: ${errorText}`);
    throw new Error(`Gemini API returned status ${response.statusCode}`);
  }

  // Parse response
  const responseText = new TextDecoder().decode(response.body);
  const responseData = JSON.parse(responseText);

  const result = responseData.candidates?.[0]?.content?.parts?.[0]?.text || '';

  if (!result) {
    throw new Error('Gemini API returned empty response');
  }

  runtime.log(`Gemini AI response received (${result.length} chars)`);

  return result;
};

/**
 * Store result on IPFS via Pinata
 */
const storeOnIPFS = (
  runtime: Runtime<Config>,
  httpClient: HTTPClient,
  taskResult: Omit<AgentTaskResult, 'ipfsUri'>,
): string => {
  runtime.log('Uploading result to IPFS...');

  // Get Pinata JWT from secrets
  const pinataJWT = runtime.getSecret('PINATA_JWT').result();
  if (!pinataJWT) {
    throw new Error('PINATA_JWT secret not found');
  }

  const uploadData = {
    pinataContent: taskResult,
    pinataMetadata: {
      name: `agent-task-${taskResult.agentId}-${runtime.now()}.json`,
    },
  };

  const response = httpClient
    .sendRequest(runtime, {
      url: 'https://api.pinata.cloud/pinning/pinJSONToIPFS',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pinataJWT}`,
      },
      body: new TextEncoder().encode(JSON.stringify(uploadData)),
    })
    .result();

  if (response.statusCode !== 200) {
    const errorText = new TextDecoder().decode(response.body);
    runtime.log(`IPFS upload error: ${errorText}`);
    throw new Error(`IPFS upload failed with status ${response.statusCode}`);
  }

  const responseData = JSON.parse(new TextDecoder().decode(response.body));
  const ipfsHash = responseData.IpfsHash;
  const ipfsUri = `ipfs://${ipfsHash}`;

  runtime.log(`Result stored on IPFS: ${ipfsUri}`);

  return ipfsUri;
};

/**
 * Main HTTP trigger handler
 */
const onHttpTrigger = (
  runtime: Runtime<Config>,
  payload: HTTPPayload,
): string => {
  const startTime = runtime.now(); // Use runtime.now() for consensus

  runtime.log('=== Agent Executor Workflow Started ===');
  runtime.log(`Payload size: ${payload.input.length} bytes`);

  try {
    // 1. Parse request
    runtime.log('Step 1: Parsing request...');
    const request = parsePayload(payload);
    runtime.log(`Agent ID: ${request.agentId}`);
    runtime.log(`Payment ID: ${request.paymentId}`);
    runtime.log(`User ID: ${request.userId || 'anonymous'}`);

    // 2. Initialize HTTP client
    runtime.log('Step 2: Initializing HTTP client...');
    const httpClient = new HTTPClient();

    // 3. Call Gemini AI
    runtime.log('Step 3: Calling Gemini AI...');
    const systemPrompt = `You are an AI agent executing a task. Provide a helpful and detailed response.`;
    const aiResult = callGeminiAI(
      runtime,
      httpClient,
      systemPrompt,
      request.taskInput,
    );

    // 4. Prepare task result
    runtime.log('Step 4: Preparing task result...');
    const taskResult: Omit<AgentTaskResult, 'ipfsUri'> = {
      agentId: request.agentId,
      taskInput: request.taskInput,
      result: aiResult,
      timestamp: runtime.now(), // Use runtime.now() for consensus
      executionTime: runtime.now() - startTime,
    };

    // 5. Store on IPFS
    runtime.log('Step 5: Storing result on IPFS...');
    const ipfsUri = storeOnIPFS(runtime, httpClient, taskResult);

    const totalExecutionTime = runtime.now() - startTime;

    runtime.log('=== Agent Task Completed Successfully ===');
    runtime.log(`Total execution time: ${totalExecutionTime}ms`);
    runtime.log(`IPFS URI: ${ipfsUri}`);

    // Return success response
    return JSON.stringify({
      success: true,
      result: aiResult,
      ipfsUri,
      executionTime: totalExecutionTime,
      agentId: request.agentId,
      paymentId: request.paymentId,
    });
  } catch (error) {
    const executionTime = runtime.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    runtime.log('=== Agent Task Failed ===');
    runtime.log(`Error: ${errorMessage}`);
    runtime.log(`Execution time: ${executionTime}ms`);

    // Return error response
    return JSON.stringify({
      success: false,
      error: errorMessage,
      executionTime,
    });
  }
};

/**
 * Initialize workflow
 */
const initWorkflow = (config: Config) => {
  const httpTrigger = new HTTPCapability();

  return [
    handler(
      httpTrigger.trigger({
        authorizedKeys: [
          {
            type: 'KEY_TYPE_ECDSA_EVM',
            publicKey: config.authorizedEVMAddress,
          },
        ],
      }),
      onHttpTrigger,
    ),
  ];
};

/**
 * Main entry point
 */
export async function main() {
  const runner = await Runner.newRunner<Config>({ configSchema });
  await runner.run(initWorkflow);
}

main().catch(sendErrorResponse)

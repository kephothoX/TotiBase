/**
 * Agent Executor Workflow Handler
 *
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
} from '@chainlink/cre-sdk';
import { decodeJson } from '@chainlink/cre-sdk';
import { z } from 'zod';
import type { Config } from './config';
import { createLogger, logExecutionTime } from '../shared/logger';
import { retryWithLogging } from '../shared/retry';
import { createPermanentError, ErrorType, formatError } from '../shared/errors';
import type { AgentTaskRequest, AgentTaskResult } from '../shared/types';

// Config schema for validation
const configSchema = z.object({
  authorizedEVMAddress: z.string(),
  geminiApiEndpoint: z.string().url(),
  ipfsGateway: z.string().url(),
  agentRegistryAddress: z.string(),
  x402PaymentHubAddress: z.string(),
  chainSelector: z.string(),
  maxExecutionTime: z.number().default(30),
  geminiTimeout: z.number().default(30),
});

/**
 * Validate request payload
 */
function validateRequest(payload: HTTPPayload): AgentTaskRequest {
  try {
    const requestData = decodeJson<AgentTaskRequest>(payload.input);

    // Validate required fields
    if (
      !requestData.agentId ||
      !requestData.taskInput ||
      !requestData.paymentId
    ) {
      throw createPermanentError(
        'Missing required fields: agentId, taskInput, or paymentId',
        ErrorType.VALIDATION_ERROR,
      );
    }

    return requestData;
  } catch (error) {
    if (error instanceof Error && error.message.includes('JSON')) {
      throw createPermanentError(
        'Invalid JSON payload',
        ErrorType.VALIDATION_ERROR,
      );
    }
    throw error;
  }
}

/**
 * Fetch agent configuration from AgentRegistry
 */
function fetchAgentConfig(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  agentId: string,
): { systemPrompt: string; isActive: boolean } {
  const logger = createLogger('agent-executor', runtime);

  // Call AgentRegistry.getAgent(agentId)
  // Note: This is a simplified version. In production, use proper ABI encoding
  const callData = evmClient
    .callContract(runtime, {
      call: encodeCallMsg({
        from: '0x0000000000000000000000000000000000000000',
        to: runtime.config.agentRegistryAddress,
        data: `0x${agentId}`, // Simplified - should use proper ABI encoding
      }),
      blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
    })
    .result();

  logger.debug('Fetched agent config', { agentId });

  // Parse result (simplified)
  // In production, decode the result properly
  return {
    systemPrompt: 'You are a helpful AI assistant.',
    isActive: true,
  };
}

/**
 * Call Gemini AI API
 */
function callGeminiAI(
  runtime: Runtime<Config>,
  httpClient: HTTPClient,
  systemPrompt: string,
  taskInput: string,
): string {
  const logger = createLogger('agent-executor', runtime);

  // Get Gemini API key from secrets
  const apiKey = runtime.getSecret('GEMINI_API_KEY').result();

  if (!apiKey) {
    throw createPermanentError(
      'GEMINI_API_KEY secret not found',
      ErrorType.CONFIGURATION_ERROR,
    );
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
    },
  };

  logger.info('Calling Gemini AI', {
    promptLength: taskInput.length,
    hasSystemPrompt: !!systemPrompt,
  });

  // Make API call with retry
  const response = retryWithLogging(
    () => {
      return httpClient
        .sendRequest(runtime, {
          url: `${runtime.config.geminiApiEndpoint}?key=${apiKey}`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: new TextEncoder().encode(JSON.stringify(requestBody)),
          timeout: `${runtime.config.geminiTimeout}s`,
        })
        .result();
    },
    (msg, ctx) => logger.warn(msg, ctx),
    { maxRetries: 3 },
  );

  if (response.statusCode !== 200) {
    throw createPermanentError(
      `Gemini API returned status ${response.statusCode}`,
      ErrorType.SERVICE_UNAVAILABLE,
    );
  }

  // Parse response
  const responseText = new TextDecoder().decode(response.body);
  const responseData = JSON.parse(responseText);

  const result = responseData.candidates?.[0]?.content?.parts?.[0]?.text || '';

  if (!result) {
    throw createPermanentError(
      'Gemini API returned empty response',
      ErrorType.SERVICE_UNAVAILABLE,
    );
  }

  logger.info('Gemini AI response received', { resultLength: result.length });

  return result;
}

/**
 * Store result on IPFS
 */
function storeOnIPFS(
  runtime: Runtime<Config>,
  httpClient: HTTPClient,
  taskResult: Omit<AgentTaskResult, 'ipfsUri'>,
): string {
  const logger = createLogger('agent-executor', runtime);

  // Prepare IPFS upload (using Pinata API)
  const pinataJWT = runtime.getSecret('PINATA_JWT').result();

  if (!pinataJWT) {
    throw createPermanentError(
      'PINATA_JWT secret not found',
      ErrorType.CONFIGURATION_ERROR,
    );
  }

  const uploadData = {
    pinataContent: taskResult,
    pinataMetadata: {
      name: `agent-task-${taskResult.agentId}-${Date.now()}.json`,
    },
  };

  logger.info('Uploading result to IPFS');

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
    throw createPermanentError(
      `IPFS upload failed with status ${response.statusCode}`,
      ErrorType.SERVICE_UNAVAILABLE,
    );
  }

  const responseData = JSON.parse(new TextDecoder().decode(response.body));
  const ipfsHash = responseData.IpfsHash;
  const ipfsUri = `ipfs://${ipfsHash}`;

  logger.info('Result stored on IPFS', { ipfsUri });

  return ipfsUri;
}

/**
 * Record task completion in AgentRegistry
 */
function recordTaskCompletion(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  agentId: string,
  success: boolean,
): void {
  const logger = createLogger('agent-executor', runtime);

  logger.info('Recording task completion', { agentId, success });

  // Call AgentRegistry.recordJobCompletion(agentId, success)
  // Note: Simplified version - should use proper ABI encoding
  evmClient
    .callContract(runtime, {
      call: encodeCallMsg({
        from: '0x0000000000000000000000000000000000000000',
        to: runtime.config.agentRegistryAddress,
        data: `0x${agentId}${success ? '01' : '00'}`,
      }),
      blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
    })
    .result();

  logger.info('Task completion recorded');
}

/**
 * Release payment
 */
function releasePayment(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  paymentId: string,
): void {
  const logger = createLogger('agent-executor', runtime);

  logger.info('Releasing payment', { paymentId });

  // Call X402PaymentHub.completePayment(paymentId)
  // Note: Simplified version - should use proper ABI encoding
  evmClient
    .callContract(runtime, {
      call: encodeCallMsg({
        from: '0x0000000000000000000000000000000000000000',
        to: runtime.config.x402PaymentHubAddress,
        data: `0x${paymentId}`,
      }),
      blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
    })
    .result();

  logger.info('Payment released');
}

/**
 * Refund payment on failure
 */
function refundPayment(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  paymentId: string,
): void {
  const logger = createLogger('agent-executor', runtime);

  logger.warn('Refunding payment due to task failure', { paymentId });

  // Call X402PaymentHub.refundPayment(paymentId)
  evmClient
    .callContract(runtime, {
      call: encodeCallMsg({
        from: '0x0000000000000000000000000000000000000000',
        to: runtime.config.x402PaymentHubAddress,
        data: `0x${paymentId}`,
      }),
      blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
    })
    .result();

  logger.info('Payment refunded');
}

/**
 * Main HTTP trigger handler
 */
const onHttpTrigger = (
  runtime: Runtime<Config>,
  payload: HTTPPayload,
): string => {
  const logger = createLogger('agent-executor', runtime);
  const startTime = Date.now();

  logger.info('Agent Executor workflow triggered', {
    payloadSize: payload.input.length,
  });

  try {
    // 1. Validate request
    const request = logExecutionTime(logger, 'Request validation', () =>
      validateRequest(payload),
    );

    logger.info('Processing agent task', {
      agentId: request.agentId,
      paymentId: request.paymentId,
      userId: request.userId,
    });

    // 2. Initialize clients
    const httpClient = new HTTPClient();
    const evmClient = new EVMClient(runtime.config.chainSelector);

    // 3. Fetch agent configuration
    const agentConfig = logExecutionTime(logger, 'Fetch agent config', () =>
      fetchAgentConfig(runtime, evmClient, request.agentId),
    );

    if (!agentConfig.isActive) {
      throw createPermanentError(
        'Agent is not active',
        ErrorType.VALIDATION_ERROR,
        { agentId: request.agentId },
      );
    }

    // 4. Call Gemini AI
    const aiResult = logExecutionTime(logger, 'Gemini AI call', () =>
      callGeminiAI(
        runtime,
        httpClient,
        agentConfig.systemPrompt,
        request.taskInput,
      ),
    );

    // 5. Prepare task result
    const taskResult: Omit<AgentTaskResult, 'ipfsUri'> = {
      agentId: request.agentId,
      taskInput: request.taskInput,
      result: aiResult,
      timestamp: Date.now(),
      executionTime: Date.now() - startTime,
    };

    // 6. Store on IPFS
    const ipfsUri = logExecutionTime(logger, 'IPFS upload', () =>
      storeOnIPFS(runtime, httpClient, taskResult),
    );

    // 7. Record task completion
    logExecutionTime(logger, 'Record task completion', () =>
      recordTaskCompletion(runtime, evmClient, request.agentId, true),
    );

    // 8. Release payment
    logExecutionTime(logger, 'Release payment', () =>
      releasePayment(runtime, evmClient, request.paymentId),
    );

    const totalExecutionTime = Date.now() - startTime;

    logger.info('Agent task completed successfully', {
      agentId: request.agentId,
      executionTime: totalExecutionTime,
      ipfsUri,
    });

    // Return success response
    return JSON.stringify({
      success: true,
      result: aiResult,
      ipfsUri,
      executionTime: totalExecutionTime,
    });
  } catch (error) {
    const executionTime = Date.now() - startTime;
    const err = error instanceof Error ? error : new Error(String(error));

    logger.error('Agent task failed', {
      error: formatError(err),
      executionTime,
    });

    // Attempt to refund payment if we have the payment ID
    try {
      const request = decodeJson<AgentTaskRequest>(payload.input);
      if (request.paymentId) {
        const evmClient = new EVMClient(runtime.config.chainSelector);
        refundPayment(runtime, evmClient, request.paymentId);
      }
    } catch (refundError) {
      logger.error('Failed to refund payment', {
        error:
          refundError instanceof Error
            ? refundError.message
            : String(refundError),
      });
    }

    // Return error response
    return JSON.stringify({
      success: false,
      error: err.message,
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

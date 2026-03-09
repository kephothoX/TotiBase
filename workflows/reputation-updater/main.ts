/**
 * Reputation Updater Workflow Handler
 *
 * Cron-triggered workflow that updates agent reputation scores daily
 */

import {
  CronCapability,
  EVMClient,
  handler,
  Runner,
  encodeCallMsg,
  LAST_FINALIZED_BLOCK_NUMBER,
  type Runtime,
  type CronPayload,
} from '@chainlink/cre-sdk';
import { z } from 'zod';
import type { Config } from './config';
import { createLogger, logExecutionTime } from '../shared/logger';
import { retryWithLogging } from '../shared/retry';
import { createPermanentError, ErrorType, formatError } from '../shared/errors';
import type {
  AgentReputationData,
  ReputationUpdateResult,
} from '../shared/types';

// Config schema for validation
const configSchema = z.object({
  agentRegistryAddress: z.string(),
  chainSelector: z.string(),
  schedule: z.string(),
  successRateWeight: z.number().default(0.7),
  previousScoreWeight: z.number().default(0.3),
  lowPerformanceThreshold: z.number().default(50),
  batchSize: z.number().default(100),
  maxExecutionTime: z.number().default(300),
});

/**
 * Fetch all active agent IDs from AgentRegistry
 */
function fetchActiveAgents(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
): string[] {
  const logger = createLogger('reputation-updater', runtime);

  logger.info('Fetching active agents from AgentRegistry');

  // Call AgentRegistry.getActiveAgents()
  const result = retryWithLogging(
    () => {
      return evmClient
        .callContract(runtime, {
          call: encodeCallMsg({
            from: '0x0000000000000000000000000000000000000000',
            to: runtime.config.agentRegistryAddress,
            data: '0x...', // Simplified - should use proper ABI encoding for getActiveAgents()
          }),
          blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
        })
        .result();
    },
    (msg, ctx) => logger.warn(msg, ctx),
    { maxRetries: 3 },
  );

  // Parse result to extract agent IDs
  // In production, decode the result properly using viem or ethers
  const agentIds: string[] = []; // Should decode from result

  logger.info('Active agents fetched', { count: agentIds.length });

  return agentIds;
}

/**
 * Fetch agent reputation data
 */
function fetchAgentData(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  agentId: string,
): AgentReputationData {
  const logger = createLogger('reputation-updater', runtime);

  // Call AgentRegistry.getAgent(agentId)
  const result = retryWithLogging(
    () => {
      return evmClient
        .callContract(runtime, {
          call: encodeCallMsg({
            from: '0x0000000000000000000000000000000000000000',
            to: runtime.config.agentRegistryAddress,
            data: `0x${agentId}`, // Simplified - should use proper ABI encoding
          }),
          blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
        })
        .result();
    },
    (msg, ctx) => logger.warn(msg, ctx),
    { maxRetries: 3 },
  );

  // Parse agent data
  // In production, decode the result properly
  const agentData: AgentReputationData = {
    agentId,
    totalJobs: BigInt(0), // Should decode from result
    successfulJobs: BigInt(0), // Should decode from result
    currentReputation: BigInt(50), // Should decode from result
    successRate: 0,
    newReputation: 0,
  };

  // Calculate success rate
  if (agentData.totalJobs > BigInt(0)) {
    agentData.successRate =
      (Number(agentData.successfulJobs) / Number(agentData.totalJobs)) * 100;
  }

  return agentData;
}

/**
 * Calculate new reputation score
 */
function calculateNewReputation(
  runtime: Runtime<Config>,
  agentData: AgentReputationData,
): number {
  const { successRateWeight, previousScoreWeight } = runtime.config;

  // If agent has no completed tasks, maintain current reputation
  if (agentData.totalJobs === BigInt(0)) {
    return Number(agentData.currentReputation);
  }

  // Apply weighted formula: (success_rate * 0.7) + (previous_score * 0.3)
  const newReputation =
    agentData.successRate * successRateWeight +
    Number(agentData.currentReputation) * previousScoreWeight;

  // Round to integer and clamp to 0-100 range
  return Math.max(0, Math.min(100, Math.round(newReputation)));
}

/**
 * Update agent reputation in contract
 */
function updateAgentReputation(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  agentId: string,
  newReputation: number,
): void {
  const logger = createLogger('reputation-updater', runtime);

  logger.debug('Updating agent reputation', { agentId, newReputation });

  // Call AgentRegistry.updateReputation(agentId, newReputation)
  retryWithLogging(
    () => {
      return evmClient
        .callContract(runtime, {
          call: encodeCallMsg({
            from: '0x0000000000000000000000000000000000000000',
            to: runtime.config.agentRegistryAddress,
            data: `0x${agentId}${newReputation.toString(16).padStart(64, '0')}`, // Simplified
          }),
          blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
        })
        .result();
    },
    (msg, ctx) => logger.warn(msg, ctx),
    { maxRetries: 3 },
  );
}

/**
 * Process a batch of agents
 */
function processBatch(
  runtime: Runtime<Config>,
  evmClient: EVMClient,
  agentIds: string[],
): ReputationUpdateResult[] {
  const logger = createLogger('reputation-updater', runtime);
  const results: ReputationUpdateResult[] = [];

  for (const agentId of agentIds) {
    try {
      // Fetch agent data
      const agentData = fetchAgentData(runtime, evmClient, agentId);

      // Calculate new reputation
      const newReputation = calculateNewReputation(runtime, agentData);

      // Check if agent should be flagged
      const flagged =
        agentData.successRate < runtime.config.lowPerformanceThreshold &&
        agentData.totalJobs > BigInt(0);

      // Update reputation in contract
      if (newReputation !== Number(agentData.currentReputation)) {
        updateAgentReputation(runtime, evmClient, agentId, newReputation);
      }

      const result: ReputationUpdateResult = {
        agentId,
        oldReputation: Number(agentData.currentReputation),
        newReputation,
        successRate: agentData.successRate,
        flagged,
        timestamp: runtime.now(),
      };

      results.push(result);

      logger.info('Agent reputation updated', {
        agentId,
        oldReputation: result.oldReputation,
        newReputation: result.newReputation,
        successRate: result.successRate.toFixed(2),
        flagged: result.flagged,
      });

      if (flagged) {
        logger.warn('Agent flagged for low performance', {
          agentId,
          successRate: result.successRate.toFixed(2),
          threshold: runtime.config.lowPerformanceThreshold,
        });
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Failed to update agent reputation', {
        agentId,
        error: formatError(err),
      });
      // Continue processing remaining agents
    }
  }

  return results;
}

/**
 * Main cron trigger handler
 */
const onCronTrigger = (
  runtime: Runtime<Config>,
  payload: CronPayload,
): string => {
  const logger = createLogger('reputation-updater', runtime);
  const startTime = runtime.now();

  logger.info('Reputation Updater workflow triggered', {
    schedule: runtime.config.schedule,
    timestamp: new Date().toISOString(),
  });

  try {
    // Initialize EVM client
    const evmClient = new EVMClient(runtime.config.chainSelector);

    // Fetch all active agents
    const agentIds = logExecutionTime(logger, 'Fetch active agents', () =>
      fetchActiveAgents(runtime, evmClient),
    );

    if (agentIds.length === 0) {
      logger.info('No active agents to process');
      return JSON.stringify({
        success: true,
        agentsProcessed: 0,
        executionTime: runtime.now() - startTime,
      });
    }

    logger.info('Processing agents', {
      totalAgents: agentIds.length,
      batchSize: runtime.config.batchSize,
    });

    // Process agents in batches
    const allResults: ReputationUpdateResult[] = [];
    const batchSize = runtime.config.batchSize;

    for (let i = 0; i < agentIds.length; i += batchSize) {
      const batch = agentIds.slice(i, i + batchSize);
      const batchNumber = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(agentIds.length / batchSize);

      logger.info(`Processing batch ${batchNumber}/${totalBatches}`, {
        batchSize: batch.length,
      });

      const batchResults = logExecutionTime(
        logger,
        `Process batch ${batchNumber}`,
        () => processBatch(runtime, evmClient, batch),
      );

      allResults.push(...batchResults);

      // Check execution time
      const elapsedTime = (runtime.now() - startTime) / 1000;
      if (elapsedTime > runtime.config.maxExecutionTime * 0.8) {
        logger.warn('Approaching maximum execution time', {
          elapsedTime: elapsedTime.toFixed(2),
          maxTime: runtime.config.maxExecutionTime,
        });
      }
    }

    const executionTime = runtime.now() - startTime;
    const executionTimeSeconds = executionTime / 1000;

    // Calculate statistics
    const flaggedAgents = allResults.filter((r) => r.flagged).length;
    const avgReputationChange =
      allResults.reduce(
        (sum, r) => sum + (r.newReputation - r.oldReputation),
        0,
      ) / allResults.length;

    logger.info('Reputation update completed', {
      agentsProcessed: allResults.length,
      flaggedAgents,
      avgReputationChange: avgReputationChange.toFixed(2),
      executionTime: executionTimeSeconds.toFixed(2),
    });

    // Emit performance warning if execution time exceeds threshold
    if (executionTimeSeconds > runtime.config.maxExecutionTime * 0.9) {
      logger.warn('Execution time approaching limit', {
        executionTime: executionTimeSeconds.toFixed(2),
        maxTime: runtime.config.maxExecutionTime,
      });
    }

    return JSON.stringify({
      success: true,
      agentsProcessed: allResults.length,
      flaggedAgents,
      avgReputationChange: parseFloat(avgReputationChange.toFixed(2)),
      executionTime,
    });
  } catch (error) {
    const executionTime = runtime.now() - startTime;
    const err = error instanceof Error ? error : new Error(String(error));

    logger.error('Reputation update failed', {
      error: formatError(err),
      executionTime,
    });

    // If AgentRegistry is unavailable, skip this execution
    // It will retry on the next scheduled run
    if (
      err.message.includes('unavailable') ||
      err.message.includes('timeout')
    ) {
      logger.warn('Skipping execution due to service unavailability');
    }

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
  const cronTrigger = new CronCapability();

  return [
    handler(
      cronTrigger.trigger({
        schedule: config.schedule,
      }),
      onCronTrigger,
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

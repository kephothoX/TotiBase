/**
 * Configuration for Reputation Updater workflow
 */

export interface Config {
  // Contract addresses
  agentRegistryAddress: string;

  // Chain configuration
  chainSelector: string;

  // Cron schedule
  schedule: string; // e.g., "0 0 * * *" for daily at midnight UTC

  // Reputation calculation settings
  successRateWeight: number; // e.g., 0.7 for 70%
  previousScoreWeight: number; // e.g., 0.3 for 30%
  lowPerformanceThreshold: number; // e.g., 50 for 50% success rate

  // Batch processing
  batchSize: number; // e.g., 100 agents per batch
  maxExecutionTime: number; // seconds, e.g., 300 for 5 minutes
}

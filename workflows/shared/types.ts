/**
 * Shared TypeScript types for CRE workflows
 */

/**
 * Standard workflow response structure
 */
export interface WorkflowResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
  executionId?: string;
}

/**
 * Workflow execution context
 */
export interface ExecutionContext {
  workflowId: string;
  executionId: string;
  startTime: number;
  metadata?: Record<string, any>;
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number;
  delays: number[]; // Delay in ms for each retry attempt
  shouldRetry?: (error: Error) => boolean;
}

/**
 * Log entry structure
 */
export interface LogEntry {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  timestamp: number;
  context?: Record<string, any>;
  workflowName?: string;
}

/**
 * Agent task request payload
 */
export interface AgentTaskRequest {
  agentId: string;
  taskInput: string;
  paymentId: string;
  userId: string;
  metadata?: Record<string, any>;
}

/**
 * Agent task result
 */
export interface AgentTaskResult {
  agentId: string;
  taskInput: string;
  result: string;
  ipfsUri: string;
  timestamp: number;
  executionTime: number;
}

/**
 * Payment event data
 */
export interface PaymentEventData {
  paymentId: string;
  payer: string;
  payee: string;
  amount: bigint;
  token: string;
  eventType:
    | 'PaymentCreated'
    | 'PaymentCompleted'
    | 'PaymentDisputed'
    | 'PaymentRefunded';
  blockNumber: bigint;
  transactionHash: string;
}

/**
 * Revenue split configuration
 */
export interface RevenueSplit {
  platformFee: number; // basis points
  creatorShare: number; // basis points
  operationsShare: number; // basis points
  platformAddress: string;
  creatorAddress: string;
  operationsAddress: string;
}

/**
 * Agent reputation data
 */
export interface AgentReputationData {
  agentId: string;
  totalJobs: bigint;
  successfulJobs: bigint;
  currentReputation: bigint;
  successRate: number;
  newReputation: number;
}

/**
 * Reputation update result
 */
export interface ReputationUpdateResult {
  agentId: string;
  oldReputation: number;
  newReputation: number;
  successRate: number;
  flagged: boolean;
  timestamp: number;
}

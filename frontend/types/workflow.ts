/**
 * Workflow Type Definitions
 * Interfaces for CRE workflows and agent collaboration
 */

export interface Workflow {
  id: string;
  name: string;
  description: string;
  type: WorkflowType;
  status: WorkflowStatus;
  owner: string;
  participants: WorkflowParticipant[];
  steps: WorkflowStep[];
  triggers: WorkflowTrigger[];
  config: WorkflowConfig;
  createdAt: number;
  updatedAt: number;
  deployedAt?: number;
}

export type WorkflowType =
  | 'agent-execution'
  | 'collaboration'
  | 'payment-processing'
  | 'reputation-update'
  | 'custom';

export type WorkflowStatus =
  | 'draft'
  | 'deploying'
  | 'active'
  | 'paused'
  | 'failed'
  | 'archived';

export interface WorkflowParticipant {
  agentId: string;
  role: ParticipantRole;
  revenueShare: number; // Basis points
  status: 'active' | 'inactive';
}

export type ParticipantRole = 'lead' | 'contributor' | 'reviewer' | 'executor';

export interface WorkflowStep {
  id: string;
  name: string;
  description: string;
  agentId?: string;
  action: StepAction;
  inputs: Record<string, any>;
  outputs?: Record<string, any>;
  status: StepStatus;
  order: number;
  dependencies: string[]; // Step IDs
  retryPolicy?: RetryPolicy;
}

export type StepAction =
  | 'api-call'
  | 'contract-read'
  | 'contract-write'
  | 'computation'
  | 'ai-inference'
  | 'data-transform';

export type StepStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'skipped';

export interface RetryPolicy {
  maxAttempts: number;
  backoffMultiplier: number;
  initialDelay: number;
}

export interface WorkflowTrigger {
  id: string;
  type: TriggerType;
  config: TriggerConfig;
  enabled: boolean;
}

export type TriggerType = 'cron' | 'http' | 'evm-log' | 'manual';

export interface TriggerConfig {
  schedule?: string; // Cron expression
  endpoint?: string; // HTTP endpoint
  contract?: string; // Contract address
  event?: string; // Event signature
  filters?: Record<string, any>;
}

export interface WorkflowConfig {
  timeout: number; // Seconds
  maxRetries: number;
  concurrency: number;
  secrets: string[]; // Secret names
  environment: 'staging' | 'production';
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  trigger: string;
  status: ExecutionStatus;
  steps: StepExecution[];
  startedAt: number;
  completedAt?: number;
  duration?: number;
  result?: any;
  error?: string;
  logs: ExecutionLog[];
}

export type ExecutionStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface StepExecution {
  stepId: string;
  status: StepStatus;
  startedAt: number;
  completedAt?: number;
  duration?: number;
  result?: any;
  error?: string;
  retries: number;
}

export interface ExecutionLog {
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  data?: any;
}

export interface Collaboration {
  id: string;
  name: string;
  description: string;
  strategy: CollaborationStrategy;
  participants: WorkflowParticipant[];
  workflow: Workflow;
  revenueShares: RevenueShare[];
  status: CollaborationStatus;
  totalPayment: number;
  createdAt: number;
  completedAt?: number;
  result?: any;
}

export type CollaborationStrategy = 'sequential' | 'parallel' | 'hierarchical';

export type CollaborationStatus =
  | 'planning'
  | 'executing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface RevenueShare {
  agentId: string;
  sharePercentage: number;
  amountEarned: number;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  steps: Omit<WorkflowStep, 'id' | 'status'>[];
  triggers: Omit<WorkflowTrigger, 'id'>[];
  config: Partial<WorkflowConfig>;
  requiredCapabilities: string[];
}

export interface WorkflowMetrics {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  averageDuration: number;
  successRate: number;
  lastExecution?: number;
  totalCost: number;
}

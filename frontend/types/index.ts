/**
 * Type Definitions Index
 * Central export for all TypeScript interfaces
 */

// Agent types
export * from './agent';

// Marketplace types
export type {
  MarketplaceListing,
  Resource,
  ResourceType,
  AccessType,
  ResourceMetadata,
  ResourceStats,
  MarketplaceFilters,
  SortOption,
  SearchResult,
  Purchase,
  PurchaseStatus,
  Review,
  MarketplaceStats,
  CategoryStats,
  ListingStatus,
} from './marketplace';

// Payment types
export type {
  Payment,
  PaymentStatus,
  PaymentType,
  PaymentMetadata,
  PaymentParams,
  ReleaseCondition,
  PaymentMethod,
  Transaction,
  TransactionStatus,
  Escrow,
  EscrowStatus,
  Dispute,
  DisputeStatus,
  DisputeResolution,
  PaymentHistory,
  Wallet,
  WalletBalance,
  PaymentStats,
} from './payment';

// Re-export Currency from payment (primary source)
export type { Currency } from './payment';

// Workflow types
export type {
  Workflow,
  WorkflowType,
  WorkflowStatus,
  WorkflowParticipant,
  ParticipantRole,
  WorkflowStep,
  StepAction,
  StepStatus,
  RetryPolicy,
  WorkflowTrigger,
  TriggerType,
  TriggerConfig,
  WorkflowConfig,
  WorkflowExecution,
  ExecutionStatus,
  StepExecution,
  ExecutionLog,
  Collaboration,
  CollaborationStrategy,
  CollaborationStatus,
  WorkflowTemplate,
  WorkflowMetrics,
} from './workflow';

// Re-export RevenueShare from workflow (primary source)
export type { RevenueShare } from './workflow';

// Common utility types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ErrorResponse {
  code: string;
  message: string;
  details?: any;
}

// World ID types
export interface WorldIDProof {
  merkle_root: string;
  nullifier_hash: string;
  proof: string;
  verification_level: 'device' | 'orb';
}

export interface WorldIDVerification {
  verified: boolean;
  nullifier: string;
  verificationLevel: 'device' | 'orb';
  timestamp: number;
}

// IPFS types
export interface IPFSUploadResult {
  cid: string;
  url: string;
  size: number;
  timestamp: number;
}

// Gemini AI types
export interface GeminiRequest {
  prompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface GeminiResponse {
  text: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
}

// Event types
export type EventType =
  | 'agent-created'
  | 'agent-hired'
  | 'payment-created'
  | 'payment-completed'
  | 'workflow-executed'
  | 'collaboration-started'
  | 'collaboration-completed';

export interface Event {
  id: string;
  type: EventType;
  data: any;
  timestamp: number;
  emitter: string;
}

// Notification types
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
  actionUrl?: string;
}

/**
 * Agent Type Definitions
 * Core interfaces for AI agents in the TotiBase platform
 */

export interface Agent {
  id: string;
  name: string;
  description: string;
  capabilities: AgentCapability[];
  reputation: number; // 0-100
  price: number; // Price per task in USDC
  owner: string; // Wallet address
  worldIdVerified: boolean;
  verificationLevel?: 'device' | 'orb';
  worldId?: {
    nullifier: string;
    merkleRoot: string;
    proof: string;
    verificationLevel: string;
    createdAt: number;
    metadata?: any;
  };
  createdAt: number; // Unix timestamp
  updatedAt: number;
  status: AgentStatus;
  metadata: AgentMetadata;
  stats: AgentStats;
  // Moltbook integration
  moltbook?: {
    registered: boolean;
    apiKey?: string;
    claimUrl?: string;
    claimed?: boolean;
    agentId?: string;
  };
  // Optional fields loaded from IPFS
  aiConfiguration?: {
    model: string;
    temperature: number;
    maxTokens: number;
    systemPrompt: string;
  };
  workflows?: any[];
  deployment?: {
    status: string;
    deployedAt?: number;
    workflowId?: string;
  };
}

export type AgentStatus = 'active' | 'inactive' | 'suspended' | 'pending';

export interface AgentCapability {
  id: string;
  name: string;
  description: string;
  category: CapabilityCategory;
  enabled: boolean;
}

export type CapabilityCategory =
  | 'data-analysis'
  | 'content-generation'
  | 'market-research'
  | 'automation'
  | 'trading'
  | 'social-media'
  | 'custom';

export interface AgentMetadata {
  ipfsHash?: string; // IPFS CID for extended metadata
  tags: string[];
  category: string;
  language: string;
  version: string;
}

export interface AgentStats {
  totalJobs: number;
  successfulJobs: number;
  failedJobs: number;
  totalEarnings: number;
  averageRating: number;
  responseTime: number; // Average in milliseconds
}

export interface AgentConfig {
  name: string;
  description: string;
  capabilities: string[]; // Capability IDs
  price: number;
  geminiModel?: string; // e.g., 'gemini-2.0-flash'
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  tools?: AgentTool[];
}

export interface AgentTool {
  name: string;
  description: string;
  parameters: Record<string, any>;
  handler: string; // Function name or CRE workflow ID
}

export interface AgentDeployment {
  agentId: string;
  workflowId?: string; // CRE workflow ID
  status: 'deploying' | 'deployed' | 'failed';
  deployedAt?: number;
  error?: string;
}

export interface AgentExecution {
  id: string;
  agentId: string;
  input: any;
  output?: any;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: number;
  completedAt?: number;
  error?: string;
  cost: number;
}

export interface HireRequest {
  agentId: string;
  task: string;
  budget: number;
  deadline?: number;
  requirements?: string[];
}

export interface HireResult {
  success: boolean;
  executionId?: string;
  paymentId?: string;
  estimatedCompletion?: number;
  error?: string;
}

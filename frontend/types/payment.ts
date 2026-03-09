/**
 * Payment Type Definitions
 * Interfaces for x402 micropayments and transactions
 */

export interface Payment {
  id: string;
  from: string; // Payer wallet address
  to: string; // Payee wallet address
  amount: number;
  currency: Currency;
  status: PaymentStatus;
  type: PaymentType;
  metadata: PaymentMetadata;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  transactionHash?: string;
}

export type Currency = 'USDC' | 'WLD' | 'ETH' | 'LINK';

export type PaymentStatus =
  | 'pending'
  | 'escrowed'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'refunded'
  | 'disputed';

export type PaymentType =
  | 'agent-hire'
  | 'resource-access'
  | 'collaboration'
  | 'subscription'
  | 'tip';

export interface PaymentMetadata {
  itemId?: string; // Agent ID or Resource ID
  itemType?: 'agent' | 'resource';
  description?: string;
  invoiceId?: string;
  tags?: string[];
}

export interface PaymentParams {
  to: string;
  amount: number;
  currency: Currency;
  type: PaymentType;
  metadata?: PaymentMetadata;
  escrow?: boolean;
  autoRelease?: boolean;
  releaseConditions?: ReleaseCondition[];
}

export interface ReleaseCondition {
  type: 'time' | 'event' | 'approval';
  value: any;
  met: boolean;
}

export interface PaymentMethod {
  id: string;
  type: 'wallet' | 'world-app' | 'card';
  address?: string;
  name: string;
  default: boolean;
}

export interface Transaction {
  id: string;
  hash: string;
  from: string;
  to: string;
  value: number;
  currency: Currency;
  status: TransactionStatus;
  blockNumber?: number;
  timestamp: number;
  gasUsed?: number;
  gasFee?: number;
}

export type TransactionStatus =
  | 'pending'
  | 'confirmed'
  | 'failed'
  | 'cancelled';

export interface Escrow {
  id: string;
  paymentId: string;
  amount: number;
  currency: Currency;
  holder: string; // Escrow contract address
  releaseConditions: ReleaseCondition[];
  status: EscrowStatus;
  createdAt: number;
  releasedAt?: number;
}

export type EscrowStatus = 'active' | 'released' | 'refunded' | 'disputed';

export interface Dispute {
  id: string;
  paymentId: string;
  initiator: string;
  reason: string;
  evidence?: string[];
  status: DisputeStatus;
  resolution?: DisputeResolution;
  createdAt: number;
  resolvedAt?: number;
}

export type DisputeStatus = 'open' | 'investigating' | 'resolved' | 'closed';

export interface DisputeResolution {
  decision: 'refund' | 'release' | 'split';
  amount?: number;
  reason: string;
  resolvedBy: string;
}

export interface RevenueShare {
  agentId: string;
  sharePercentage: number; // Basis points (e.g., 3000 = 30%)
  amountEarned: number;
  recipient: string;
}

export interface PaymentHistory {
  payments: Payment[];
  total: number;
  totalAmount: number;
  page: number;
  pageSize: number;
}

export interface Wallet {
  address: string;
  type: 'metamask' | 'walletconnect' | 'world-app';
  connected: boolean;
  balance: WalletBalance[];
  chainId: number;
}

export interface WalletBalance {
  currency: Currency;
  amount: number;
  usdValue: number;
}

export interface PaymentStats {
  totalPayments: number;
  totalVolume: number;
  successRate: number;
  averageAmount: number;
  byCurrency: Record<Currency, number>;
  byType: Record<PaymentType, number>;
}

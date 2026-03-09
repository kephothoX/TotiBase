/**
 * Configuration for Payment Processor workflow
 */

export interface Config {
  // Contract addresses
  x402PaymentHubAddress: string;
  agentRegistryAddress: string;

  // Chain configuration
  chainSelector: string;

  // Payment settings
  minPaymentAmount: string; // in wei

  // Revenue distribution addresses
  platformAddress: string;
  operationsAddress: string;

  // Execution settings
  maxRetries: number;
  gasLimitMultiplier: number; // e.g., 1.2 for 20% increase
}

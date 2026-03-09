/**
 * Configuration for Agent Executor workflow
 */

export interface Config {
  // Authentication
  authorizedEVMAddress: string;

  // API endpoints
  geminiApiEndpoint: string;
  ipfsGateway: string;

  // Contract addresses
  agentRegistryAddress: string;
  x402PaymentHubAddress: string;

  // Chain configuration
  chainSelector: string;

  // Execution settings
  maxExecutionTime: number; // seconds
  geminiTimeout: number; // seconds
}

/**
 * World ID On-Chain Verifier Workflow Configuration
 */

import { z } from 'zod';

export const configSchema = z.object({
  // Authorization
  authorizedEVMAddress: z
    .string()
    .describe('Authorized EVM address for HTTP trigger'),

  // Contract addresses
  worldIDRouterAddress: z.string().describe('World ID Router contract address'),
  agentRegistryAddress: z.string().describe('Agent Registry contract address'),

  // Chain configuration
  chainSelector: z
    .string()
    .describe('Chain selector (e.g., ethereum-mainnet-1, sepolia-testnet)'),

  // World ID configuration
  worldIDAppId: z.string().describe('World ID App ID'),
  worldIDAction: z.string().describe('World ID action identifier'),

  // Verification levels
  allowedVerificationLevels: z
    .array(z.enum(['orb', 'device']))
    .describe('Allowed verification levels'),

  // Retry configuration
  maxRetries: z
    .number()
    .describe('Maximum number of retries for failed operations'),
  retryDelay: z.number().describe('Delay between retries in milliseconds'),

  // Execution limits
  maxExecutionTime: z.number().describe('Maximum execution time in seconds'),

  // Gas configuration
  gasLimitMultiplier: z.number().describe('Gas limit multiplier for safety'),
  verifyProofGasLimit: z.number().describe('Gas limit for verifyProof call'),

  // Notification
  notificationWebhookUrl: z
    .string()
    .optional()
    .describe('Webhook URL for notifications'),
});

export type Config = z.infer<typeof configSchema>;

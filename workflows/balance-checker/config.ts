/**
 * Balance Checker Workflow Configuration
 */

import { z } from 'zod';

export const configSchema = z.object({
  // Authorization
  authorizedEVMAddress: z
    .string()
    .describe('Authorized EVM address for HTTP trigger'),

  // Contract addresses
  balanceVerifierAddress: z
    .string()
    .describe('BalanceVerifier contract address'),

  // Chain configuration
  chainSelector: z
    .string()
    .describe('Chain selector (e.g., ethereum-mainnet-1, sepolia-testnet)'),

  // Balance requirements (in wei)
  requirements: z.object({
    createAgent: z.string().describe('Required balance to create agent (wei)'),
    hireAgent: z.string().describe('Required balance to hire agent (wei)'),
    verifyWallet: z
      .string()
      .describe('Required balance to verify wallet (wei)'),
  }),

  // Retry configuration
  maxRetries: z
    .number()
    .default(3)
    .describe('Maximum number of retries for failed operations'),
  retryDelay: z
    .number()
    .default(1000)
    .describe('Delay between retries in milliseconds'),

  // Execution limits
  maxExecutionTime: z
    .number()
    .default(30)
    .describe('Maximum execution time in seconds'),

  // Gas configuration
  gasLimitMultiplier: z
    .number()
    .default(1.2)
    .describe('Gas limit multiplier for safety'),
});

export type Config = z.infer<typeof configSchema>;

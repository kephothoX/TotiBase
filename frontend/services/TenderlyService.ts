/**
 * Tenderly Virtual TestNet Service
 * Provides utilities for interacting with Tenderly Virtual TestNets
 * Based on: https://docs.tenderly.co/virtual-testnets/integrations
 */

import { JsonRpcProvider } from 'ethers';
import {
  getTenderlyAdminRPC,
  isTenderlyChain,
} from '../config/tenderly-chains';

export interface TenderlyBalanceOptions {
  addresses: string[];
  amount: string; // Hex string, e.g., '0xDE0B6B3A7640000' for 1 ETH
}

export interface TenderlyERC20BalanceOptions {
  tokenAddress: string;
  holderAddress: string;
  amount: string; // Hex string
}

export interface TenderlySimulationOptions {
  from: string;
  to: string;
  data?: string;
  value?: string;
  gas?: string;
}

class TenderlyService {
  private providers: Map<number, JsonRpcProvider> = new Map();

  /**
   * Get or create provider for a chain
   */
  private getProvider(chainId: number): JsonRpcProvider {
    if (!isTenderlyChain(chainId)) {
      throw new Error(`Chain ${chainId} is not a Tenderly Virtual TestNet`);
    }

    if (!this.providers.has(chainId)) {
      const adminRPC = getTenderlyAdminRPC(chainId);
      if (!adminRPC) {
        throw new Error(`No Admin RPC configured for chain ${chainId}`);
      }
      this.providers.set(chainId, new JsonRpcProvider(adminRPC));
    }

    return this.providers.get(chainId)!;
  }

  /**
   * Set ETH balance for one or more addresses
   * Requires Admin RPC URL
   */
  async setBalance(
    chainId: number,
    options: TenderlyBalanceOptions
  ): Promise<string> {
    const provider = this.getProvider(chainId);

    try {
      const txHash = await provider.send('tenderly_setBalance', [
        options.addresses,
        options.amount,
      ]);

      console.log('✅ Balance set successfully:', txHash);
      return txHash;
    } catch (error: any) {
      console.error('❌ Failed to set balance:', error);
      throw new Error(`Failed to set balance: ${error.message}`);
    }
  }

  /**
   * Set ERC20 token balance for an address
   * Requires Admin RPC URL
   */
  async setERC20Balance(
    chainId: number,
    options: TenderlyERC20BalanceOptions
  ): Promise<string> {
    const provider = this.getProvider(chainId);

    try {
      const txHash = await provider.send('tenderly_setErc20Balance', [
        options.tokenAddress,
        options.holderAddress,
        options.amount,
      ]);

      console.log('✅ ERC20 balance set successfully:', txHash);
      return txHash;
    } catch (error: any) {
      console.error('❌ Failed to set ERC20 balance:', error);
      throw new Error(`Failed to set ERC20 balance: ${error.message}`);
    }
  }

  /**
   * Simulate a transaction without broadcasting
   * Uses tenderly_simulateTransaction
   */
  async simulateTransaction(
    chainId: number,
    options: TenderlySimulationOptions
  ): Promise<any> {
    const provider = this.getProvider(chainId);

    try {
      const result = await provider.send('tenderly_simulateTransaction', [
        {
          from: options.from,
          to: options.to,
          data: options.data || '0x',
          value: options.value || '0x0',
          gas: options.gas || '0x5B8D80',
        },
      ]);

      console.log('✅ Transaction simulated successfully');
      return result;
    } catch (error: any) {
      console.error('❌ Failed to simulate transaction:', error);
      throw new Error(`Failed to simulate transaction: ${error.message}`);
    }
  }

  /**
   * Get transaction trace with full decoding
   * Uses tenderly_traceTransaction
   */
  async traceTransaction(chainId: number, txHash: string): Promise<any> {
    const provider = this.getProvider(chainId);

    try {
      const trace = await provider.send('tenderly_traceTransaction', [txHash]);

      console.log('✅ Transaction traced successfully');
      return trace;
    } catch (error: any) {
      console.error('❌ Failed to trace transaction:', error);
      throw new Error(`Failed to trace transaction: ${error.message}`);
    }
  }

  /**
   * Fund multiple addresses with ETH (helper method)
   * Sets 10 ETH by default
   */
  async fundAddresses(
    chainId: number,
    addresses: string[],
    amountInEth: number = 10
  ): Promise<string> {
    // Convert ETH to Wei in hex
    const weiAmount = BigInt(amountInEth) * BigInt(10 ** 18);
    const hexAmount = '0x' + weiAmount.toString(16);

    return this.setBalance(chainId, {
      addresses,
      amount: hexAmount,
    });
  }

  /**
   * Fund address with ERC20 tokens (helper method)
   */
  async fundERC20(
    chainId: number,
    tokenAddress: string,
    holderAddress: string,
    amount: bigint
  ): Promise<string> {
    const hexAmount = '0x' + amount.toString(16);

    return this.setERC20Balance(chainId, {
      tokenAddress,
      holderAddress,
      amount: hexAmount,
    });
  }

  /**
   * Check if current chain is a Tenderly Virtual TestNet
   */
  isTenderlyChain(chainId: number): boolean {
    return isTenderlyChain(chainId);
  }

  /**
   * Get Tenderly Explorer URL for transaction
   */
  getExplorerUrl(chainId: number, txHash: string): string | null {
    const adminRPC = getTenderlyAdminRPC(chainId);
    if (!adminRPC) return null;

    // Extract virtual testnet ID from RPC URL
    const match = adminRPC.match(/\/vnet\/([^/]+)/);
    if (!match) return null;

    const vnetId = match[1];
    return `https://dashboard.tenderly.co/explorer/vnet/${vnetId}/tx/${txHash}`;
  }

  /**
   * Get Tenderly Explorer URL for address
   */
  getAddressExplorerUrl(chainId: number, address: string): string | null {
    const adminRPC = getTenderlyAdminRPC(chainId);
    if (!adminRPC) return null;

    const match = adminRPC.match(/\/vnet\/([^/]+)/);
    if (!match) return null;

    const vnetId = match[1];
    return `https://dashboard.tenderly.co/explorer/vnet/${vnetId}/address/${address}`;
  }
}

// Export singleton instance
export const tenderlyService = new TenderlyService();

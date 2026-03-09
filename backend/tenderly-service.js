/**
 * Tenderly Virtual TestNet Backend Service
 * Provides server-side utilities for Tenderly integration
 */

import { JsonRpcProvider } from 'ethers';

class TenderlyBackendService {
  constructor() {
    this.providers = new Map();
    this.config = {
      virtualMainnet: {
        rpc: process.env.VITE_TENDERLY_VIRTUAL_MAINNET_RPC,
        adminRpc: process.env.VITE_TENDERLY_VIRTUAL_MAINNET_ADMIN_RPC,
        chainId: parseInt(process.env.VITE_TENDERLY_VIRTUAL_MAINNET_CHAIN_ID || '73571'),
      },
      virtualSepolia: {
        rpc: process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC,
        adminRpc: process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_ADMIN_RPC,
        chainId: parseInt(process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_CHAIN_ID || '73572'),
      },
    };
  }

  /**
   * Get provider for a chain
   */
  getProvider(chainId, useAdmin = false) {
    const key = `${chainId}-${useAdmin ? 'admin' : 'public'}`;

    if (!this.providers.has(key)) {
      let rpcUrl = null;

      if (chainId === this.config.virtualMainnet.chainId) {
        rpcUrl = useAdmin
          ? this.config.virtualMainnet.adminRpc
          : this.config.virtualMainnet.rpc;
      } else if (chainId === this.config.virtualSepolia.chainId) {
        rpcUrl = useAdmin
          ? this.config.virtualSepolia.adminRpc
          : this.config.virtualSepolia.rpc;
      }

      if (!rpcUrl) {
        throw new Error(`No RPC URL configured for chain ${chainId}`);
      }

      this.providers.set(key, new JsonRpcProvider(rpcUrl));
    }

    return this.providers.get(key);
  }

  /**
   * Check if chain is a Tenderly Virtual TestNet
   */
  isTenderlyChain(chainId) {
    return (
      chainId === this.config.virtualMainnet.chainId ||
      chainId === this.config.virtualSepolia.chainId
    );
  }

  /**
   * Fund address with ETH on Tenderly Virtual TestNet
   */
  async fundAddress(chainId, address, amountInEth = 10) {
    if (!this.isTenderlyChain(chainId)) {
      throw new Error(`Chain ${chainId} is not a Tenderly Virtual TestNet`);
    }

    const provider = this.getProvider(chainId, true);
    const weiAmount = BigInt(amountInEth) * BigInt(10 ** 18);
    const hexAmount = '0x' + weiAmount.toString(16);

    try {
      const txHash = await provider.send('tenderly_setBalance', [
        [address],
        hexAmount,
      ]);

      console.log(`✅ Funded ${address} with ${amountInEth} ETH on chain ${chainId}`);
      return { success: true, txHash, amount: amountInEth };
    } catch (error) {
      console.error('❌ Failed to fund address:', error);
      throw error;
    }
  }

  /**
   * Fund address with ERC20 tokens
   */
  async fundERC20(chainId, tokenAddress, holderAddress, amount) {
    if (!this.isTenderlyChain(chainId)) {
      throw new Error(`Chain ${chainId} is not a Tenderly Virtual TestNet`);
    }

    const provider = this.getProvider(chainId, true);
    const hexAmount = '0x' + BigInt(amount).toString(16);

    try {
      const txHash = await provider.send('tenderly_setErc20Balance', [
        tokenAddress,
        holderAddress,
        hexAmount,
      ]);

      console.log(`✅ Funded ${holderAddress} with ERC20 tokens`);
      return { success: true, txHash };
    } catch (error) {
      console.error('❌ Failed to fund ERC20:', error);
      throw error;
    }
  }

  /**
   * Simulate transaction
   */
  async simulateTransaction(chainId, txData) {
    if (!this.isTenderlyChain(chainId)) {
      throw new Error(`Chain ${chainId} is not a Tenderly Virtual TestNet`);
    }

    const provider = this.getProvider(chainId, true);

    try {
      const result = await provider.send('tenderly_simulateTransaction', [
        {
          from: txData.from,
          to: txData.to,
          data: txData.data || '0x',
          value: txData.value || '0x0',
          gas: txData.gas || '0x5B8D80',
        },
      ]);

      console.log('✅ Transaction simulated successfully');
      return { success: true, result };
    } catch (error) {
      console.error('❌ Failed to simulate transaction:', error);
      throw error;
    }
  }

  /**
   * Get transaction trace
   */
  async traceTransaction(chainId, txHash) {
    if (!this.isTenderlyChain(chainId)) {
      throw new Error(`Chain ${chainId} is not a Tenderly Virtual TestNet`);
    }

    const provider = this.getProvider(chainId, true);

    try {
      const trace = await provider.send('tenderly_traceTransaction', [txHash]);
      console.log('✅ Transaction traced successfully');
      return { success: true, trace };
    } catch (error) {
      console.error('❌ Failed to trace transaction:', error);
      throw error;
    }
  }

  /**
   * Get Tenderly configuration
   */
  getConfig() {
    return {
      virtualMainnet: {
        chainId: this.config.virtualMainnet.chainId,
        enabled: !!this.config.virtualMainnet.rpc,
      },
      virtualSepolia: {
        chainId: this.config.virtualSepolia.chainId,
        enabled: !!this.config.virtualSepolia.rpc,
      },
    };
  }
}

export const tenderlyBackendService = new TenderlyBackendService();

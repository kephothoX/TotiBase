/**
 * Tenderly Transaction Service
 * Following: https://docs.tenderly.co/virtual-testnets/interact/send-transactions
 */

import {
  ethers,
  BrowserProvider,
  TransactionRequest,
  TransactionReceipt,
} from 'ethers';

export interface TransactionResult {
  success: boolean;
  hash?: string;
  receipt?: TransactionReceipt;
  error?: string;
}

export interface BalanceResult {
  success: boolean;
  balance?: string;
  error?: string;
}

export class TenderlyTransactionService {
  private provider: BrowserProvider;

  constructor(provider: BrowserProvider) {
    this.provider = provider;
  }

  /**
   * Send transaction to Tenderly Virtual TestNet
   */
  async sendTransaction(tx: TransactionRequest): Promise<TransactionResult> {
    try {
      const signer = await this.provider.getSigner();

      console.log('Sending transaction:', tx);

      const transaction = await signer.sendTransaction({
        to: tx.to,
        data: tx.data || '0x',
        value: tx.value || 0n,
        gasLimit: tx.gasLimit,
      });

      console.log('Transaction sent:', transaction.hash);

      // Wait for confirmation
      const receipt = await transaction.wait();

      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      console.log('Transaction confirmed:', {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        status: receipt.status,
      });

      return {
        success: true,
        hash: receipt.hash,
        receipt,
      };
    } catch (error: any) {
      console.error('Transaction failed:', error);
      return {
        success: false,
        error: error.message || 'Transaction failed',
      };
    }
  }

  /**
   * Set balance on Tenderly Virtual TestNet (unlimited test ETH)
   * This is a Tenderly-specific feature for Virtual TestNets
   */
  async setBalance(
    address: string,
    balanceInEth: string
  ): Promise<BalanceResult> {
    try {
      const balanceInWei = ethers.parseEther(balanceInEth);
      const balanceHex = ethers.toBeHex(balanceInWei);

      await this.provider.send('tenderly_setBalance', [address, balanceHex]);

      console.log(`Balance set to ${balanceInEth} ETH for ${address}`);

      return {
        success: true,
        balance: balanceInEth,
      };
    } catch (error: any) {
      console.error('Failed to set balance:', error);
      return {
        success: false,
        error: error.message || 'Failed to set balance',
      };
    }
  }

  /**
   * Get current balance
   */
  async getBalance(address: string): Promise<BalanceResult> {
    try {
      const balance = await this.provider.getBalance(address);
      const balanceInEth = ethers.formatEther(balance);

      return {
        success: true,
        balance: balanceInEth,
      };
    } catch (error: any) {
      console.error('Failed to get balance:', error);
      return {
        success: false,
        error: error.message || 'Failed to get balance',
      };
    }
  }

  /**
   * Set ERC20 token balance (Tenderly-specific)
   */
  async setERC20Balance(
    tokenAddress: string,
    holderAddress: string,
    amount: string
  ): Promise<BalanceResult> {
    try {
      const amountInWei = ethers.parseEther(amount);
      const amountHex = ethers.toBeHex(amountInWei);

      await this.provider.send('tenderly_setErc20Balance', [
        tokenAddress,
        holderAddress,
        amountHex,
      ]);

      console.log(`ERC20 balance set to ${amount} for ${holderAddress}`);

      return {
        success: true,
        balance: amount,
      };
    } catch (error: any) {
      console.error('Failed to set ERC20 balance:', error);
      return {
        success: false,
        error: error.message || 'Failed to set ERC20 balance',
      };
    }
  }

  /**
   * Estimate gas for transaction
   */
  async estimateGas(tx: TransactionRequest): Promise<bigint | null> {
    try {
      const gasEstimate = await this.provider.estimateGas(tx);
      console.log('Gas estimate:', gasEstimate.toString());
      return gasEstimate;
    } catch (error: any) {
      console.error('Failed to estimate gas:', error);
      return null;
    }
  }

  /**
   * Get transaction receipt
   */
  async getTransactionReceipt(
    txHash: string
  ): Promise<TransactionReceipt | null> {
    try {
      const receipt = await this.provider.getTransactionReceipt(txHash);
      return receipt;
    } catch (error: any) {
      console.error('Failed to get transaction receipt:', error);
      return null;
    }
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForTransaction(
    txHash: string,
    confirmations: number = 1
  ): Promise<TransactionReceipt | null> {
    try {
      const receipt = await this.provider.waitForTransaction(
        txHash,
        confirmations
      );
      return receipt;
    } catch (error: any) {
      console.error('Failed to wait for transaction:', error);
      return null;
    }
  }
}

/**
 * Tenderly Simulation Service
 * Following: https://docs.tenderly.co/virtual-testnets/interact/simulate-transactions
 */

import { ethers, BrowserProvider, TransactionRequest } from 'ethers';

export interface SimulationResult {
  success: boolean;
  result?: any;
  gasUsed?: string;
  status?: boolean;
  logs?: any[];
  error?: string;
}

export interface TraceResult {
  success: boolean;
  trace?: any;
  error?: string;
}

export class TenderlySimulationService {
  private provider: BrowserProvider;

  constructor(provider: BrowserProvider) {
    this.provider = provider;
  }

  /**
   * Simulate transaction before sending
   * This allows you to test transactions without spending gas
   */
  async simulateTransaction(tx: {
    from: string;
    to: string;
    data?: string;
    value?: bigint;
    gasLimit?: bigint;
  }): Promise<SimulationResult> {
    try {
      const simulationParams = {
        from: tx.from,
        to: tx.to,
        data: tx.data || '0x',
        value: tx.value ? ethers.toBeHex(tx.value) : '0x0',
        gas: tx.gasLimit ? ethers.toBeHex(tx.gasLimit) : undefined,
      };

      console.log('Simulating transaction:', simulationParams);

      const result = await this.provider.send('tenderly_simulateTransaction', [
        simulationParams,
      ]);

      console.log('Simulation result:', result);

      const success = result.status === '0x1' || result.status === 1;

      return {
        success: true,
        result,
        gasUsed: result.gasUsed
          ? ethers.formatUnits(result.gasUsed, 'wei')
          : undefined,
        status: success,
        logs: result.logs || [],
      };
    } catch (error: any) {
      console.error('Simulation failed:', error);
      return {
        success: false,
        error: error.message || 'Simulation failed',
      };
    }
  }

  /**
   * Simulate bundle of transactions
   */
  async simulateBundle(
    transactions: Array<{
      from: string;
      to: string;
      data?: string;
      value?: bigint;
    }>
  ): Promise<SimulationResult> {
    try {
      const bundleParams = transactions.map((tx) => ({
        from: tx.from,
        to: tx.to,
        data: tx.data || '0x',
        value: tx.value ? ethers.toBeHex(tx.value) : '0x0',
      }));

      console.log('Simulating bundle:', bundleParams);

      const result = await this.provider.send('tenderly_simulateBundle', [
        bundleParams,
      ]);

      console.log('Bundle simulation result:', result);

      return {
        success: true,
        result,
      };
    } catch (error: any) {
      console.error('Bundle simulation failed:', error);
      return {
        success: false,
        error: error.message || 'Bundle simulation failed',
      };
    }
  }

  /**
   * Trace transaction for debugging
   * Provides detailed execution trace
   */
  async traceTransaction(txHash: string): Promise<TraceResult> {
    try {
      console.log('Tracing transaction:', txHash);

      const trace = await this.provider.send('tenderly_traceTransaction', [
        txHash,
      ]);

      console.log('Transaction trace:', trace);

      return {
        success: true,
        trace,
      };
    } catch (error: any) {
      console.error('Trace failed:', error);
      return {
        success: false,
        error: error.message || 'Trace failed',
      };
    }
  }

  /**
   * Debug transaction call
   * Similar to eth_call but with more detailed output
   */
  async debugCall(tx: TransactionRequest): Promise<SimulationResult> {
    try {
      const callParams = {
        from: tx.from,
        to: tx.to,
        data: tx.data || '0x',
        value: tx.value ? ethers.toBeHex(tx.value) : '0x0',
      };

      console.log('Debug call:', callParams);

      const result = await this.provider.send('debug_traceCall', [
        callParams,
        'latest',
        { tracer: 'callTracer' },
      ]);

      console.log('Debug call result:', result);

      return {
        success: true,
        result,
      };
    } catch (error: any) {
      console.error('Debug call failed:', error);
      return {
        success: false,
        error: error.message || 'Debug call failed',
      };
    }
  }

  /**
   * Estimate gas with simulation
   * More accurate than standard gas estimation
   */
  async estimateGasWithSimulation(tx: {
    from: string;
    to: string;
    data?: string;
    value?: bigint;
  }): Promise<{ gasEstimate?: bigint; error?: string }> {
    try {
      // First simulate to check if transaction will succeed
      const simulation = await this.simulateTransaction(tx);

      if (!simulation.success || !simulation.status) {
        return {
          error: simulation.error || 'Transaction would fail',
        };
      }

      // If simulation succeeds, estimate gas
      const gasEstimate = await this.provider.estimateGas({
        from: tx.from,
        to: tx.to,
        data: tx.data,
        value: tx.value,
      });

      // Add 20% buffer for safety
      const gasWithBuffer = (gasEstimate * 120n) / 100n;

      return {
        gasEstimate: gasWithBuffer,
      };
    } catch (error: any) {
      console.error('Gas estimation failed:', error);
      return {
        error: error.message || 'Gas estimation failed',
      };
    }
  }

  /**
   * Validate transaction before sending
   * Simulates and checks for common issues
   */
  async validateTransaction(tx: {
    from: string;
    to: string;
    data?: string;
    value?: bigint;
  }): Promise<{
    valid: boolean;
    issues?: string[];
    gasEstimate?: bigint;
  }> {
    const issues: string[] = [];

    try {
      // Check if 'to' address is valid
      if (!ethers.isAddress(tx.to)) {
        issues.push('Invalid recipient address');
      }

      // Check if 'from' has sufficient balance
      const balance = await this.provider.getBalance(tx.from);
      if (tx.value && balance < tx.value) {
        issues.push('Insufficient balance');
      }

      // Simulate transaction
      const simulation = await this.simulateTransaction(tx);

      if (!simulation.success) {
        issues.push(`Simulation failed: ${simulation.error}`);
      } else if (!simulation.status) {
        issues.push('Transaction would revert');
      }

      // Estimate gas
      const gasResult = await this.estimateGasWithSimulation(tx);

      if (gasResult.error) {
        issues.push(`Gas estimation failed: ${gasResult.error}`);
      }

      return {
        valid: issues.length === 0,
        issues: issues.length > 0 ? issues : undefined,
        gasEstimate: gasResult.gasEstimate,
      };
    } catch (error: any) {
      issues.push(`Validation error: ${error.message}`);
      return {
        valid: false,
        issues,
      };
    }
  }
}

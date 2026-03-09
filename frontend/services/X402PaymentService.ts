/**
 * x402 Payment Service
 * Handle micropayments for agent services and resources
 */

import type {
  Payment,
  PaymentParams,
  PaymentStatus,
  PaymentHistory,
  PaymentStats,
} from '../types';

export class X402PaymentService {
  private payments: Map<string, Payment>;
  private contractAddress: string;

  constructor() {
    this.payments = new Map();
    this.contractAddress = import.meta.env.VITE_X402_PAYMENT_HUB_ADDRESS || '';

    if (!this.contractAddress) {
      console.warn(
        '⚠️ X402 Payment Hub address not configured. Set VITE_X402_PAYMENT_HUB_ADDRESS in .env',
      );
    }
  }

  /**
   * Create a new payment
   */
  async createPayment(params: PaymentParams): Promise<Payment> {
    if (!this.contractAddress) {
      throw new Error('X402 Payment Hub not configured');
    }

    const paymentId = this.generatePaymentId();

    const payment: Payment = {
      id: paymentId,
      from: '', // Will be set by wallet
      to: params.to,
      amount: params.amount,
      currency: params.currency,
      status: params.escrow ? 'escrowed' : 'pending',
      type: params.type,
      metadata: params.metadata || {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.payments.set(paymentId, payment);

    console.log('💳 Payment created:', paymentId);

    // In production, this would interact with the smart contract
    // For now, we'll simulate the payment flow
    if (!params.escrow) {
      // Auto-process non-escrow payments
      setTimeout(() => {
        this.processPayment(paymentId);
      }, 1000);
    }

    return payment;
  }

  /**
   * Process a payment
   */
  async processPayment(paymentId: string): Promise<boolean> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== 'pending' && payment.status !== 'escrowed') {
      throw new Error(`Cannot process payment with status: ${payment.status}`);
    }

    try {
      // Update status to processing
      payment.status = 'processing';
      payment.updatedAt = Date.now();
      this.payments.set(paymentId, payment);

      // Simulate payment processing
      await this.simulatePaymentProcessing();

      // Update to completed
      payment.status = 'completed';
      payment.completedAt = Date.now();
      payment.updatedAt = Date.now();
      payment.transactionHash = this.generateTxHash();
      this.payments.set(paymentId, payment);

      console.log('✅ Payment completed:', paymentId);
      return true;
    } catch (error) {
      console.error('❌ Payment processing error:', error);
      payment.status = 'failed';
      payment.updatedAt = Date.now();
      this.payments.set(paymentId, payment);
      return false;
    }
  }

  /**
   * Refund a payment
   */
  async refundPayment(paymentId: string): Promise<boolean> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== 'escrowed' && payment.status !== 'completed') {
      throw new Error(`Cannot refund payment with status: ${payment.status}`);
    }

    try {
      payment.status = 'refunded';
      payment.updatedAt = Date.now();
      this.payments.set(paymentId, payment);

      console.log('💰 Payment refunded:', paymentId);
      return true;
    } catch (error) {
      console.error('❌ Refund error:', error);
      return false;
    }
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(paymentId: string): Promise<PaymentStatus> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    return payment.status;
  }

  /**
   * Get payment details
   */
  getPayment(paymentId: string): Payment | null {
    return this.payments.get(paymentId) || null;
  }

  /**
   * Get payment history for an address
   */
  getPaymentHistory(
    address: string,
    page: number = 1,
    pageSize: number = 10,
  ): PaymentHistory {
    const allPayments = Array.from(this.payments.values())
      .filter((p) => p.from === address || p.to === address)
      .sort((a, b) => b.createdAt - a.createdAt);

    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const payments = allPayments.slice(start, end);

    const totalAmount = allPayments
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      payments,
      total: allPayments.length,
      totalAmount,
      page,
      pageSize,
    };
  }

  /**
   * Get payment statistics
   */
  getPaymentStats(address?: string): PaymentStats {
    let paymentsToAnalyze = Array.from(this.payments.values());

    if (address) {
      paymentsToAnalyze = paymentsToAnalyze.filter(
        (p) => p.from === address || p.to === address,
      );
    }

    const totalPayments = paymentsToAnalyze.length;
    const completedPayments = paymentsToAnalyze.filter(
      (p) => p.status === 'completed',
    );
    const totalVolume = completedPayments.reduce((sum, p) => sum + p.amount, 0);
    const successRate =
      totalPayments > 0 ? (completedPayments.length / totalPayments) * 100 : 0;
    const averageAmount =
      completedPayments.length > 0 ? totalVolume / completedPayments.length : 0;

    const byCurrency = paymentsToAnalyze.reduce(
      (acc, p) => {
        acc[p.currency] =
          (acc[p.currency] || 0) + (p.status === 'completed' ? p.amount : 0);
        return acc;
      },
      {} as Record<string, number>,
    );

    const byType = paymentsToAnalyze.reduce(
      (acc, p) => {
        acc[p.type] = (acc[p.type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      totalPayments,
      totalVolume,
      successRate,
      averageAmount,
      byCurrency: byCurrency as any,
      byType: byType as any,
    };
  }

  /**
   * Release escrowed payment
   */
  async releaseEscrow(paymentId: string): Promise<boolean> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== 'escrowed') {
      throw new Error('Payment is not in escrow');
    }

    return this.processPayment(paymentId);
  }

  /**
   * Dispute a payment
   */
  async disputePayment(paymentId: string, reason: string): Promise<boolean> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== 'escrowed' && payment.status !== 'completed') {
      throw new Error('Payment cannot be disputed');
    }

    payment.status = 'disputed';
    payment.updatedAt = Date.now();
    this.payments.set(paymentId, payment);

    console.log('⚠️ Payment disputed:', paymentId, reason);
    return true;
  }

  /**
   * Estimate payment fees
   */
  estimateFees(
    amount: number,
    currency: string,
  ): {
    platformFee: number;
    networkFee: number;
    total: number;
  } {
    const platformFeePercent = 0.025; // 2.5%
    const platformFee = amount * platformFeePercent;

    // Network fees vary by currency
    const networkFees: Record<string, number> = {
      USDC: 0.1,
      WLD: 0.05,
      ETH: 0.001,
      LINK: 0.1,
    };
    const networkFee = networkFees[currency] || 0.1;

    return {
      platformFee,
      networkFee,
      total: platformFee + networkFee,
    };
  }

  /**
   * Helper methods
   */
  private generatePaymentId(): string {
    return `pay_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generateTxHash(): string {
    return (
      '0x' +
      Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16),
      ).join('')
    );
  }

  private async simulatePaymentProcessing(): Promise<void> {
    // Simulate network delay
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  /**
   * Clear payment history (for testing)
   */
  clearHistory(): void {
    this.payments.clear();
  }

  /**
   * Check if service is configured
   */
  isConfigured(): boolean {
    return !!this.contractAddress;
  }

  /**
   * Get service status
   */
  getStatus(): {
    configured: boolean;
    contractAddress: string;
    totalPayments: number;
    totalVolume: number;
  } {
    const stats = this.getPaymentStats();

    return {
      configured: this.isConfigured(),
      contractAddress: this.contractAddress
        ? `${this.contractAddress.substring(0, 10)}...`
        : 'not set',
      totalPayments: stats.totalPayments,
      totalVolume: stats.totalVolume,
    };
  }
}

// Export singleton instance
export const x402PaymentService = new X402PaymentService();

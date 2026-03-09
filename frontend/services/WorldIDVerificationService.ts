/**
 * WorldID Verification Service
 * Handles World ID verification for agents through Chainlink CRE workflows
 */

import { creWorkflowService } from './CREWorkflowService';

export interface WorldIDVerificationRequest {
  agentId: string;
  agentName: string;
  owner: string;
  worldIdProof: any; // World ID proof from SDK
}

export interface WorldIDVerificationResult {
  success: boolean;
  agentId: string;
  nullifier?: string;
  txHash?: string;
  verificationLevel?: 'device' | 'orb';
  error?: string;
  timestamp: number;
}

export interface WorldIDStatus {
  isVerified: boolean;
  nullifier?: string;
  verifiedAt?: number;
  verificationLevel?: string;
  error?: string;
}

export class WorldIDVerificationService {
  private apiUrl: string;

  constructor() {
    this.apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  }

  /**
   * Verify agent with World ID through CRE workflow
   */
  async verifyAgent(
    request: WorldIDVerificationRequest
  ): Promise<WorldIDVerificationResult> {
    try {
      console.log('🔍 Verifying agent with World ID:', request.agentId);

      // Call backend API that triggers CRE workflow
      const response = await fetch(`${this.apiUrl}/api/worldid/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Verification failed');
      }

      const result = await response.json();

      console.log('✅ World ID verification completed:', result);

      return {
        success: true,
        agentId: request.agentId,
        nullifier: result.nullifier,
        txHash: result.txHash,
        verificationLevel: result.verificationLevel,
        timestamp: Date.now(),
      };
    } catch (error: any) {
      console.error('❌ World ID verification failed:', error);

      return {
        success: false,
        agentId: request.agentId,
        error: error.message,
        timestamp: Date.now(),
      };
    }
  }

  /**
   * Verify buyer with World ID before hiring (on-chain verification)
   */
  async verifyBuyerBeforeHire(
    buyerAddress: string,
    worldIdProof: any
  ): Promise<WorldIDVerificationResult> {
    try {
      console.log('🔍 Verifying buyer with World ID on-chain:', buyerAddress);

      // Call backend API that triggers CRE on-chain verification workflow
      const response = await fetch(`${this.apiUrl}/api/worldid/verify-buyer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          buyerAddress,
          worldIdProof,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Buyer verification failed');
      }

      const result = await response.json();

      console.log('✅ Buyer World ID verification completed:', result);

      return {
        success: result.success,
        agentId: buyerAddress, // Using buyer address as identifier
        nullifier: result.nullifierHash,
        txHash: result.txHash,
        verificationLevel: result.verificationLevel,
        timestamp: result.timestamp,
      };
    } catch (error: any) {
      console.error('❌ Buyer World ID verification failed:', error);

      return {
        success: false,
        agentId: buyerAddress,
        error: error.message,
        timestamp: Date.now(),
      };
    }
  }

  /**
   * Check agent World ID verification status
   */
  async checkVerificationStatus(agentId: string): Promise<WorldIDStatus> {
    try {
      console.log('🔍 Checking World ID status for agent:', agentId);

      // Call backend API that queries on-chain contract
      const response = await fetch(
        `${this.apiUrl}/api/worldid/status/${agentId}`
      );

      if (!response.ok) {
        throw new Error('Failed to check verification status');
      }

      const result = await response.json();

      return {
        isVerified: result.isVerified,
        nullifier: result.nullifier,
        verifiedAt: result.verifiedAt,
        verificationLevel: result.verificationLevel,
      };
    } catch (error: any) {
      console.error('❌ Failed to check verification status:', error);

      return {
        isVerified: false,
        error: error.message,
      };
    }
  }

  /**
   * Simulate World ID verification (for development)
   */
  async simulateVerification(
    agentId: string
  ): Promise<WorldIDVerificationResult> {
    console.log('🎭 Simulating World ID verification for:', agentId);

    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Generate mock nullifier
    const mockNullifier = `0x${Math.random().toString(16).substr(2, 64)}`;

    return {
      success: true,
      agentId,
      nullifier: mockNullifier,
      txHash: `0x${Math.random().toString(16).substr(2, 64)}`,
      verificationLevel: Math.random() > 0.5 ? 'orb' : 'device',
      timestamp: Date.now(),
    };
  }

  /**
   * Get verification badge color based on level
   */
  getVerificationBadgeColor(level?: string): string {
    switch (level) {
      case 'orb':
        return 'green'; // Highest trust
      case 'device':
        return 'blue'; // Medium trust
      default:
        return 'gray'; // Not verified
    }
  }

  /**
   * Get verification badge icon
   */
  getVerificationBadgeIcon(level?: string): string {
    switch (level) {
      case 'orb':
        return '🌐'; // Orb verified
      case 'device':
        return '📱'; // Device verified
      default:
        return '❓'; // Not verified
    }
  }

  /**
   * Get verification badge text
   */
  getVerificationBadgeText(isVerified: boolean, level?: string): string {
    if (!isVerified) return 'Not Verified';

    switch (level) {
      case 'orb':
        return 'Orb Verified';
      case 'device':
        return 'Device Verified';
      default:
        return 'Verified';
    }
  }
}

// Export singleton instance
export const worldIDVerificationService = new WorldIDVerificationService();

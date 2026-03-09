/**
 * World ID Service
 * Handle World ID verification
 *
 * IMPORTANT: World ID doesn't have a standalone JavaScript SDK.
 * For production, you need to either:
 * 1. Convert to React and use @worldcoin/idkit
 * 2. Use server-side verification only
 * 3. Use World App deep links
 *
 * This implementation provides a development-friendly approach with
 * clear instructions for production integration.
 *
 * See: WORLD_ID_SETUP.md for complete integration guide
 */

import type { WorldIDProof, WorldIDVerification } from '../types';

// Type definitions for World ID
export interface ISuccessResult {
  merkle_root: string;
  nullifier_hash: string;
  proof: string;
  verification_level: string;
}

export enum VerificationLevel {
  Orb = 'orb',
  Device = 'device',
}

export interface WalletConnection {
  address: string;
  type: 'world-app';
  connected: boolean;
  chainId: number;
}

export class WorldIDService {
  private appId: string;
  private action: string;
  private verifications: Map<string, WorldIDVerification>;
  private useMockMode: boolean = true; // Set to false when React integration is complete

  constructor() {
    this.appId = import.meta.env.VITE_WORLD_ID_APP_ID || '';
    this.action = import.meta.env.VITE_WORLD_ID_ACTION || 'register-agent';
    this.verifications = new Map();

    if (!this.appId || this.appId === 'your-world-id-app-id') {
      console.warn('⚠️ World ID App ID not configured');
      console.warn('⚠️ Set VITE_WORLD_ID_APP_ID in .env');
      console.warn('⚠️ Get your App ID at: https://developer.worldcoin.org/');
      console.warn('⚠️ Using mock mode for development');
    } else {
      console.log('✅ World ID Service initialized');
      console.log('   App ID:', this.appId);
      console.log('   Action:', this.action);
      console.log(
        '   Mode:',
        this.useMockMode ? 'MOCK (Development)' : 'REAL (Production)'
      );
    }
  }

  /**
   * Check if World ID is configured
   */
  isConfigured(): boolean {
    return !!this.appId && this.appId !== 'your-world-id-app-id';
  }

  /**
   * Open World ID verification widget
   *
   * In mock mode: Simulates verification with instructions
   * In real mode: Would use World ID SDK (requires React)
   */
  async openVerificationWidget(
    signal: string,
    onSuccess: (result: ISuccessResult) => void,
    onError?: (error: Error) => void
  ): Promise<void> {
    if (!this.isConfigured()) {
      const error = new Error(
        'World ID not configured. Please:\n' +
          '1. Get App ID from https://developer.worldcoin.org/\n' +
          '2. Add VITE_WORLD_ID_APP_ID to .env\n' +
          '3. Restart dev server'
      );
      if (onError) onError(error);
      throw error;
    }

    try {
      console.log('🌍 Opening World ID verification...');
      console.log('   Signal:', signal);
      console.log('   App ID:', this.appId);
      console.log('   Action:', this.action);

      if (this.useMockMode) {
        // Mock mode for development
        await this.mockVerification(signal, onSuccess, onError);
      } else {
        // Real mode - requires React integration
        const error = new Error(
          'Real World ID verification requires React integration.\n\n' +
            'To implement:\n' +
            '1. Convert frontend to React\n' +
            '2. Install: npm install @worldcoin/idkit\n' +
            '3. Use IDKitWidget component\n\n' +
            'See WORLD_ID_REAL_IMPLEMENTATION.md for complete guide.\n\n' +
            'For now, using mock mode for development.'
        );
        console.warn('⚠️', error.message);

        // Fall back to mock mode
        await this.mockVerification(signal, onSuccess, onError);
      }
    } catch (error) {
      console.error('❌ World ID verification failed:', error);
      if (onError) onError(error as Error);
      throw error;
    }
  }

  /**
   * Mock verification for development
   * Simulates the World ID verification flow
   */
  private async mockVerification(
    signal: string,
    onSuccess: (result: ISuccessResult) => void,
    onError?: (error: Error) => void
  ): Promise<void> {
    console.log('🎭 Running MOCK World ID verification...');
    console.log('⚠️ This is for development only!');
    console.log('⚠️ For production, implement real World ID integration');
    console.log('⚠️ See WORLD_ID_REAL_IMPLEMENTATION.md for instructions');

    // Show user-friendly message
    const proceed = confirm(
      '🌍 World ID Verification (Development Mode)\n\n' +
        'This is a simulated verification for development.\n\n' +
        'For production:\n' +
        '• Real World ID verification requires React\n' +
        '• See WORLD_ID_REAL_IMPLEMENTATION.md\n' +
        '• Or use WORLD_ID_SETUP.md for quick setup\n\n' +
        'Continue with mock verification?'
    );

    if (!proceed) {
      const error = new Error('Verification cancelled by user');
      if (onError) onError(error);
      throw error;
    }

    // Simulate verification delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Generate mock proof
    const mockResult: ISuccessResult = {
      merkle_root: '0x' + '1'.repeat(64),
      nullifier_hash:
        '0x' + Math.random().toString(16).substring(2).padEnd(64, '0'),
      proof: '0x' + '2'.repeat(256),
      verification_level: 'orb',
    };

    console.log('✅ Mock World ID verification successful!');
    console.log('   Verification Level:', mockResult.verification_level);
    console.log('   Nullifier Hash:', mockResult.nullifier_hash);

    // Store verification locally
    const verification: WorldIDVerification = {
      verified: true,
      nullifier: mockResult.nullifier_hash,
      verificationLevel: mockResult.verification_level as 'orb' | 'device',
      timestamp: Date.now(),
    };

    this.verifications.set(mockResult.nullifier_hash, verification);

    // Verify with backend
    console.log('🔍 Verifying proof with backend...');
    try {
      const backendVerified = await this.verifyWithBackend(mockResult);

      if (backendVerified) {
        console.log('✅ Backend verification successful');
        onSuccess(mockResult);
      } else {
        throw new Error('Backend verification failed');
      }
    } catch (error) {
      console.error('❌ Backend verification error:', error);
      if (onError) onError(error as Error);
      throw error;
    }
  }

  /**
   * Verify World ID proof with backend
   * @param proof - World ID proof
   * @returns true if verification succeeds
   */
  async verifyWithBackend(proof: ISuccessResult): Promise<boolean> {
    try {
      console.log('🔍 Verifying World ID proof with backend...');

      const response = await fetch('/api/world-id/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merkle_root: proof.merkle_root,
          nullifier_hash: proof.nullifier_hash,
          proof: proof.proof,
          verification_level: proof.verification_level,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('❌ Backend verification failed:', error);
        throw new Error(error.error || 'Backend verification failed');
      }

      const data = await response.json();
      console.log('✅ Backend verification successful');

      return data.success;
    } catch (error) {
      console.error('❌ Backend verification error:', error);
      throw error;
    }
  }

  /**
   * Check if a nullifier hash has been verified
   */
  isVerified(nullifierHash: string): boolean {
    return this.verifications.has(nullifierHash);
  }

  /**
   * Get verification details
   */
  getVerification(nullifierHash: string): WorldIDVerification | undefined {
    return this.verifications.get(nullifierHash);
  }

  /**
   * Clear all verifications (for testing)
   */
  clearVerifications(): void {
    this.verifications.clear();
  }

  /**
   * Enable/disable mock mode
   * Set to false when React integration is complete
   */
  setMockMode(enabled: boolean): void {
    this.useMockMode = enabled;
    console.log(`World ID mock mode: ${enabled ? 'ENABLED' : 'DISABLED'}`);
  }
}

// Export singleton instance
export const worldIDService = new WorldIDService();

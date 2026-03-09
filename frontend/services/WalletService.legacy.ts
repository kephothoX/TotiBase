/**
 * Multi-Wallet Connection Service with Web3.js
 * Supports MetaMask, Brave Wallet, Coinbase Wallet, and more
 */

import Web3 from 'web3';

export type WalletType =
  | 'metamask'
  | 'brave'
  | 'coinbase'
  | 'walletconnect'
  | 'injected';

export interface WalletInfo {
  address: string;
  chainId: number;
  walletType: WalletType;
  balance?: string;
}

export interface WalletProvider {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
  on: (event: string, handler: (...args: any[]) => void) => void;
  removeListener: (event: string, handler: (...args: any[]) => void) => void;
  isMetaMask?: boolean;
  isBraveWallet?: boolean;
  isCoinbaseWallet?: boolean;
}

declare global {
  interface Window {
    ethereum?: WalletProvider;
    BraveWallet?: WalletProvider;
    coinbaseWalletExtension?: WalletProvider;
  }
}

class WalletService {
  private currentWallet: WalletInfo | null = null;
  private provider: WalletProvider | null = null;
  private web3: Web3 | null = null;
  private listeners: Map<string, Set<Function>> = new Map();

  /**
   * Detect available wallets
   */
  detectWallets(): { type: WalletType; name: string; available: boolean }[] {
    console.log('🔍 Detecting wallets with Web3.js...');

    if (!window.ethereum) {
      console.warn('⚠️ No window.ethereum found - no Web3 wallets installed');
      return [
        { type: 'brave' as WalletType, name: 'Brave Wallet', available: false },
        { type: 'metamask' as WalletType, name: 'MetaMask', available: false },
        {
          type: 'coinbase' as WalletType,
          name: 'Coinbase Wallet',
          available: false,
        },
        {
          type: 'injected' as WalletType,
          name: 'Browser Wallet',
          available: false,
        },
      ];
    }

    const hasMultipleProviders = !!(window.ethereum as any)?.providers;
    if (hasMultipleProviders) {
      console.log('📦 Multiple wallet providers detected');
      const providers = (window.ethereum as any).providers;
      console.log(
        '   Providers:',
        providers
          .map((p: any) => {
            if (p.isMetaMask) return 'MetaMask';
            if (p.isBraveWallet) return 'Brave';
            if (p.isCoinbaseWallet) return 'Coinbase';
            return 'Unknown';
          })
          .join(', ')
      );
    }

    const wallets = [
      {
        type: 'brave' as WalletType,
        name: 'Brave Wallet',
        available: !!(window.ethereum?.isBraveWallet || window.BraveWallet),
      },
      {
        type: 'metamask' as WalletType,
        name: 'MetaMask',
        available: (() => {
          if (window.ethereum?.isMetaMask && !window.ethereum?.isBraveWallet) {
            return true;
          }
          if (hasMultipleProviders) {
            const providers = (window.ethereum as any).providers;
            return providers.some((p: any) => p.isMetaMask && !p.isBraveWallet);
          }
          return false;
        })(),
      },
      {
        type: 'coinbase' as WalletType,
        name: 'Coinbase Wallet',
        available: (() => {
          if (
            window.ethereum?.isCoinbaseWallet ||
            window.coinbaseWalletExtension
          ) {
            return true;
          }
          if (hasMultipleProviders) {
            const providers = (window.ethereum as any).providers;
            return providers.some((p: any) => p.isCoinbaseWallet);
          }
          return false;
        })(),
      },
      {
        type: 'injected' as WalletType,
        name: 'Browser Wallet',
        available: !!window.ethereum,
      },
    ];

    const availableWallets = wallets.filter((w) => w.available);
    console.log(
      `✅ Found ${availableWallets.length} wallet(s):`,
      availableWallets.map((w) => w.name).join(', ')
    );

    return wallets;
  }

  /**
   * Get wallet provider based on type
   */
  private getProvider(walletType: WalletType): WalletProvider | null {
    console.log(`🔍 Looking for ${walletType} provider...`);

    // Check if window.ethereum exists
    if (!window.ethereum) {
      console.error('❌ No window.ethereum found');
      return null;
    }

    switch (walletType) {
      case 'brave':
        // Brave Wallet has its own namespace
        if (window.BraveWallet) {
          console.log('✅ Found Brave Wallet via window.BraveWallet');
          return window.BraveWallet;
        }
        if (window.ethereum?.isBraveWallet) {
          console.log('✅ Found Brave Wallet via window.ethereum');
          return window.ethereum;
        }
        console.warn('⚠️ Brave Wallet not found');
        return null;

      case 'metamask':
        // When multiple wallets are installed, check for MetaMask specifically
        if (window.ethereum?.isMetaMask && !window.ethereum?.isBraveWallet) {
          console.log('✅ Found MetaMask');
          return window.ethereum;
        }
        // Check if there are multiple providers
        if ((window.ethereum as any)?.providers) {
          const providers = (window.ethereum as any).providers;
          const metamask = providers.find(
            (p: any) => p.isMetaMask && !p.isBraveWallet
          );
          if (metamask) {
            console.log('✅ Found MetaMask in providers array');
            return metamask;
          }
        }
        console.warn('⚠️ MetaMask not found');
        return null;

      case 'coinbase':
        // Coinbase Wallet
        if (window.coinbaseWalletExtension) {
          console.log(
            '✅ Found Coinbase Wallet via window.coinbaseWalletExtension'
          );
          return window.coinbaseWalletExtension;
        }
        if (window.ethereum?.isCoinbaseWallet) {
          console.log('✅ Found Coinbase Wallet via window.ethereum');
          return window.ethereum;
        }
        // Check providers array
        if ((window.ethereum as any)?.providers) {
          const providers = (window.ethereum as any).providers;
          const coinbase = providers.find((p: any) => p.isCoinbaseWallet);
          if (coinbase) {
            console.log('✅ Found Coinbase Wallet in providers array');
            return coinbase;
          }
        }
        console.warn('⚠️ Coinbase Wallet not found');
        return null;

      case 'injected':
        // Use the default injected provider
        console.log('✅ Using injected provider (window.ethereum)');
        return window.ethereum;

      default:
        console.log('✅ Using default provider (window.ethereum)');
        return window.ethereum;
    }
  }

  /**
   * Connect to wallet using Web3.js
   */
  async connect(walletType: WalletType = 'injected'): Promise<WalletInfo> {
    try {
      console.log('🔗 Connecting to wallet type:', walletType);

      const provider = this.getProvider(walletType);
      console.log('📡 Provider found:', !!provider);

      if (!provider) {
        throw new Error(
          `${walletType} wallet not found. Please install the wallet extension.`
        );
      }

      this.provider = provider;

      // Initialize Web3 with the provider
      this.web3 = new Web3(provider as any);
      console.log('✅ Web3 initialized');

      // Request account access
      console.log('📝 Requesting accounts via Web3...');
      const accounts = await this.web3.eth.requestAccounts();
      console.log('✅ Accounts received:', accounts.length);

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts found. Please unlock your wallet.');
      }

      const address = accounts[0];

      // Get chain ID using Web3
      console.log('🔗 Getting chain ID via Web3...');
      const chainId = await this.web3.eth.getChainId();
      console.log('✅ Chain ID:', chainId);

      // Get balance using Web3
      console.log('💰 Getting balance via Web3...');
      const balanceWei = await this.web3.eth.getBalance(address);
      const balanceEth = this.web3.utils.fromWei(balanceWei, 'ether');
      console.log('✅ Balance:', balanceEth, 'ETH');

      this.currentWallet = {
        address,
        chainId: Number(chainId),
        walletType,
        balance: parseFloat(balanceEth).toFixed(4),
      };

      this.setupEventListeners();

      localStorage.setItem(
        'connectedWallet',
        JSON.stringify({
          address: this.currentWallet.address,
          walletType,
        })
      );

      console.log('✅ Wallet connected successfully:', this.currentWallet);
      this.emit('connected', this.currentWallet);

      return this.currentWallet;
    } catch (error: any) {
      console.error('❌ Wallet connection error:', error);
      throw new Error(error.message || 'Failed to connect wallet');
    }
  }

  /**
   * Disconnect wallet
   */
  disconnect(): void {
    if (this.provider) {
      this.removeEventListeners();
    }

    this.currentWallet = null;
    this.provider = null;
    this.web3 = null;
    localStorage.removeItem('connectedWallet');

    console.log('🔌 Wallet disconnected');
    this.emit('disconnected');
  }

  /**
   * Get current wallet info
   */
  getCurrentWallet(): WalletInfo | null {
    return this.currentWallet;
  }

  /**
   * Check if wallet is connected
   */
  isConnected(): boolean {
    return this.currentWallet !== null;
  }

  /**
   * Get Web3 instance
   */
  getWeb3(): Web3 | null {
    return this.web3;
  }

  /**
   * Switch network using Web3
   */
  async switchNetwork(chainId: number): Promise<void> {
    if (!this.provider) {
      throw new Error('No wallet connected');
    }

    try {
      await this.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${chainId.toString(16)}` }],
      });

      if (this.currentWallet) {
        this.currentWallet.chainId = chainId;
      }

      this.emit('chainChanged', chainId);
    } catch (error: any) {
      if (error.code === 4902) {
        throw new Error(
          'Network not found. Please add it to your wallet first.'
        );
      }
      throw error;
    }
  }

  /**
   * Sign message using Web3
   */
  async signMessage(message: string): Promise<string> {
    if (!this.web3 || !this.currentWallet) {
      throw new Error('No wallet connected');
    }

    try {
      const signature = await this.web3.eth.personal.sign(
        message,
        this.currentWallet.address,
        ''
      );

      return signature;
    } catch (error: any) {
      console.error('❌ Sign message error:', error);
      throw new Error('Failed to sign message');
    }
  }

  /**
   * Verify wallet ownership via signature
   */
  async verifyWalletOwnership(): Promise<{
    verified: boolean;
    signature: string;
    message: string;
  }> {
    if (!this.currentWallet) {
      throw new Error('No wallet connected');
    }

    const message = `Verify wallet ownership for TotiBase\nAddress: ${
      this.currentWallet.address
    }\nTimestamp: ${Date.now()}`;

    try {
      const signature = await this.signMessage(message);

      return {
        verified: true,
        signature,
        message,
      };
    } catch (error) {
      return {
        verified: false,
        signature: '',
        message,
      };
    }
  }

  /**
   * Request wallet verification via Chainlink CRE
   */
  async requestCREVerification(): Promise<{
    success: boolean;
    workflowId?: string;
    verificationId?: string;
    error?: string;
  }> {
    if (!this.currentWallet) {
      throw new Error('No wallet connected');
    }

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

      const { signature, message } = await this.verifyWalletOwnership();

      const response = await fetch(`${apiUrl}/api/wallet/verify-cre`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: this.currentWallet.address,
          signature,
          message,
          chainId: this.currentWallet.chainId,
        }),
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ CRE wallet verification initiated:', result.workflowId);
      }

      return result;
    } catch (error: any) {
      console.error('❌ CRE verification error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send transaction using Web3
   */
  async sendTransaction(to: string, value: string): Promise<string> {
    if (!this.web3 || !this.currentWallet) {
      throw new Error('No wallet connected');
    }

    try {
      const valueWei = this.web3.utils.toWei(value, 'ether');

      const txHash = await this.web3.eth.sendTransaction({
        from: this.currentWallet.address,
        to,
        value: valueWei,
      });

      console.log('✅ Transaction sent:', txHash);
      return txHash.toString();
    } catch (error: any) {
      console.error('❌ Transaction error:', error);
      throw new Error('Failed to send transaction');
    }
  }

  /**
   * Get transaction receipt using Web3
   */
  async getTransactionReceipt(txHash: string) {
    if (!this.web3) {
      throw new Error('No wallet connected');
    }

    try {
      const receipt = await this.web3.eth.getTransactionReceipt(txHash);
      return receipt;
    } catch (error: any) {
      console.error('❌ Get receipt error:', error);
      throw new Error('Failed to get transaction receipt');
    }
  }

  /**
   * Auto-reconnect on page load
   */
  async autoConnect(): Promise<WalletInfo | null> {
    try {
      const stored = localStorage.getItem('connectedWallet');
      if (!stored) return null;

      const { walletType } = JSON.parse(stored);
      return await this.connect(walletType);
    } catch (error) {
      console.warn('Auto-connect failed:', error);
      localStorage.removeItem('connectedWallet');
      return null;
    }
  }

  /**
   * Set up event listeners
   */
  private setupEventListeners(): void {
    if (!this.provider) return;

    this.provider.on('accountsChanged', this.handleAccountsChanged.bind(this));
    this.provider.on('chainChanged', this.handleChainChanged.bind(this));
    this.provider.on('disconnect', this.handleDisconnect.bind(this));
  }

  /**
   * Remove event listeners
   */
  private removeEventListeners(): void {
    if (!this.provider) return;

    this.provider.removeListener(
      'accountsChanged',
      this.handleAccountsChanged.bind(this)
    );
    this.provider.removeListener(
      'chainChanged',
      this.handleChainChanged.bind(this)
    );
    this.provider.removeListener(
      'disconnect',
      this.handleDisconnect.bind(this)
    );
  }

  /**
   * Handle account change
   */
  private handleAccountsChanged(accounts: string[]): void {
    if (accounts.length === 0) {
      this.disconnect();
    } else if (
      this.currentWallet &&
      accounts[0] !== this.currentWallet.address
    ) {
      this.currentWallet.address = accounts[0];
      this.emit('accountChanged', accounts[0]);
      console.log('🔄 Account changed:', accounts[0]);
    }
  }

  /**
   * Handle chain change
   */
  private handleChainChanged(chainId: string): void {
    const newChainId = parseInt(chainId, 16);
    if (this.currentWallet) {
      this.currentWallet.chainId = newChainId;
    }
    this.emit('chainChanged', newChainId);
    console.log('🔄 Chain changed:', newChainId);
  }

  /**
   * Handle disconnect
   */
  private handleDisconnect(): void {
    this.disconnect();
  }

  /**
   * Event emitter
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }

  private emit(event: string, ...args: any[]): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(...args));
    }
  }
}

// Export singleton instance
export const walletService = new WalletService();

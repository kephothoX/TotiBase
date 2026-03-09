/**
 * Multi-Wallet Connection Service with EIP-6963 Support
 * EIP-6963 is the standard for wallet discovery that handles multiple wallets properly
 * Supports MetaMask, Brave Wallet, Coinbase Wallet, and any EIP-6963 compliant wallet
 * Integrated with Tenderly Virtual TestNets
 */

import Web3 from 'web3';
import {
  getTenderlyChains,
  isTenderlyChain,
  getTenderlyChainById,
} from '../config/tenderly-chains';
import { tenderlyService } from './TenderlyService';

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
  walletName?: string;
}

export interface EIP6963ProviderDetail {
  info: {
    uuid: string;
    name: string;
    icon: string;
    rdns: string;
  };
  provider: any;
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
  interface WindowEventMap {
    'eip6963:announceProvider': CustomEvent<EIP6963ProviderDetail>;
  }
}

class WalletServiceEIP6963 {
  private currentWallet: WalletInfo | null = null;
  private provider: WalletProvider | null = null;
  private web3: Web3 | null = null;
  private listeners: Map<string, Set<Function>> = new Map();
  private eip6963Providers: Map<string, EIP6963ProviderDetail> = new Map();

  constructor() {
    // Listen for EIP-6963 wallet announcements
    this.initEIP6963();
  }

  /**
   * Initialize EIP-6963 wallet discovery
   */
  private initEIP6963(): void {
    console.log('🔍 Initializing EIP-6963 wallet discovery...');

    // Listen for wallet announcements
    window.addEventListener(
      'eip6963:announceProvider',
      (event: CustomEvent<EIP6963ProviderDetail>) => {
        console.log('📢 EIP-6963 wallet announced:', event.detail.info.name);
        this.eip6963Providers.set(event.detail.info.uuid, event.detail);
      }
    );

    // Request wallets to announce themselves
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    // Give wallets time to respond
    setTimeout(() => {
      console.log(
        `✅ Found ${this.eip6963Providers.size} EIP-6963 compliant wallets`
      );
    }, 100);
  }

  /**
   * Detect available wallets using EIP-6963 and legacy methods
   */
  detectWallets(): {
    type: WalletType;
    name: string;
    available: boolean;
    uuid?: string;
  }[] {
    console.log('🔍 Detecting wallets...');

    const wallets: {
      type: WalletType;
      name: string;
      available: boolean;
      uuid?: string;
    }[] = [];

    // Add EIP-6963 compliant wallets
    this.eip6963Providers.forEach((detail, uuid) => {
      const name = detail.info.name;
      let type: WalletType = 'injected';

      // Map wallet names to types
      if (name.toLowerCase().includes('metamask')) {
        type = 'metamask';
      } else if (name.toLowerCase().includes('brave')) {
        type = 'brave';
      } else if (name.toLowerCase().includes('coinbase')) {
        type = 'coinbase';
      }

      wallets.push({
        type,
        name,
        available: true,
        uuid,
      });
    });

    // Fallback: Check legacy window.ethereum for non-EIP-6963 wallets
    if (window.ethereum && wallets.length === 0) {
      console.log('⚠️ No EIP-6963 wallets found, using legacy detection');

      if (window.ethereum.isBraveWallet) {
        wallets.push({ type: 'brave', name: 'Brave Wallet', available: true });
      } else if (window.ethereum.isMetaMask) {
        wallets.push({ type: 'metamask', name: 'MetaMask', available: true });
      } else if (window.ethereum.isCoinbaseWallet) {
        wallets.push({
          type: 'coinbase',
          name: 'Coinbase Wallet',
          available: true,
        });
      } else {
        wallets.push({
          type: 'injected',
          name: 'Browser Wallet',
          available: true,
        });
      }
    }

    // Add unavailable wallets for UI
    const availableTypes = wallets.map((w) => w.type);
    if (!availableTypes.includes('metamask')) {
      wallets.push({ type: 'metamask', name: 'MetaMask', available: false });
    }
    if (!availableTypes.includes('brave')) {
      wallets.push({ type: 'brave', name: 'Brave Wallet', available: false });
    }
    if (!availableTypes.includes('coinbase')) {
      wallets.push({
        type: 'coinbase',
        name: 'Coinbase Wallet',
        available: false,
      });
    }

    console.log(
      `✅ Found ${
        wallets.filter((w) => w.available).length
      } available wallet(s)`
    );
    return wallets;
  }

  /**
   * Get provider by UUID (EIP-6963) or type (legacy)
   */
  private getProvider(
    walletType: WalletType,
    uuid?: string
  ): WalletProvider | null {
    console.log(`🔍 Looking for ${walletType} provider...`);

    // Try EIP-6963 first if UUID provided
    if (uuid && this.eip6963Providers.has(uuid)) {
      const detail = this.eip6963Providers.get(uuid)!;
      console.log(`✅ Found ${detail.info.name} via EIP-6963`);
      return detail.provider;
    }

    // Try to find in EIP-6963 providers by type
    for (const [, detail] of this.eip6963Providers) {
      const name = detail.info.name.toLowerCase();
      if (
        (walletType === 'metamask' && name.includes('metamask')) ||
        (walletType === 'brave' && name.includes('brave')) ||
        (walletType === 'coinbase' && name.includes('coinbase'))
      ) {
        console.log(`✅ Found ${detail.info.name} via EIP-6963`);
        return detail.provider;
      }
    }

    // Fallback to legacy window.ethereum
    if (!window.ethereum) {
      console.error('❌ No window.ethereum found');
      return null;
    }

    console.log('⚠️ Using legacy window.ethereum');
    return window.ethereum;
  }

  /**
   * Connect to wallet using Web3.js
   */
  async connect(
    walletType: WalletType = 'injected',
    uuid?: string
  ): Promise<WalletInfo> {
    try {
      console.log('🔗 Connecting to wallet type:', walletType);

      const provider = this.getProvider(walletType, uuid);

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

      // Get chain ID
      console.log('🔗 Getting chain ID via Web3...');
      const chainId = await this.web3.eth.getChainId();
      console.log('✅ Chain ID:', chainId);

      // Get balance
      console.log('💰 Getting balance via Web3...');
      const balanceWei = await this.web3.eth.getBalance(address);
      const balanceEth = this.web3.utils.fromWei(balanceWei, 'ether');
      console.log('✅ Balance:', balanceEth, 'ETH');

      // Get wallet name from EIP-6963 if available
      let walletName: string | undefined = walletType;
      if (uuid && this.eip6963Providers.has(uuid)) {
        walletName = this.eip6963Providers.get(uuid)!.info.name;
      }

      this.currentWallet = {
        address,
        chainId: Number(chainId),
        walletType,
        balance: parseFloat(balanceEth).toFixed(4),
        walletName,
      };

      this.setupEventListeners();

      localStorage.setItem(
        'connectedWallet',
        JSON.stringify({
          address: this.currentWallet.address,
          walletType,
          uuid,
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
   * Switch network (including Tenderly Virtual TestNets)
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
      // If network not found, try to add it (for Tenderly chains)
      if (error.code === 4902) {
        if (isTenderlyChain(chainId)) {
          await this.addTenderlyNetwork(chainId);
          // Retry switch after adding
          await this.switchNetwork(chainId);
        } else {
          throw new Error(
            'Network not found. Please add it to your wallet first.'
          );
        }
      } else {
        throw error;
      }
    }
  }

  /**
   * Add Tenderly Virtual TestNet to wallet
   */
  async addTenderlyNetwork(chainId: number): Promise<void> {
    if (!this.provider) {
      throw new Error('No wallet connected');
    }

    const chain = getTenderlyChainById(chainId);
    if (!chain) {
      throw new Error(`Tenderly chain ${chainId} not configured`);
    }

    try {
      await this.provider.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: `0x${chainId.toString(16)}`,
            chainName: chain.name,
            nativeCurrency: {
              name: chain.nativeCurrency.name,
              symbol: chain.nativeCurrency.symbol,
              decimals: chain.nativeCurrency.decimals,
            },
            rpcUrls: chain.rpcUrls.default.http,
            blockExplorerUrls: chain.blockExplorers?.default?.url
              ? [chain.blockExplorers.default.url]
              : [],
          },
        ],
      });

      console.log('✅ Tenderly network added to wallet');
    } catch (error: any) {
      console.error('❌ Failed to add Tenderly network:', error);
      throw new Error(`Failed to add network: ${error.message}`);
    }
  }

  /**
   * Get available Tenderly chains
   */
  getTenderlyChains() {
    return getTenderlyChains();
  }

  /**
   * Check if current chain is Tenderly
   */
  isOnTenderlyChain(): boolean {
    return this.currentWallet
      ? isTenderlyChain(this.currentWallet.chainId)
      : false;
  }

  /**
   * Get Tenderly service for advanced operations
   */
  getTenderlyService() {
    return tenderlyService;
  }

  /**
   * Sign message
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
   * Verify wallet ownership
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
   * Request CRE verification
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
   * Auto-reconnect
   */
  async autoConnect(): Promise<WalletInfo | null> {
    try {
      const stored = localStorage.getItem('connectedWallet');
      if (!stored) return null;

      const { walletType, uuid } = JSON.parse(stored);
      return await this.connect(walletType, uuid);
    } catch (error) {
      console.warn('Auto-connect failed:', error);
      localStorage.removeItem('connectedWallet');
      return null;
    }
  }

  /**
   * Event listeners
   */
  private setupEventListeners(): void {
    if (!this.provider) return;

    this.provider.on('accountsChanged', this.handleAccountsChanged.bind(this));
    this.provider.on('chainChanged', this.handleChainChanged.bind(this));
    this.provider.on('disconnect', this.handleDisconnect.bind(this));
  }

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

  private handleChainChanged(chainId: string): void {
    const newChainId = parseInt(chainId, 16);
    if (this.currentWallet) {
      this.currentWallet.chainId = newChainId;
    }
    this.emit('chainChanged', newChainId);
    console.log('🔄 Chain changed:', newChainId);
  }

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
export const walletService = new WalletServiceEIP6963();

/**
 * Reown AppKit Configuration for Tenderly Virtual TestNets
 * Following: https://docs.tenderly.co/virtual-testnets/dapp-ui/reown-app-kit
 */

import { createAppKit } from '@reown/appkit/react';
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi';
import { defineChain } from 'viem';
import { QueryClient } from '@tanstack/react-query';

// Define Tenderly Virtual TestNets as custom chains
export const tenderlyOptimismSepolia = defineChain({
  id: 99911155420,
  name: 'Tenderly Optimism Sepolia',
  network: 'tenderly-optimism-sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_OPTIMISM_SEPOLIA_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_OPTIMISM_SEPOLIA_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: 'https://dashboard.tenderly.co/explorer',
    },
  },
  testnet: true,
});

export const tenderlyPolygonAmoy = defineChain({
  id: 80002,
  name: 'Tenderly Polygon Amoy',
  network: 'tenderly-polygon-amoy',
  nativeCurrency: {
    decimals: 18,
    name: 'MATIC',
    symbol: 'MATIC',
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_POLYGON_AMOY_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_POLYGON_AMOY_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: 'https://dashboard.tenderly.co/explorer',
    },
  },
  testnet: true,
});

export const tenderlyBaseSepolia = defineChain({
  id: 84532,
  name: 'Tenderly Base Sepolia',
  network: 'tenderly-base-sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_BASE_SEPOLIA_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_BASE_SEPOLIA_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: 'https://dashboard.tenderly.co/explorer',
    },
  },
  testnet: true,
});

export const tenderlyAvalanche = defineChain({
  id: 99943114,
  name: 'Tenderly Avalanche',
  network: 'tenderly-avalanche',
  nativeCurrency: {
    decimals: 18,
    name: 'AVAX',
    symbol: 'AVAX',
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_AVALANCHE_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_AVALANCHE_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: 'https://dashboard.tenderly.co/explorer',
    },
  },
  testnet: true,
});

// All supported networks
export const tenderlyNetworks = [
  tenderlyOptimismSepolia,
  tenderlyPolygonAmoy,
  tenderlyBaseSepolia,
  tenderlyAvalanche,
];

// Query Client for React Query
export const queryClient = new QueryClient();

// Project ID
export const projectId = import.meta.env.VITE_REOWN_PROJECT_ID || '';

// Metadata
export const metadata = {
  name: 'TotiBase',
  description: 'AI Agent Marketplace on Tenderly Virtual TestNets',
  url:
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://totibase.app',
  icons: [
    typeof window !== 'undefined'
      ? `${window.location.origin}/logo.png`
      : 'https://totibase.app/logo.png',
  ],
};

// Wagmi Adapter
export const wagmiAdapter = new WagmiAdapter({
  networks: tenderlyNetworks,
  projectId,
});

// Create AppKit instance
export const appKit = createAppKit({
  adapters: [wagmiAdapter],
  networks: tenderlyNetworks,
  projectId,
  metadata,
  features: {
    analytics: true,
    email: false,
    socials: [],
  },
  themeMode: 'dark',
  themeVariables: {
    '--w3m-accent': '#8B5CF6', // Purple
    '--w3m-border-radius-master': '8px',
  },
});

// Export wagmi config for use in providers
export const wagmiConfig = wagmiAdapter.wagmiConfig;

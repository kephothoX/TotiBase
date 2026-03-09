/**
 * Tenderly Virtual TestNet Chain Configurations
 * Based on: https://docs.tenderly.co/virtual-testnets/integrations
 */

import { defineChain } from 'viem';

/**
 * Virtual Ethereum Mainnet
 * A simulated Ethereum mainnet for development and testing
 */
export const vMainnet = defineChain({
  id: parseInt(
    import.meta.env.VITE_TENDERLY_VIRTUAL_MAINNET_CHAIN_ID || '73571'
  ),
  name: 'Virtual Ethereum Mainnet',
  nativeCurrency: {
    name: 'Virtual Ether',
    symbol: 'vETH',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_VIRTUAL_MAINNET_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_VIRTUAL_MAINNET_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: import.meta.env.VITE_TENDERLY_VIRTUAL_MAINNET_EXPLORER || '',
    },
  },
  testnet: true,
});

/**
 * Virtual Sepolia Testnet
 */
export const vSepolia = defineChain({
  id: parseInt(
    import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_CHAIN_ID || '73572'
  ),
  name: 'Virtual Sepolia',
  nativeCurrency: {
    name: 'Virtual Sepolia Ether',
    symbol: 'vSepETH',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_EXPLORER || '',
    },
  },
  testnet: true,
});

/**
 * Virtual Optimism Sepolia
 */
export const vOptimismSepolia = defineChain({
  id: 11155420,
  name: 'Virtual Optimism Sepolia',
  nativeCurrency: {
    name: 'Virtual Ether',
    symbol: 'vETH',
    decimals: 18,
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
      url: 'https://dashboard.tenderly.co/',
    },
  },
  testnet: true,
});

/**
 * Virtual Arbitrum Sepolia
 */
export const vArbitrumSepolia = defineChain({
  id: 421614,
  name: 'Virtual Arbitrum Sepolia',
  nativeCurrency: {
    name: 'Virtual Ether',
    symbol: 'vETH',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [import.meta.env.VITE_TENDERLY_ARBITRUM_SEPOLIA_RPC || ''],
    },
    public: {
      http: [import.meta.env.VITE_TENDERLY_ARBITRUM_SEPOLIA_RPC || ''],
    },
  },
  blockExplorers: {
    default: {
      name: 'Tenderly Explorer',
      url: 'https://dashboard.tenderly.co/',
    },
  },
  testnet: true,
});

/**
 * Virtual Polygon Amoy
 */
export const vPolygonAmoy = defineChain({
  id: 80002,
  name: 'Virtual Polygon Amoy',
  nativeCurrency: {
    name: 'Virtual MATIC',
    symbol: 'vMATIC',
    decimals: 18,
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
      url: 'https://dashboard.tenderly.co/',
    },
  },
  testnet: true,
});

/**
 * Virtual Base Sepolia
 */
export const vBaseSepolia = defineChain({
  id: 84532,
  name: 'Virtual Base Sepolia',
  nativeCurrency: {
    name: 'Virtual Ether',
    symbol: 'vETH',
    decimals: 18,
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
      url: 'https://dashboard.tenderly.co/',
    },
  },
  testnet: true,
});

/**
 * Virtual Avalanche
 */
export const vAvalanche = defineChain({
  id: 43113,
  name: 'Virtual Avalanche Fuji',
  nativeCurrency: {
    name: 'Virtual AVAX',
    symbol: 'vAVAX',
    decimals: 18,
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
      url: 'https://dashboard.tenderly.co/',
    },
  },
  testnet: true,
});

/**
 * Get all configured Tenderly chains
 */
export function getTenderlyChains() {
  const chains = [];

  if (import.meta.env.VITE_TENDERLY_VIRTUAL_MAINNET_RPC) {
    chains.push(vMainnet);
  }

  if (import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC) {
    chains.push(vSepolia);
  }

  if (import.meta.env.VITE_TENDERLY_OPTIMISM_SEPOLIA_RPC) {
    chains.push(vOptimismSepolia);
  }

  if (import.meta.env.VITE_TENDERLY_ARBITRUM_SEPOLIA_RPC) {
    chains.push(vArbitrumSepolia);
  }

  if (import.meta.env.VITE_TENDERLY_POLYGON_AMOY_RPC) {
    chains.push(vPolygonAmoy);
  }

  if (import.meta.env.VITE_TENDERLY_BASE_SEPOLIA_RPC) {
    chains.push(vBaseSepolia);
  }

  if (import.meta.env.VITE_TENDERLY_AVALANCHE_RPC) {
    chains.push(vAvalanche);
  }

  return chains;
}

/**
 * Check if a chain ID is a Tenderly Virtual TestNet
 */
export function isTenderlyChain(chainId: number): boolean {
  const tenderlyChains = getTenderlyChains();
  return tenderlyChains.some((chain) => chain.id === chainId);
}

/**
 * Get Tenderly chain by ID
 */
export function getTenderlyChainById(chainId: number) {
  const tenderlyChains = getTenderlyChains();
  return tenderlyChains.find((chain) => chain.id === chainId);
}

/**
 * Get Tenderly Admin RPC URL (for custom methods like tenderly_setBalance)
 */
export function getTenderlyAdminRPC(chainId: number): string | null {
  if (chainId === vMainnet.id) {
    return import.meta.env.VITE_TENDERLY_VIRTUAL_MAINNET_ADMIN_RPC || null;
  }
  if (chainId === vSepolia.id) {
    return import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_ADMIN_RPC || null;
  }
  // Other networks use the same RPC for admin operations
  return null;
}

/**
 * All Tenderly chains for easy import
 */
export const tenderlyChains = {
  vMainnet,
  vSepolia,
  vOptimismSepolia,
  vArbitrumSepolia,
  vPolygonAmoy,
  vBaseSepolia,
  vAvalanche,
};

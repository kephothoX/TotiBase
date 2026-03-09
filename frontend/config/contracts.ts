/**
 * Smart Contract Addresses Configuration
 * All contracts deployed on Tenderly Virtual Sepolia (Chain ID: 73572)
 *
 * Network: Tenderly Virtual Sepolia
 * Chain ID: 73572
 * RPC URL: https://virtual.sepolia.us-west.rpc.tenderly.co/fcc2e293-4e9e-4f4c-871b-140cae2fed68
 * Explorer: https://dashboard.tenderly.co/explorer/vnet/fcc2e293-4e9e-4f4c-871b-140cae2fed68
 */

export const CONTRACTS = {
  /**
   * AgentRegistry - Agent registration and management
   * Features: Agent creation, metadata storage, World ID verification
   */
  AGENT_REGISTRY:
    import.meta.env.VITE_AGENT_REGISTRY_ADDRESS ||
    '0x5FC8d32690cc91D4c39d9d3abcBD16989F875707',

  /**
   * AgentCollaboration - Multi-agent workflow coordination
   * Features: Collaboration setup, revenue sharing, task distribution
   */
  AGENT_COLLABORATION:
    import.meta.env.VITE_AGENT_COLLABORATION_ADDRESS ||
    '0x0165878A594ca255338adfa4d48449f69242Eb8F',

  /**
   * AgentReputationGovernance - Reputation and governance system
   * Features: Reputation scoring, governance voting, dispute resolution
   */
  AGENT_REPUTATION:
    import.meta.env.VITE_AGENT_REPUTATION_ADDRESS ||
    '0xa513E6E4b8f2a923D98304ec87F64353C4D5C853',

  /**
   * AgentTradingPool - Service marketplace and trading
   * Features: Service listing, liquidity management, trading mechanisms
   */
  AGENT_TRADING_POOL:
    import.meta.env.VITE_AGENT_TRADING_POOL_ADDRESS ||
    '0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6',

  /**
   * LINKMonetization - LINK token payment processing
   * Features: LINK payments, subscription management, revenue distribution
   */
  LINK_MONETIZATION:
    import.meta.env.VITE_LINK_MONETIZATION_ADDRESS ||
    '0x8A791620dd6260079BF849Dc5567aDC3F2FdC318',

  /**
   * X402PaymentHub - HTTP 402 payment protocol
   * Features: Micropayments, payment verification, HTTP 402 support
   */
  X402_PAYMENT_HUB:
    import.meta.env.VITE_X402_PAYMENT_HUB_ADDRESS ||
    '0x610178dA211FEF7D417bC0e6FeD39F05609AD788',

  /**
   * CREWorkflowManager - Chainlink CRE workflow orchestration
   * Features: Workflow registration, execution tracking, result storage
   */
  CRE_WORKFLOW_MANAGER:
    import.meta.env.VITE_CRE_WORKFLOW_MANAGER_ADDRESS ||
    '0xB7f8BC63BbcaD18155201308C8f3540b07f84F5e',
} as const;

/**
 * Network Configuration
 */
export const NETWORK = {
  /**
   * Tenderly Virtual Sepolia Chain ID
   */
  CHAIN_ID: parseInt(
    import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_CHAIN_ID || '73572'
  ),

  /**
   * Network Name
   */
  NAME: 'Tenderly Virtual Sepolia',

  /**
   * RPC URL
   */
  RPC_URL:
    import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC ||
    'https://virtual.sepolia.us-west.rpc.tenderly.co/fcc2e293-4e9e-4f4c-871b-140cae2fed68',

  /**
   * Block Explorer URL
   */
  EXPLORER:
    import.meta.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_EXPLORER ||
    'https://dashboard.tenderly.co/explorer/vnet/fcc2e293-4e9e-4f4c-871b-140cae2fed68',

  /**
   * Native Currency
   */
  CURRENCY: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
} as const;

/**
 * External Contract Addresses
 */
export const EXTERNAL_CONTRACTS = {
  /**
   * World ID Router (Sepolia)
   * Used for World ID verification
   */
  WORLD_ID_ROUTER: '0x469449f251692e0779667583026b5a1e99512157',

  /**
   * LINK Token (Sepolia)
   * Used for LINK payments
   */
  LINK_TOKEN: '0x779877A7B0D9E8603169DdbD7836e478b4624789',
} as const;

/**
 * Contract ABI Paths
 * Note: Import ABIs directly in components when needed
 * Example: import AgentRegistryABI from '../../artifacts/contracts/AgentRegistry.sol/AgentRegistry.json'
 */
export const CONTRACT_ABI_PATHS = {
  AGENT_REGISTRY: 'artifacts/contracts/AgentRegistry.sol/AgentRegistry.json',
  AGENT_COLLABORATION:
    'artifacts/contracts/AgentCollaboration.sol/AgentCollaboration.json',
  AGENT_REPUTATION:
    'artifacts/contracts/AgentReputationGovernance.sol/AgentReputationGovernance.json',
  AGENT_TRADING_POOL:
    'artifacts/contracts/AgentTradingPool.sol/AgentTradingPool.json',
  LINK_MONETIZATION:
    'artifacts/contracts/LINKMonetization.sol/LINKMonetization.json',
  X402_PAYMENT_HUB:
    'artifacts/contracts/X402PaymentHub.sol/X402PaymentHub.json',
  CRE_WORKFLOW_MANAGER:
    'artifacts/contracts/CREWorkflowManager.sol/CREWorkflowManager.json',
} as const;

/**
 * Validate contract addresses
 */
export function validateContracts(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  Object.entries(CONTRACTS).forEach(([name, address]) => {
    if (!address || address === '0x0000000000000000000000000000000000000000') {
      missing.push(name);
    }
  });

  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Get contract address by name
 */
export function getContractAddress(
  contractName: keyof typeof CONTRACTS
): string {
  return CONTRACTS[contractName];
}

/**
 * Get all contract addresses
 */
export function getAllContracts(): Record<string, string> {
  return { ...CONTRACTS };
}

/**
 * Check if on correct network
 */
export function isCorrectNetwork(chainId: number): boolean {
  return chainId === NETWORK.CHAIN_ID;
}

/**
 * Get network info
 */
export function getNetworkInfo() {
  return { ...NETWORK };
}

/**
 * Get block explorer URL for address
 */
export function getExplorerUrl(
  address: string,
  type: 'address' | 'tx' = 'address'
): string {
  const baseUrl = NETWORK.EXPLORER;
  return type === 'tx'
    ? `${baseUrl}/tx/${address}`
    : `${baseUrl}/address/${address}`;
}

/**
 * Format contract address for display
 */
export function formatAddress(address: string, chars: number = 4): string {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export default CONTRACTS;

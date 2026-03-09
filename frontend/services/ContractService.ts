/**
 * Smart Contract Interaction Service
 * Handles all interactions with deployed TotiBase contracts
 */

import { BrowserProvider, Contract, parseEther, formatEther } from 'ethers';
import { walletService } from './WalletService';

// Contract ABIs (simplified - add full ABIs as needed)
const AGENT_REGISTRY_ABI = [
  'function registerAgent(bytes32 agentId, uint256 nullifierHash, uint256 root, uint256[8] proof, uint256 verificationLevel, address agentAddress, string metadataURI) external',
  'function agents(bytes32 agentId) external view returns (bytes32 agentId, uint256 nullifierHash, address agentAddress, address creatorAddress, string metadataURI, bool isActive, uint256 reputation, uint256 totalJobs, uint256 successfulJobs, uint256 registeredAt, uint256 verificationLevel)',
  'function getAgentsByCreator(address creator) external view returns (bytes32[] memory)',
  'function updateAgentMetadata(bytes32 agentId, string metadataURI) external',
  'function deactivateAgent(bytes32 agentId) external',
  'function reactivateAgent(bytes32 agentId) external',
  'function totalAgents() external view returns (uint256)',
  'event AgentRegistered(bytes32 indexed agentId, uint256 indexed nullifierHash, address indexed creatorAddress, string metadataURI, uint256 verificationLevel)',
];

const AGENT_COLLABORATION_ABI = [
  'function createCollaboration(bytes32 collaborationId, bytes32[] participantAgents, string goal, uint8 strategy) external payable',
  'function completeCollaboration(bytes32 collaborationId, bytes32 resultHash) external',
  'function collaborations(bytes32 collaborationId) external view returns (bytes32 collaborationId, bytes32[] participantAgents, address initiator, string goal, uint8 strategy, uint8 status, uint256 totalPayment, uint256 createdAt, uint256 completedAt, bytes32 resultHash)',
  'event CollaborationCreated(bytes32 indexed collaborationId, address indexed initiator, uint256 participantCount, uint256 totalPayment)',
];

const AGENT_REPUTATION_ABI = [
  'function submitReview(bytes32 agentId, uint256 rating, string comment) external',
  'function getAgentReputation(bytes32 agentId) external view returns (uint256 totalReviews, uint256 averageRating, uint256 totalRating)',
  'event ReviewSubmitted(bytes32 indexed agentId, address indexed reviewer, uint256 rating)',
];

const X402_PAYMENT_HUB_ABI = [
  'function createPaymentRequest(bytes32 agentId, uint256 amount, string serviceDescription) external returns (bytes32)',
  'function fulfillPayment(bytes32 paymentId) external payable',
  'function paymentRequests(bytes32 paymentId) external view returns (bytes32 paymentId, bytes32 agentId, address requester, uint256 amount, string serviceDescription, bool fulfilled, uint256 createdAt, uint256 fulfilledAt)',
  'event PaymentRequestCreated(bytes32 indexed paymentId, bytes32 indexed agentId, address indexed requester, uint256 amount)',
  'event PaymentFulfilled(bytes32 indexed paymentId, address indexed payer, uint256 amount)',
];

interface ContractAddresses {
  agentRegistry: string;
  agentCollaboration: string;
  agentReputation: string;
  agentTradingPool: string;
  linkMonetization: string;
  x402PaymentHub: string;
  creWorkflowManager: string;
}

class ContractService {
  private provider: BrowserProvider | null = null;
  private contracts: Map<string, Contract> = new Map();
  private addresses: ContractAddresses;

  constructor() {
    this.addresses = {
      agentRegistry: import.meta.env.VITE_AGENT_REGISTRY_ADDRESS || '',
      agentCollaboration:
        import.meta.env.VITE_AGENT_COLLABORATION_ADDRESS || '',
      agentReputation: import.meta.env.VITE_AGENT_REPUTATION_ADDRESS || '',
      agentTradingPool: import.meta.env.VITE_AGENT_TRADING_POOL_ADDRESS || '',
      linkMonetization: import.meta.env.VITE_LINK_MONETIZATION_ADDRESS || '',
      x402PaymentHub: import.meta.env.VITE_X402_PAYMENT_HUB_ADDRESS || '',
      creWorkflowManager:
        import.meta.env.VITE_CRE_WORKFLOW_MANAGER_ADDRESS || '',
    };

    this.checkConfiguration();
  }

  /**
   * Check if contracts are configured
   */
  private checkConfiguration(): void {
    const unconfigured = Object.entries(this.addresses)
      .filter(
        ([_, addr]) =>
          !addr || addr === '0x0000000000000000000000000000000000000000'
      )
      .map(([name]) => name);

    if (unconfigured.length > 0) {
      console.warn(
        `⚠️ Some contracts not configured: ${unconfigured.join(', ')}\n` +
          'Deploy contracts with: npm run deploy:all'
      );
    }
  }

  /**
   * Initialize provider and contracts
   */
  async initialize(): Promise<void> {
    const wallet = walletService.getCurrentWallet();
    if (!wallet) {
      throw new Error('Wallet not connected');
    }

    const web3 = walletService.getWeb3();
    if (!web3) {
      throw new Error('Web3 not initialized');
    }

    // Create ethers provider from Web3 provider
    this.provider = new BrowserProvider(window.ethereum as any);

    // Initialize contracts
    if (this.addresses.agentRegistry) {
      const signer = await this.provider.getSigner();
      this.contracts.set(
        'agentRegistry',
        new Contract(this.addresses.agentRegistry, AGENT_REGISTRY_ABI, signer)
      );
    }

    if (this.addresses.agentCollaboration) {
      const signer = await this.provider.getSigner();
      this.contracts.set(
        'agentCollaboration',
        new Contract(
          this.addresses.agentCollaboration,
          AGENT_COLLABORATION_ABI,
          signer
        )
      );
    }

    if (this.addresses.agentReputation) {
      const signer = await this.provider.getSigner();
      this.contracts.set(
        'agentReputation',
        new Contract(
          this.addresses.agentReputation,
          AGENT_REPUTATION_ABI,
          signer
        )
      );
    }

    if (this.addresses.x402PaymentHub) {
      const signer = await this.provider.getSigner();
      this.contracts.set(
        'x402PaymentHub',
        new Contract(
          this.addresses.x402PaymentHub,
          X402_PAYMENT_HUB_ABI,
          signer
        )
      );
    }

    console.log('✅ Contract service initialized');
  }

  /**
   * Get contract instance
   */
  private getContract(name: string): Contract {
    const contract = this.contracts.get(name);
    if (!contract) {
      throw new Error(
        `Contract ${name} not initialized. Call initialize() first.`
      );
    }
    return contract;
  }

  /**
   * Register agent on-chain
   */
  async registerAgent(
    agentId: string,
    nullifierHash: string,
    merkleRoot: string,
    proof: string[],
    verificationLevel: number,
    agentAddress: string,
    metadataURI: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const contract = this.getContract('agentRegistry');

      // Convert agentId to bytes32
      const agentIdBytes32 = agentId.startsWith('0x')
        ? agentId
        : `0x${agentId}`;

      const tx = await contract.registerAgent(
        agentIdBytes32,
        nullifierHash,
        merkleRoot,
        proof,
        verificationLevel,
        agentAddress,
        metadataURI
      );

      console.log('📝 Transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('✅ Agent registered on-chain:', receipt.hash);

      return { success: true, txHash: receipt.hash };
    } catch (error: any) {
      console.error('❌ Failed to register agent on-chain:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get agent from on-chain registry
   */
  async getAgent(agentId: string): Promise<any> {
    try {
      const contract = this.getContract('agentRegistry');
      const agentIdBytes32 = agentId.startsWith('0x')
        ? agentId
        : `0x${agentId}`;

      const agent = await contract.agents(agentIdBytes32);

      return {
        agentId: agent.agentId,
        nullifierHash: agent.nullifierHash.toString(),
        agentAddress: agent.agentAddress,
        creatorAddress: agent.creatorAddress,
        metadataURI: agent.metadataURI,
        isActive: agent.isActive,
        reputation: agent.reputation.toString(),
        totalJobs: agent.totalJobs.toString(),
        successfulJobs: agent.successfulJobs.toString(),
        registeredAt: agent.registeredAt.toString(),
        verificationLevel: agent.verificationLevel.toString(),
      };
    } catch (error: any) {
      console.error('❌ Failed to get agent:', error);
      throw error;
    }
  }

  /**
   * Get agents by creator
   */
  async getAgentsByCreator(creatorAddress: string): Promise<string[]> {
    try {
      const contract = this.getContract('agentRegistry');
      const agentIds = await contract.getAgentsByCreator(creatorAddress);
      return agentIds.map((id: any) => id.toString());
    } catch (error: any) {
      console.error('❌ Failed to get agents by creator:', error);
      throw error;
    }
  }

  /**
   * Update agent metadata
   */
  async updateAgentMetadata(
    agentId: string,
    metadataURI: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const contract = this.getContract('agentRegistry');
      const agentIdBytes32 = agentId.startsWith('0x')
        ? agentId
        : `0x${agentId}`;

      const tx = await contract.updateAgentMetadata(
        agentIdBytes32,
        metadataURI
      );
      const receipt = await tx.wait();

      console.log('✅ Agent metadata updated:', receipt.hash);
      return { success: true, txHash: receipt.hash };
    } catch (error: any) {
      console.error('❌ Failed to update agent metadata:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create collaboration
   */
  async createCollaboration(
    collaborationId: string,
    participantAgents: string[],
    goal: string,
    strategy: number,
    paymentAmount: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const contract = this.getContract('agentCollaboration');
      const collabIdBytes32 = collaborationId.startsWith('0x')
        ? collaborationId
        : `0x${collaborationId}`;
      const participantBytes32 = participantAgents.map((id) =>
        id.startsWith('0x') ? id : `0x${id}`
      );

      const tx = await contract.createCollaboration(
        collabIdBytes32,
        participantBytes32,
        goal,
        strategy,
        { value: parseEther(paymentAmount) }
      );

      const receipt = await tx.wait();
      console.log('✅ Collaboration created:', receipt.hash);

      return { success: true, txHash: receipt.hash };
    } catch (error: any) {
      console.error('❌ Failed to create collaboration:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Submit review
   */
  async submitReview(
    agentId: string,
    rating: number,
    comment: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const contract = this.getContract('agentReputation');
      const agentIdBytes32 = agentId.startsWith('0x')
        ? agentId
        : `0x${agentId}`;

      const tx = await contract.submitReview(agentIdBytes32, rating, comment);
      const receipt = await tx.wait();

      console.log('✅ Review submitted:', receipt.hash);
      return { success: true, txHash: receipt.hash };
    } catch (error: any) {
      console.error('❌ Failed to submit review:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get agent reputation
   */
  async getAgentReputation(agentId: string): Promise<{
    totalReviews: string;
    averageRating: string;
    totalRating: string;
  }> {
    try {
      const contract = this.getContract('agentReputation');
      const agentIdBytes32 = agentId.startsWith('0x')
        ? agentId
        : `0x${agentId}`;

      const reputation = await contract.getAgentReputation(agentIdBytes32);

      return {
        totalReviews: reputation.totalReviews.toString(),
        averageRating: reputation.averageRating.toString(),
        totalRating: reputation.totalRating.toString(),
      };
    } catch (error: any) {
      console.error('❌ Failed to get agent reputation:', error);
      throw error;
    }
  }

  /**
   * Create payment request
   */
  async createPaymentRequest(
    agentId: string,
    amount: string,
    serviceDescription: string
  ): Promise<{
    success: boolean;
    paymentId?: string;
    txHash?: string;
    error?: string;
  }> {
    try {
      const contract = this.getContract('x402PaymentHub');
      const agentIdBytes32 = agentId.startsWith('0x')
        ? agentId
        : `0x${agentId}`;

      const tx = await contract.createPaymentRequest(
        agentIdBytes32,
        parseEther(amount),
        serviceDescription
      );

      const receipt = await tx.wait();
      if (!receipt) {
        throw new Error('Transaction receipt is null');
      }

      // Extract payment ID from event (may be undefined)
      let paymentId: string | undefined;
      try {
        const logs = receipt.logs || [];
        const event = logs.find((log: any) => {
          if (!log || !log.topics || !log.topics[0]) return false;
          try {
            const eventInterface = contract.interface.getEvent(
              'PaymentRequestCreated'
            );
            return eventInterface && log.topics[0] === eventInterface.topicHash;
          } catch {
            return false;
          }
        });
        if (event && event.topics && event.topics[1]) {
          paymentId = event.topics[1];
        }
      } catch {
        // Event extraction failed, continue without paymentId
      }

      console.log('✅ Payment request created:', receipt.hash);
      return {
        success: true,
        paymentId,
        txHash: receipt.hash,
      };
    } catch (error: any) {
      console.error('❌ Failed to create payment request:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Fulfill payment
   */
  async fulfillPayment(
    paymentId: string,
    amount: string
  ): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const contract = this.getContract('x402PaymentHub');
      const paymentIdBytes32 = paymentId.startsWith('0x')
        ? paymentId
        : `0x${paymentId}`;

      const tx = await contract.fulfillPayment(paymentIdBytes32, {
        value: parseEther(amount),
      });

      const receipt = await tx.wait();
      console.log('✅ Payment fulfilled:', receipt.hash);

      return { success: true, txHash: receipt.hash };
    } catch (error: any) {
      console.error('❌ Failed to fulfill payment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get total agents count
   */
  async getTotalAgents(): Promise<number> {
    try {
      const contract = this.getContract('agentRegistry');
      const total = await contract.totalAgents();
      return Number(total);
    } catch (error: any) {
      console.error('❌ Failed to get total agents:', error);
      return 0;
    }
  }

  /**
   * Check if contracts are deployed
   */
  isConfigured(): boolean {
    return Object.values(this.addresses).some(
      (addr) => addr && addr !== '0x0000000000000000000000000000000000000000'
    );
  }

  /**
   * Get contract addresses
   */
  getAddresses(): ContractAddresses {
    return { ...this.addresses };
  }
}

// Export singleton instance
export const contractService = new ContractService();

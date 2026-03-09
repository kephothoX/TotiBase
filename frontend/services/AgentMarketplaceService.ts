/**
 * Agent Marketplace Service
 * Manage agent listings, discovery, and hiring
 */

import type {
  Agent,
  MarketplaceListing,
  MarketplaceFilters,
  SearchResult,
  Purchase,
  Review,
  MarketplaceStats,
} from '../types';
import { geminiService } from './GeminiAIService';
import { ipfsStorageService } from './IPFSStorageService';
import { x402PaymentService } from './X402PaymentService';

export class AgentMarketplaceService {
  private agents: Map<string, Agent>;
  private listings: Map<string, MarketplaceListing>;
  private purchases: Map<string, Purchase>;
  private reviews: Map<string, Review[]>;
  private contractAddress: string;

  constructor() {
    this.agents = new Map();
    this.listings = new Map();
    this.purchases = new Map();
    this.reviews = new Map();
    this.contractAddress = import.meta.env.VITE_AGENT_REGISTRY_ADDRESS || '';

    if (!this.contractAddress) {
      console.warn(
        '⚠️ Agent Registry address not configured. Set VITE_AGENT_REGISTRY_ADDRESS in .env'
      );
    }

    // Load agents from database on startup
    this.loadAgentsFromDatabase();
  }

  /**
   * Reload agents from backend
   */
  async reloadAgents(): Promise<void> {
    console.log('🔄 Reloading agents from backend...');
    this.agents.clear(); // Clear current agents
    await this.loadAgentsFromDatabase();
  }

  /**
   * Load agents from database
   */
  private async loadAgentsFromDatabase(): Promise<void> {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/api/agents`);

      if (!response.ok) {
        throw new Error(`Failed to fetch agents: ${response.statusText}`);
      }

      const data = await response.json();

      // Backend returns data.agents, not data.items
      if (data.success && data.agents) {
        data.agents.forEach((agent: Agent) => {
          this.agents.set(agent.id, agent);
        });
        console.log(`📂 Loaded ${data.agents.length} agents from backend`);
      } else {
        console.warn('⚠️ No agents returned from backend');
      }
    } catch (error) {
      console.warn('⚠️ Failed to load agents from backend:', error);
    }
  }

  /**
   * List an agent on the marketplace
   */
  async listAgent(agent: Agent): Promise<string> {
    try {
      // Upload agent metadata to IPFS (optional)
      if (ipfsStorageService.isConfigured()) {
        try {
          const metadata = {
            name: agent.name,
            description: agent.description,
            capabilities: agent.capabilities,
            metadata: agent.metadata,
          };

          const ipfsResult = await ipfsStorageService.uploadJSON(
            metadata,
            `agent-${agent.id}`
          );
          agent.metadata.ipfsHash = ipfsResult.cid;
          console.log('📦 Agent metadata uploaded to IPFS:', ipfsResult.cid);
        } catch (ipfsError) {
          console.warn(
            '⚠️ IPFS upload failed (continuing without it):',
            ipfsError
          );
          // Continue without IPFS - it's optional
        }
      }

      // Store agent
      this.agents.set(agent.id, agent);

      // Create marketplace listing
      const listingId = this.generateListingId();
      const listing: MarketplaceListing = {
        id: listingId,
        type: 'agent',
        itemId: agent.id,
        seller: agent.owner,
        price: agent.price,
        currency: 'USDC',
        status: 'active',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        featured: false,
        views: 0,
        purchases: 0,
      };

      this.listings.set(listingId, listing);

      console.log('🏪 Agent listed on marketplace:', agent.id);
      return listingId;
    } catch (error) {
      console.error('❌ Agent listing error:', error);
      throw error;
    }
  }

  /**
   * Search agents with filters
   */
  async searchAgents(
    query: string,
    filters?: MarketplaceFilters,
    page: number = 1,
    pageSize: number = 10
  ): Promise<SearchResult> {
    try {
      let results = Array.from(this.agents.values());

      // Apply text search
      if (query) {
        const lowerQuery = query.toLowerCase();
        results = results.filter(
          (agent) =>
            agent.name.toLowerCase().includes(lowerQuery) ||
            agent.description.toLowerCase().includes(lowerQuery) ||
            agent.metadata.tags.some((tag) =>
              tag.toLowerCase().includes(lowerQuery)
            ) ||
            agent.capabilities.some((cap) =>
              cap.name.toLowerCase().includes(lowerQuery)
            )
        );
      }

      // Apply filters
      if (filters) {
        if (filters.category) {
          results = results.filter(
            (agent) => agent.metadata.category === filters.category
          );
        }

        if (filters.minPrice !== undefined) {
          results = results.filter((agent) => agent.price >= filters.minPrice!);
        }

        if (filters.maxPrice !== undefined) {
          results = results.filter((agent) => agent.price <= filters.maxPrice!);
        }

        if (filters.minReputation !== undefined) {
          results = results.filter(
            (agent) => agent.reputation >= filters.minReputation!
          );
        }

        if (filters.verified !== undefined) {
          results = results.filter(
            (agent) => agent.worldIdVerified === filters.verified
          );
        }

        if (filters.tags && filters.tags.length > 0) {
          results = results.filter((agent) =>
            filters.tags!.some((tag) => agent.metadata.tags.includes(tag))
          );
        }
      }

      // Apply sorting
      const sortBy = filters?.sortBy || 'created';
      const sortOrder = filters?.sortOrder || 'desc';

      results.sort((a, b) => {
        let comparison = 0;

        switch (sortBy) {
          case 'price':
            comparison = a.price - b.price;
            break;
          case 'reputation':
            comparison = a.reputation - b.reputation;
            break;
          case 'created':
            comparison = a.createdAt - b.createdAt;
            break;
          case 'popularity':
            comparison = a.stats.totalJobs - b.stats.totalJobs;
            break;
          case 'rating':
            comparison = a.stats.averageRating - b.stats.averageRating;
            break;
        }

        return sortOrder === 'asc' ? comparison : -comparison;
      });

      // Paginate
      const total = results.length;
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      const items = results.slice(start, end);

      console.log(`🔍 Search found ${total} agents, showing ${items.length}`);

      return {
        items,
        total,
        page,
        pageSize,
        hasMore: end < total,
      };
    } catch (error) {
      console.error('❌ Agent search error:', error);
      throw error;
    }
  }

  /**
   * Get agent by ID
   */
  async getAgent(agentId: string): Promise<Agent> {
    const agent = this.agents.get(agentId);

    if (!agent) {
      throw new Error('Agent not found');
    }

    // Load full configuration from IPFS if available
    if (agent.metadata.ipfsHash && ipfsStorageService.isConfigured()) {
      try {
        const ipfsConfig = await ipfsStorageService.loadAgentConfig(
          agent.metadata.ipfsHash
        );

        // Merge IPFS config with local agent data
        if (ipfsConfig.aiConfiguration) {
          (agent as any).aiConfiguration = ipfsConfig.aiConfiguration;
        }
        if (ipfsConfig.workflows) {
          (agent as any).workflows = ipfsConfig.workflows;
        }
        if (ipfsConfig.deployment) {
          (agent as any).deployment = ipfsConfig.deployment;
        }

        console.log(
          '📥 Agent config loaded from IPFS:',
          agent.metadata.ipfsHash
        );
      } catch (error) {
        console.warn('⚠️ Failed to load IPFS config:', error);
        // Continue with local data
      }
    }

    // Increment views
    this.incrementAgentViews(agentId);

    return agent;
  }

  /**
   * Get agents by owner
   */
  getAgentsByOwner(owner: string): Agent[] {
    return Array.from(this.agents.values()).filter(
      (agent) => agent.owner === owner
    );
  }

  /**
   * Hire an agent
   */
  async hireAgent(request: {
    agentId: string;
    task: string;
    budget: number;
    deadline?: number;
    requirements?: string[];
  }): Promise<{
    success: boolean;
    executionId?: string;
    paymentId?: string;
    estimatedCompletion?: number;
    error?: string;
    code?: string;
    requiredBalance?: number;
    currentBalance?: number;
    shortfall?: number;
  }> {
    try {
      const agent = this.agents.get(request.agentId);

      if (!agent) {
        return { success: false, error: 'Agent not found' };
      }

      if (agent.status !== 'active') {
        return { success: false, error: 'Agent is not active' };
      }

      if (request.budget < agent.price) {
        return {
          success: false,
          error: `Insufficient budget. Agent requires ${agent.price} USDC`,
        };
      }

      // Get wallet balance
      let walletBalance = 0;
      let buyerAddress = 'current-user';

      try {
        const { walletService } = await import('./WalletService');
        const wallet = walletService.getCurrentWallet();
        const web3 = walletService.getWeb3();

        if (wallet && web3) {
          buyerAddress = wallet.address;
          const balanceWei = await web3.eth.getBalance(wallet.address);
          walletBalance = parseFloat(web3.utils.fromWei(balanceWei, 'ether'));
          console.log('💰 Wallet balance for hiring:', walletBalance, 'ETH');
        }
      } catch (error) {
        console.warn('Could not get wallet balance:', error);
      }

      // Create payment
      const payment = await x402PaymentService.createPayment({
        to: agent.owner,
        amount: agent.price,
        currency: 'USDC',
        type: 'agent-hire',
        metadata: {
          itemId: request.agentId,
          itemType: 'agent',
          description: `Hire ${agent.name} for task`,
        },
        escrow: true,
        autoRelease: false,
      });

      // Create execution record
      const executionId = this.generateExecutionId();

      // Estimate completion time (based on agent's average response time)
      const estimatedCompletion = Date.now() + agent.stats.responseTime * 2;

      // Record purchase with balance info
      const purchaseId = this.generatePurchaseId();
      const purchase: Purchase = {
        id: purchaseId,
        buyer: buyerAddress,
        seller: agent.owner,
        listingId: '', // Would be set if listing exists
        itemId: request.agentId,
        itemType: 'agent',
        price: agent.price,
        currency: 'USDC',
        paymentId: payment.id,
        status: 'processing',
        createdAt: Date.now(),
      };

      // Send to backend with balance info
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
        const response = await fetch(`${apiUrl}/api/purchases`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...purchase,
            buyerAddress,
            walletBalance,
            executionId,
          }),
        });

        const result = await response.json();

        // Handle insufficient balance error
        if (response.status === 402 || result.code === 'INSUFFICIENT_BALANCE') {
          return {
            success: false,
            error: result.error,
            code: 'INSUFFICIENT_BALANCE',
            requiredBalance: result.requiredBalance,
            currentBalance: result.currentBalance,
            shortfall: result.shortfall,
          };
        }

        if (!result.success) {
          throw new Error(result.error || 'Failed to create purchase');
        }

        console.log(
          '✅ Purchase created with balance check:',
          result.balanceCheck
        );
      } catch (error) {
        console.error('Failed to create purchase in backend:', error);
        // Continue with local storage even if backend fails
      }

      this.purchases.set(purchaseId, purchase);

      // Update agent stats
      agent.stats.totalJobs++;
      this.agents.set(request.agentId, agent);

      // Update listing stats
      const listing = Array.from(this.listings.values()).find(
        (l) => l.itemId === request.agentId
      );
      if (listing) {
        listing.purchases++;
        this.listings.set(listing.id, listing);
      }

      console.log('✅ Agent hired:', request.agentId);

      return {
        success: true,
        executionId,
        paymentId: payment.id,
        estimatedCompletion,
      };
    } catch (error) {
      console.error('❌ Agent hire error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get agent reputation score
   */
  async getAgentReputation(agentId: string): Promise<number> {
    const agent = this.agents.get(agentId);

    if (!agent) {
      throw new Error('Agent not found');
    }

    // Calculate reputation based on multiple factors
    const baseReputation = agent.reputation;
    const successRate =
      agent.stats.totalJobs > 0
        ? (agent.stats.successfulJobs / agent.stats.totalJobs) * 100
        : 50;
    const reviewScore = agent.stats.averageRating * 20; // Convert 5-star to 100 scale

    // Weighted average
    const reputation =
      baseReputation * 0.4 + successRate * 0.3 + reviewScore * 0.3;

    return Math.round(Math.min(100, Math.max(0, reputation)));
  }

  /**
   * Update agent reputation
   */
  async updateAgentReputation(
    agentId: string,
    jobSuccess: boolean
  ): Promise<void> {
    const agent = this.agents.get(agentId);

    if (!agent) {
      throw new Error('Agent not found');
    }

    if (jobSuccess) {
      agent.stats.successfulJobs++;
      agent.reputation = Math.min(100, agent.reputation + 1);
    } else {
      agent.stats.failedJobs++;
      agent.reputation = Math.max(0, agent.reputation - 2);
    }

    agent.updatedAt = Date.now();
    this.agents.set(agentId, agent);

    console.log(
      `📊 Reputation updated for ${agentId}: ${agent.reputation}/100`
    );
  }

  /**
   * Add review for an agent
   */
  async addReview(
    agentId: string,
    reviewer: string,
    rating: number,
    comment: string
  ): Promise<Review> {
    const agent = this.agents.get(agentId);

    if (!agent) {
      throw new Error('Agent not found');
    }

    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    const review: Review = {
      id: this.generateReviewId(),
      itemId: agentId,
      itemType: 'agent',
      reviewer,
      rating,
      comment,
      createdAt: Date.now(),
      helpful: 0,
    };

    // Store review
    const agentReviews = this.reviews.get(agentId) || [];
    agentReviews.push(review);
    this.reviews.set(agentId, agentReviews);

    // Update agent average rating
    const totalRating = agentReviews.reduce((sum, r) => sum + r.rating, 0);
    agent.stats.averageRating = totalRating / agentReviews.length;
    this.agents.set(agentId, agent);

    console.log(`⭐ Review added for ${agentId}: ${rating}/5`);

    return review;
  }

  /**
   * Get reviews for an agent
   */
  getAgentReviews(agentId: string): Review[] {
    return this.reviews.get(agentId) || [];
  }

  /**
   * Get featured agents
   */
  getFeaturedAgents(limit: number = 6): Agent[] {
    return Array.from(this.agents.values())
      .filter((agent) => agent.status === 'active')
      .sort((a, b) => {
        // Sort by reputation and total jobs
        const scoreA = a.reputation * 0.6 + a.stats.totalJobs * 0.4;
        const scoreB = b.reputation * 0.6 + b.stats.totalJobs * 0.4;
        return scoreB - scoreA;
      })
      .slice(0, limit);
  }

  /**
   * Get trending agents
   */
  getTrendingAgents(limit: number = 6): Agent[] {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;

    return Array.from(this.agents.values())
      .filter((agent) => agent.status === 'active' && agent.createdAt > weekAgo)
      .sort((a, b) => b.stats.totalJobs - a.stats.totalJobs)
      .slice(0, limit);
  }

  /**
   * Get marketplace statistics
   */
  getMarketplaceStats(): MarketplaceStats {
    const allListings = Array.from(this.listings.values());
    const agentListings = allListings.filter((l) => l.type === 'agent');

    const totalVolume = Array.from(this.purchases.values())
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + p.price, 0);

    const totalTransactions = this.purchases.size;

    const averagePrice =
      agentListings.length > 0
        ? agentListings.reduce((sum, l) => sum + l.price, 0) /
          agentListings.length
        : 0;

    // Calculate top categories
    const categoryMap = new Map<string, { count: number; volume: number }>();

    Array.from(this.agents.values()).forEach((agent) => {
      const category = agent.metadata.category;
      const existing = categoryMap.get(category) || { count: 0, volume: 0 };
      existing.count++;
      existing.volume += agent.stats.totalEarnings;
      categoryMap.set(category, existing);
    });

    const topCategories = Array.from(categoryMap.entries())
      .map(([category, stats]) => ({
        category,
        count: stats.count,
        volume: stats.volume,
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 5);

    return {
      totalListings: allListings.length,
      activeListings: allListings.filter((l) => l.status === 'active').length,
      totalAgents: this.agents.size,
      totalResources: 0, // Will be implemented with ResourceMarketplace
      totalVolume,
      totalTransactions,
      averagePrice,
      topCategories,
    };
  }

  /**
   * Update agent status
   */
  async updateAgentStatus(
    agentId: string,
    status: Agent['status']
  ): Promise<boolean> {
    const agent = this.agents.get(agentId);

    if (!agent) {
      return false;
    }

    agent.status = status;
    agent.updatedAt = Date.now();
    this.agents.set(agentId, agent);

    console.log(`🔄 Agent status updated: ${agentId} -> ${status}`);
    return true;
  }

  /**
   * Increment agent views
   */
  incrementAgentViews(agentId: string): void {
    const listing = Array.from(this.listings.values()).find(
      (l) => l.itemId === agentId
    );

    if (listing) {
      listing.views++;
      this.listings.set(listing.id, listing);
    }
  }

  /**
   * Get similar agents
   */
  async getSimilarAgents(agentId: string, limit: number = 4): Promise<Agent[]> {
    const agent = this.agents.get(agentId);

    if (!agent) {
      return [];
    }

    // Find agents with similar capabilities or category
    const similar = Array.from(this.agents.values())
      .filter((a) => a.id !== agentId && a.status === 'active')
      .map((a) => {
        let score = 0;

        // Same category
        if (a.metadata.category === agent.metadata.category) {
          score += 3;
        }

        // Similar capabilities
        const commonCapabilities = a.capabilities.filter((cap) =>
          agent.capabilities.some((c) => c.id === cap.id)
        ).length;
        score += commonCapabilities;

        // Similar price range
        const priceDiff = Math.abs(a.price - agent.price);
        if (priceDiff < agent.price * 0.3) {
          score += 2;
        }

        return { agent: a, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((item) => item.agent);

    return similar;
  }

  /**
   * Helper methods
   */
  private generateListingId(): string {
    return `listing_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 15)}`;
  }

  private generateExecutionId(): string {
    return `exec_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generatePurchaseId(): string {
    return `purchase_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 15)}`;
  }

  private generateReviewId(): string {
    return `review_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 15)}`;
  }

  /**
   * Clear all data (for testing)
   */
  clearData(): void {
    this.agents.clear();
    this.listings.clear();
    this.purchases.clear();
    this.reviews.clear();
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
    totalAgents: number;
    activeAgents: number;
    totalListings: number;
    totalPurchases: number;
  } {
    return {
      configured: this.isConfigured(),
      totalAgents: this.agents.size,
      activeAgents: Array.from(this.agents.values()).filter(
        (a) => a.status === 'active'
      ).length,
      totalListings: this.listings.size,
      totalPurchases: this.purchases.size,
    };
  }
}

// Export singleton instance
export const agentMarketplaceService = new AgentMarketplaceService();

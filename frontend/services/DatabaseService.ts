/**
 * Database Service
 * Frontend interface to backend Redis database
 */

import type { Agent, Purchase, Review } from '../types';

export class DatabaseService {
  private apiUrl: string;

  constructor() {
    this.apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  }

  // ============================================================================
  // AGENT OPERATIONS
  // ============================================================================

  /**
   * Get all agents with filters
   */
  async getAgents(filters?: {
    query?: string;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    minReputation?: number;
    verified?: boolean;
    sortBy?: string;
    sortOrder?: string;
    limit?: number;
    offset?: number;
  }): Promise<{
    agents: Agent[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const params = new URLSearchParams();

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
    }

    const response = await fetch(`${this.apiUrl}/api/agents?${params}`);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get agents');
    }

    return {
      agents: data.agents,
      total: data.total,
      page: data.page,
      pageSize: data.pageSize,
    };
  }

  /**
   * Get agent by ID
   */
  async getAgent(id: string): Promise<Agent> {
    const response = await fetch(`${this.apiUrl}/api/agents/${id}`);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get agent');
    }

    return data.agent;
  }

  /**
   * Create agent
   */
  async createAgent(
    agent: Agent
  ): Promise<{ agent: Agent; listingId: string }> {
    const response = await fetch(`${this.apiUrl}/api/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(agent),
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to create agent');
    }

    return { agent: data.agent, listingId: data.listingId };
  }

  /**
   * Update agent
   */
  async updateAgent(id: string, updates: Partial<Agent>): Promise<Agent> {
    const response = await fetch(`${this.apiUrl}/api/agents/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to update agent');
    }

    return data.agent;
  }

  /**
   * Delete agent
   */
  async deleteAgent(id: string): Promise<void> {
    const response = await fetch(`${this.apiUrl}/api/agents/${id}`, {
      method: 'DELETE',
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to delete agent');
    }
  }

  /**
   * Get agents by owner
   */
  async getAgentsByOwner(owner: string): Promise<Agent[]> {
    const response = await fetch(`${this.apiUrl}/api/agents/owner/${owner}`);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get agents by owner');
    }

    return data.agents;
  }

  /**
   * Get user's agents
   */
  async getUserAgents(userAddress: string): Promise<Agent[]> {
    const response = await fetch(
      `${this.apiUrl}/api/users/${userAddress}/agents`
    );
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get user agents');
    }

    return data.agents;
  }

  // ============================================================================
  // REVIEW OPERATIONS
  // ============================================================================

  /**
   * Get reviews for agent
   */
  async getReviews(
    agentId: string
  ): Promise<{ reviews: Review[]; averageRating: number }> {
    const response = await fetch(
      `${this.apiUrl}/api/agents/${agentId}/reviews`
    );
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get reviews');
    }

    return {
      reviews: data.reviews,
      averageRating: data.averageRating,
    };
  }

  /**
   * Add review
   */
  async addReview(
    agentId: string,
    review: {
      reviewer: string;
      rating: number;
      comment: string;
    }
  ): Promise<Review> {
    const response = await fetch(
      `${this.apiUrl}/api/agents/${agentId}/reviews`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(review),
      }
    );

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to add review');
    }

    return data.review;
  }

  // ============================================================================
  // PURCHASE OPERATIONS
  // ============================================================================

  /**
   * Create purchase
   */
  async createPurchase(purchase: Purchase): Promise<Purchase> {
    const response = await fetch(`${this.apiUrl}/api/purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(purchase),
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to create purchase');
    }

    return data.purchase;
  }

  /**
   * Get purchases by buyer
   */
  async getPurchasesByBuyer(buyer: string): Promise<Purchase[]> {
    const response = await fetch(`${this.apiUrl}/api/purchases/buyer/${buyer}`);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get purchases');
    }

    return data.purchases;
  }

  // ============================================================================
  // STATISTICS
  // ============================================================================

  /**
   * Get marketplace statistics
   */
  async getStats(): Promise<{
    totalAgents: number;
    activeAgents: number;
    totalListings: number;
    totalPurchases: number;
    totalVolume: number;
  }> {
    const response = await fetch(`${this.apiUrl}/api/stats`);
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to get stats');
    }

    return data.stats;
  }

  // ============================================================================
  // MOLTBOOK INTEGRATION
  // ============================================================================

  /**
   * Update agent Moltbook status
   */
  async updateMoltbookStatus(
    agentId: string,
    moltbookData: {
      registered: boolean;
      apiKey?: string;
      claimUrl?: string;
      claimed?: boolean;
      agentId?: string;
    }
  ): Promise<Agent> {
    return this.updateAgent(agentId, {
      moltbook: moltbookData,
    } as any);
  }

  /**
   * Check Moltbook claim status for agent
   */
  async checkMoltbookClaim(agentId: string): Promise<boolean> {
    try {
      const agent = await this.getAgent(agentId);
      return agent.moltbook?.claimed || false;
    } catch (error) {
      console.error('Failed to check Moltbook claim:', error);
      return false;
    }
  }

  /**
   * Generate Moltbook marketplace URL for agent
   */
  generateMoltbookUrl(agent: Agent): string {
    const baseUrl = 'https://moltbook.com';
    const params = new URLSearchParams({
      name: agent.name,
      description: agent.description,
      price: agent.price.toString(),
      category: agent.metadata.category,
      creator: agent.owner,
      agentId: agent.id,
    });

    return `${baseUrl}/marketplace/agent?${params}`;
  }

  /**
   * Update agent with Moltbook URL
   */
  async setMoltbookUrl(agentId: string, moltbookUrl: string): Promise<Agent> {
    return this.updateAgent(agentId, { moltbookUrl } as any);
  }

  /**
   * Check if service is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.apiUrl}/health`);
      const data = await response.json();
      return data.status === 'ok';
    } catch (error) {
      return false;
    }
  }

  // ============================================================================
  // AGENT MEMORY OPERATIONS (NEW - Redis)
  // ============================================================================

  /**
   * Store agent memory
   */
  async storeAgentMemory(
    agentId: string,
    memory: {
      type: 'conversation' | 'task' | 'learning' | 'error' | 'feedback';
      content: any;
      metadata?: any;
    }
  ): Promise<{ success: boolean; memoryId?: string; error?: string }> {
    try {
      const response = await fetch(
        `${this.apiUrl}/api/agents/${agentId}/memory`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(memory),
        }
      );
      return await response.json();
    } catch (error) {
      console.error('Store memory error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get agent memories
   */
  async getAgentMemories(
    agentId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<{ success: boolean; memories?: any[]; error?: string }> {
    try {
      const response = await fetch(
        `${this.apiUrl}/api/agents/${agentId}/memory?limit=${limit}&offset=${offset}`
      );
      return await response.json();
    } catch (error) {
      console.error('Get memories error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get agent context (for AI)
   */
  async getAgentContext(
    agentId: string,
    limit: number = 10
  ): Promise<{ success: boolean; context?: any[]; error?: string }> {
    try {
      const response = await fetch(
        `${this.apiUrl}/api/agents/${agentId}/context?limit=${limit}`
      );
      return await response.json();
    } catch (error) {
      console.error('Get context error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Search agent memories
   */
  async searchAgentMemories(
    agentId: string,
    query: string,
    limit: number = 20
  ): Promise<{ success: boolean; memories?: any[]; error?: string }> {
    try {
      const response = await fetch(
        `${
          this.apiUrl
        }/api/agents/${agentId}/memory/search?query=${encodeURIComponent(
          query
        )}&limit=${limit}`
      );
      return await response.json();
    } catch (error) {
      console.error('Search memories error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Prune old agent memories
   */
  async pruneAgentMemories(
    agentId: string,
    keepLast: number = 1000
  ): Promise<{ success: boolean; removed?: number; error?: string }> {
    try {
      const response = await fetch(
        `${this.apiUrl}/api/agents/${agentId}/memory/prune`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keepLast }),
        }
      );
      return await response.json();
    } catch (error) {
      console.error('Prune memories error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Export singleton instance
export const databaseService = new DatabaseService();

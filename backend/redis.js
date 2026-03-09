/**
 * Redis Database Service
 * Replaces SQLite with Redis for better performance and scalability
 */

import Redis from 'ioredis';

class RedisService {
  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    this.client.on('connect', () => {
      console.log('✅ Redis connected');
    });

    this.client.on('error', (err) => {
      console.error('❌ Redis error:', err);
    });
  }

  // ==================== AGENTS ====================

  /**
   * Create a new agent
   */
  async createAgent(agent) {
    const agentId = agent.id || `agent_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const agentData = {
      ...agent,
      id: agentId,
      createdAt: agent.createdAt || Date.now(),
      updatedAt: Date.now(),
      status: agent.status || 'active',
      reputation: agent.reputation || 50,
      stats: JSON.stringify(agent.stats || {
        totalJobs: 0,
        successfulJobs: 0,
        totalEarnings: 0,
        averageRating: 0,
      }),
      capabilities: JSON.stringify(agent.capabilities || []),
      metadata: JSON.stringify(agent.metadata || {}),
      worldId: JSON.stringify(agent.worldId || null), // Store World ID
    };

    // Store agent data
    await this.client.hset(`agent:${agentId}`, agentData);

    // Add to owner's agents set
    await this.client.sadd(`owner:${agent.owner}:agents`, agentId);

    // Add to global agents set
    await this.client.sadd('agents:all', agentId);

    // Add to sorted set by reputation for ranking
    await this.client.zadd('agents:by_reputation', agent.reputation || 50, agentId);

    // Add to sorted set by creation date
    await this.client.zadd('agents:by_created', agentData.createdAt, agentId);

    console.log(`✅ Agent created: ${agentId}`);
    return agentId;
  }

  /**
   * Get agent by ID
   */
  async getAgent(agentId) {
    const data = await this.client.hgetall(`agent:${agentId}`);
    if (!data || Object.keys(data).length === 0) return null;

    return {
      ...data,
      stats: JSON.parse(data.stats || '{}'),
      capabilities: JSON.parse(data.capabilities || '[]'),
      metadata: JSON.parse(data.metadata || '{}'),
      worldId: JSON.parse(data.worldId || 'null'), // Parse World ID
      price: parseFloat(data.price || 0),
      reputation: parseInt(data.reputation || 50),
      createdAt: parseInt(data.createdAt),
      updatedAt: parseInt(data.updatedAt),
    };
  }

  /**
   * Get agents by owner
   */
  async getAgentsByOwner(ownerAddress) {
    const agentIds = await this.client.smembers(`owner:${ownerAddress}:agents`);
    const agents = await Promise.all(
      agentIds.map(id => this.getAgent(id))
    );
    return agents.filter(a => a !== null);
  }

  /**
   * Search agents with filters
   */
  async searchAgents(query = '', filters = {}, page = 1, pageSize = 12) {
    let agentIds;

    // Get agents based on sort order
    if (filters.sortBy === 'reputation') {
      agentIds = await this.client.zrevrange('agents:by_reputation', 0, -1);
    } else if (filters.sortBy === 'created') {
      agentIds = await this.client.zrevrange('agents:by_created', 0, -1);
    } else {
      agentIds = await this.client.smembers('agents:all');
    }

    // Load all agents
    let agents = await Promise.all(
      agentIds.map(id => this.getAgent(id))
    );
    agents = agents.filter(a => a !== null);

    // Filter by query
    if (query) {
      const lowerQuery = query.toLowerCase();
      agents = agents.filter(agent =>
        agent.name.toLowerCase().includes(lowerQuery) ||
        agent.description.toLowerCase().includes(lowerQuery)
      );
    }

    // Sort by price if requested
    if (filters.sortBy === 'price') {
      agents.sort((a, b) => a.price - b.price);
    }

    // Pagination
    const total = agents.length;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const items = agents.slice(start, end);

    return { items, total, page, pageSize };
  }

  /**
   * Update agent
   */
  async updateAgent(agentId, updates) {
    const agent = await this.getAgent(agentId);
    if (!agent) throw new Error('Agent not found');

    const updatedData = {
      ...updates,
      updatedAt: Date.now(),
    };

    // Handle JSON fields
    if (updates.stats) updatedData.stats = JSON.stringify(updates.stats);
    if (updates.capabilities) updatedData.capabilities = JSON.stringify(updates.capabilities);
    if (updates.metadata) updatedData.metadata = JSON.stringify(updates.metadata);

    await this.client.hset(`agent:${agentId}`, updatedData);

    // Update reputation ranking if changed
    if (updates.reputation !== undefined) {
      await this.client.zadd('agents:by_reputation', updates.reputation, agentId);
    }

    return true;
  }

  // ==================== AGENT MEMORY ====================

  /**
   * Store agent conversation/interaction
   */
  async storeAgentMemory(agentId, memory) {
    const memoryId = `memory_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const memoryData = {
      id: memoryId,
      agentId,
      timestamp: Date.now(),
      type: memory.type || 'conversation', // conversation, task, learning
      content: JSON.stringify(memory.content),
      metadata: JSON.stringify(memory.metadata || {}),
    };

    // Store memory
    await this.client.hset(`memory:${memoryId}`, memoryData);

    // Add to agent's memory list (sorted by timestamp)
    await this.client.zadd(`agent:${agentId}:memories`, memoryData.timestamp, memoryId);

    // Add to memory type index
    await this.client.sadd(`memories:type:${memory.type}`, memoryId);

    return memoryId;
  }

  /**
   * Get agent memories (recent first)
   */
  async getAgentMemories(agentId, limit = 50, offset = 0) {
    const memoryIds = await this.client.zrevrange(
      `agent:${agentId}:memories`,
      offset,
      offset + limit - 1
    );

    const memories = await Promise.all(
      memoryIds.map(async (id) => {
        const data = await this.client.hgetall(`memory:${id}`);
        if (!data || Object.keys(data).length === 0) return null;
        return {
          ...data,
          content: JSON.parse(data.content),
          metadata: JSON.parse(data.metadata || '{}'),
      worldId: JSON.parse(data.worldId || 'null'), // Parse World ID
          timestamp: parseInt(data.timestamp),
        };
      })
    );

    return memories.filter(m => m !== null);
  }

  /**
   * Get agent context (recent memories for context window)
   */
  async getAgentContext(agentId, limit = 10) {
    return this.getAgentMemories(agentId, limit);
  }

  /**
   * Search agent memories by content
   */
  async searchAgentMemories(agentId, query, limit = 20) {
    const memories = await this.getAgentMemories(agentId, 100);
    const lowerQuery = query.toLowerCase();

    return memories
      .filter(m => {
        const contentStr = JSON.stringify(m.content).toLowerCase();
        return contentStr.includes(lowerQuery);
      })
      .slice(0, limit);
  }

  /**
   * Clear old memories (keep last N)
   */
  async pruneAgentMemories(agentId, keepLast = 1000) {
    const count = await this.client.zcard(`agent:${agentId}:memories`);
    if (count <= keepLast) return 0;

    const toRemove = count - keepLast;
    const memoryIds = await this.client.zrange(`agent:${agentId}:memories`, 0, toRemove - 1);

    // Remove memories
    await Promise.all(
      memoryIds.map(id => this.client.del(`memory:${id}`))
    );

    // Remove from sorted set
    await this.client.zremrangebyrank(`agent:${agentId}:memories`, 0, toRemove - 1);

    return toRemove;
  }

  // ==================== PURCHASES/HIRES ====================

  /**
   * Create a purchase/hire record
   */
  async createPurchase(purchase) {
    const purchaseId = `purchase_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const purchaseData = {
      id: purchaseId,
      agentId: purchase.agentId,
      buyerAddress: purchase.buyerAddress,
      amount: purchase.amount,
      task: purchase.task,
      status: purchase.status || 'pending',
      timestamp: Date.now(),
      executionId: purchase.executionId || null,
    };

    await this.client.hset(`purchase:${purchaseId}`, purchaseData);
    await this.client.sadd(`buyer:${purchase.buyerAddress}:purchases`, purchaseId);
    await this.client.sadd(`agent:${purchase.agentId}:purchases`, purchaseId);
    await this.client.zadd('purchases:by_time', purchaseData.timestamp, purchaseId);

    return purchaseId;
  }

  /**
   * Get purchases by buyer
   */
  async getPurchasesByBuyer(buyerAddress) {
    const purchaseIds = await this.client.smembers(`buyer:${buyerAddress}:purchases`);
    const purchases = await Promise.all(
      purchaseIds.map(async (id) => {
        const data = await this.client.hgetall(`purchase:${id}`);
        if (!data || Object.keys(data).length === 0) return null;
        return {
          ...data,
          amount: parseFloat(data.amount),
          timestamp: parseInt(data.timestamp),
        };
      })
    );
    return purchases.filter(p => p !== null).sort((a, b) => b.timestamp - a.timestamp);
  }

  // ==================== WORLD ID ====================

  /**
   * Store World ID verification
   */
  async storeWorldIdVerification(verification) {
    const verificationId = `worldid_${Date.now()}`;
    await this.client.hset(`worldid:${verificationId}`, {
      nullifierHash: verification.nullifier_hash,
      merkleRoot: verification.merkle_root,
      proof: verification.proof,
      verificationLevel: verification.verification_level,
      timestamp: Date.now(),
    });

    // Index by nullifier hash for duplicate checking
    await this.client.set(`worldid:nullifier:${verification.nullifier_hash}`, verificationId);

    return verificationId;
  }

  /**
   * Check if nullifier hash already used
   */
  async isNullifierUsed(nullifierHash) {
    const exists = await this.client.exists(`worldid:nullifier:${nullifierHash}`);
    return exists === 1;
  }

  // ==================== UTILITY ====================

  /**
   * Get database stats
   */
  async getStats() {
    const [agentCount, memoryCount, purchaseCount] = await Promise.all([
      this.client.scard('agents:all'),
      this.client.dbsize(),
      this.client.zcard('purchases:by_time'),
    ]);

    return {
      agents: agentCount,
      totalKeys: memoryCount,
      purchases: purchaseCount,
    };
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      await this.client.ping();
      return { status: 'healthy', connected: true };
    } catch (error) {
      return { status: 'unhealthy', connected: false, error: error.message };
    }
  }

  /**
   * Close connection
   */
  async close() {
    await this.client.quit();
  }
}

// Export singleton instance
export const redisService = new RedisService();
export default redisService;



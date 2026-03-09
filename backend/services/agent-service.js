/**
 * Agent Service with Redis Persistence
 * Handles agent management and execution tracking
 */

import redisService from '../redis.js';

class AgentService {
  constructor() {
    this.redis = redisService;
    this.executions = new Map();
    this.feedback = new Map();
    console.log('✅ Agent Service initialized with Redis persistence');
  }

  async createAgent(agentData) {
    const agentId = await this.redis.createAgent(agentData);
    const agent = await this.redis.getAgent(agentId);
    console.log(`✅ Agent created in Redis: ${agentId} (${agent.name})`);
    return agent;
  }

  async getAgent(agentId) {
    const agent = await this.redis.getAgent(agentId);
    if (agent) {
      console.log(`📋 Retrieved agent from Redis: ${agentId}`);
    } else {
      console.log(`⚠️  Agent not found in Redis: ${agentId}`);
    }
    return agent;
  }

  async listAgents(filters = {}) {
    let agents;

    if (filters.owner) {
      agents = await this.redis.getAgentsByOwner(filters.owner);
    } else {
      const result = await this.redis.searchAgents('', {
        sortBy: filters.sortBy || 'reputation',
      }, 1, 1000);
      agents = result.items;
    }

    if (filters.verified !== undefined) {
      agents = agents.filter(a => {
        const isVerified = a.worldId && a.worldId !== null;
        return isVerified === filters.verified;
      });
    }

    console.log(`📋 Listed ${agents.length} agents from Redis`);
    return agents;
  }

  async searchAgents(query, filters = {}) {
    const result = await this.redis.searchAgents(query || '', {
      sortBy: filters.sortBy || 'reputation',
    }, 1, 1000);

    console.log(`🔍 Search "${query}" found ${result.items.length} agents in Redis`);
    return result.items;
  }

  async updateAgent(agentId, updates) {
    await this.redis.updateAgent(agentId, updates);
    const agent = await this.redis.getAgent(agentId);
    console.log(`✅ Agent updated in Redis: ${agentId}`);
    return agent;
  }

  async deleteAgent(agentId, walletAddress) {
    const agent = await this.redis.getAgent(agentId);

    if (!agent) {
      throw new Error('Agent not found');
    }

    if (agent.owner !== walletAddress) {
      throw new Error('Unauthorized: Only the owner can delete this agent');
    }

    await this.redis.updateAgent(agentId, { status: 'deleted' });
    console.log(`✅ Agent deleted in Redis: ${agentId}`);
    return true;
  }

  async recordExecution(executionData) {
    const execution = {
      ...executionData,
      timestamp: Date.now(),
    };

    this.executions.set(executionData.executionId, execution);

    const agent = await this.redis.getAgent(executionData.agentId);
    if (agent) {
      const stats = agent.stats || { totalJobs: 0, successfulJobs: 0 };
      stats.totalJobs = (stats.totalJobs || 0) + 1;
      if (executionData.success) {
        stats.successfulJobs = (stats.successfulJobs || 0) + 1;
      }
      await this.redis.updateAgent(executionData.agentId, { stats });
    }

    console.log(`✅ Execution recorded: ${executionData.executionId}`);
    return execution;
  }

  async getExecution(executionId) {
    const execution = this.executions.get(executionId);
    if (execution) {
      console.log(`📋 Retrieved execution: ${executionId}`);
    } else {
      console.log(`⚠️  Execution not found: ${executionId}`);
    }
    return execution || null;
  }

  async submitFeedback(agentId, feedbackData) {
    const agent = await this.redis.getAgent(agentId);

    if (!agent) {
      throw new Error('Agent not found');
    }

    const feedbackId = `feedback-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const feedback = {
      id: feedbackId,
      agentId,
      executionId: feedbackData.executionId,
      rating: feedbackData.rating,
      comment: feedbackData.comment,
      userAddress: feedbackData.userAddress,
      timestamp: Date.now(),
    };

    if (!this.feedback.has(agentId)) {
      this.feedback.set(agentId, []);
    }
    this.feedback.get(agentId).push(feedback);

    const agentFeedback = this.feedback.get(agentId);
    const avgRating = agentFeedback.reduce((sum, f) => sum + f.rating, 0) / agentFeedback.length;
    const newReputation = Math.round(avgRating * 20);

    await this.redis.updateAgent(agentId, { reputation: newReputation });

    console.log(`✅ Feedback submitted: ${feedbackId} (Rating: ${feedbackData.rating}/5)`);
    return {
      success: true,
      feedback,
      newReputation,
    };
  }

  async getAgentFeedback(agentId) {
    const feedback = this.feedback.get(agentId) || [];
    console.log(`📋 Retrieved ${feedback.length} feedback entries for agent: ${agentId}`);
    return feedback;
  }
}

export const agentService = new AgentService();

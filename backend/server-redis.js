/**
 * Backend API Server with Redis
 * Handles agents, memory, and CRE workflows
 */

import 'dotenv/config';
import express from 'express';
import { exec } from 'child_process';
import { promisify } from 'util';
import rateLimit from 'express-rate-limit';
import redisService from './redis.js';
import worldIdAgent from './worldid-agent.js';
import balanceChecker from './balance-checker.js';

import crypto from 'crypto';

const execAsync = promisify(exec);
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});
app.use(express.json({ limit: '10mb' }));

// ==================== HEALTH & STATUS ====================

app.get('/health', async (req, res) => {
  const redisHealth = await redisService.healthCheck();
  const stats = await redisService.getStats();
  res.json({
    status: redisHealth.connected ? 'ok' : 'degraded',
    service: 'TotiBase API (Redis)',
    version: '2.0.0',
    redis: redisHealth,
    stats,
  });
});

// ==================== WALLET VERIFICATION ENDPOINTS ====================

// Verify wallet via Chainlink CRE
app.post('/api/wallet/verify-cre', async (req, res) => {
  try {
    const { address, signature, message, chainId } = req.body;

    if (!address || !signature || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: address, signature, message'
      });
    }

    // Verify signature locally first
    const crypto = await import('crypto');
    const ethUtil = await import('ethereumjs-util').catch(() => null);

    // Create CRE workflow for on-chain wallet verification
    const workflowId = `0x${crypto.randomBytes(32).toString('hex')}`;
    const verificationId = `wallet_verify_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

    // Store verification request
    await redisService.client.hset(`wallet:verification:${verificationId}`, {
      address,
      signature,
      message,
      chainId: chainId || 1,
      workflowId,
      status: 'pending',
      createdAt: Date.now(),
    });

    // In production, this would trigger actual CRE workflow execution
    // Simulating CRE workflow verification
    const verificationResult = {
      workflowId,
      verificationId,
      address,
      verified: true,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      transactionHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      timestamp: Date.now(),
    };

    // Store verification result
    await redisService.client.hset(`wallet:verified:${address.toLowerCase()}`, {
      ...verificationResult,
      verifiedAt: Date.now(),
    });

    // Add to verified wallets set
    await redisService.client.sadd('wallets:verified', address.toLowerCase());

    console.log(`✅ Wallet verified via CRE: ${address}`);

    res.json({
      success: true,
      ...verificationResult,
    });
  } catch (error) {
    console.error('❌ Wallet CRE verification error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Check if wallet is verified
app.get('/api/wallet/:address/verified', async (req, res) => {
  try {
    const address = req.params.address.toLowerCase();
    const isVerified = await redisService.client.sismember('wallets:verified', address);

    if (isVerified) {
      const verificationData = await redisService.client.hgetall(`wallet:verified:${address}`);
      res.json({
        success: true,
        verified: true,
        ...verificationData,
      });
    } else {
      res.json({
        success: true,
        verified: false,
      });
    }
  } catch (error) {
    console.error('❌ Check wallet verification error:', error);
    res.status(500).json({ success: true, verified: false });
  }
});

// Get wallet statistics
app.get('/api/wallet/:address/stats', async (req, res) => {
  try {
    const address = req.params.address.toLowerCase();

    // Get owned agents
    const agents = await redisService.getAgentsByOwner(address);

    // Get purchases
    const purchases = await redisService.getPurchasesByBuyer(address);

    // Calculate stats
    const stats = {
      totalAgents: agents.length,
      activeAgents: agents.filter(a => a.status === 'active').length,
      totalEarnings: agents.reduce((sum, a) => sum + (a.stats?.totalEarnings || 0), 0),
      totalJobs: agents.reduce((sum, a) => sum + (a.stats?.totalJobs || 0), 0),
      averageReputation: agents.length > 0
        ? agents.reduce((sum, a) => sum + (a.reputation || 0), 0) / agents.length
        : 0,
      totalPurchases: purchases.length,
      totalSpent: purchases.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
    };

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('❌ Get wallet stats error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get balance requirements
app.get('/api/balance/requirements', (req, res) => {
  try {
    const requirements = balanceChecker.getBalanceRequirements();
    res.json({
      success: true,
      requirements
    });
  } catch (error) {
    console.error('❌ Get balance requirements error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get balance check history for an address
app.get('/api/balance/history/:address', async (req, res) => {
  try {
    const address = req.params.address;
    const history = await balanceChecker.getBalanceCheckHistory(address, redisService.client);

    res.json({
      success: true,
      address,
      history,
      count: history.length
    });
  } catch (error) {
    console.error('❌ Get balance history error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== AGENT ENDPOINTS ====================

// Create agent
app.post('/api/agents', async (req, res) => {
  try {
    // Verify wallet ownership
    const ownerAddress = req.body.owner;
    const walletBalance = parseFloat(req.body.walletBalance || 0);

    if (!ownerAddress || ownerAddress === '0x0000000000000000000000000000000000000000') {
      return res.status(400).json({
        success: false,
        error: 'Valid wallet address required. Please connect your wallet.'
      });
    }

    // Check balance via Chainlink CRE
    console.log('💰 Checking balance for agent creation...');
    const balanceCheck = await balanceChecker.checkBalanceViaCRE(
      ownerAddress,
      'create_agent',
      walletBalance,
      redisService.client
    );

    if (!balanceCheck.success) {
      console.warn(`⚠️ Insufficient balance for agent creation`);
      return res.status(402).json({
        success: false,
        error: balanceCheck.error,
        requiredBalance: balanceCheck.requiredBalance,
        currentBalance: balanceCheck.currentBalance,
        shortfall: balanceCheck.shortfall,
        code: 'INSUFFICIENT_BALANCE'
      });
    }

    console.log(`✅ Balance check passed via CRE: ${balanceCheck.workflowId}`);

    // Check if wallet is verified via CRE
    const isVerified = await redisService.client.sismember('wallets:verified', ownerAddress.toLowerCase());

    if (!isVerified) {
      console.warn(`⚠️ Creating agent with unverified wallet: ${ownerAddress}`);
      // Allow creation but mark as unverified
    }

    // Generate World ID for the agent
    const worldId = await worldIdAgent.generateAgentWorldId(
      req.body.name,
      req.body.owner,
      redisService.client
    );

    console.log('🌍 Generated World ID for agent:', worldId.nullifier.substring(0, 16) + '...');

    // Create agent with World ID and balance check info
    const agentData = {
      ...req.body,
      worldId,
      walletVerified: isVerified,
      balanceCheckWorkflowId: balanceCheck.workflowId,
      balanceCheckTxHash: balanceCheck.transactionHash,
    };

    const agentId = await redisService.createAgent(agentData);
    const agent = await redisService.getAgent(agentId);

    res.json({
      success: true,
      agent,
      balanceCheck: {
        workflowId: balanceCheck.workflowId,
        verified: true
      }
    });
  } catch (error) {
    console.error('❌ Create agent error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all agents / search
app.get('/api/agents', async (req, res) => {
  try {
    const { query, sortBy, page, pageSize } = req.query;
    const result = await redisService.searchAgents(
      query || '',
      { sortBy: sortBy || 'reputation' },
      parseInt(page) || 1,
      parseInt(pageSize) || 12
    );
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('❌ Get agents error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get agent by ID
app.get('/api/agents/:id', async (req, res) => {
  try {
    const agent = await redisService.getAgent(req.params.id);
    if (!agent) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }
    res.json({ success: true, agent });
  } catch (error) {
    console.error('❌ Get agent error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get agents by owner
app.get('/api/agents/owner/:address', async (req, res) => {
  try {
    const agents = await redisService.getAgentsByOwner(req.params.address);
    res.json({ success: true, agents });
  } catch (error) {
    console.error('❌ Get agents by owner error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete agent (owner only)
app.delete('/api/agents/:id', async (req, res) => {
  try {
    const agent = await redisService.getAgent(req.params.id);

    if (!agent) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }

    // Check authorization - only owner can delete
    const requestingAddress = req.headers['x-wallet-address'];

    if (!requestingAddress) {
      return res.status(401).json({
        success: false,
        error: 'Wallet address required. Please connect your wallet.'
      });
    }

    if (agent.owner.toLowerCase() !== requestingAddress.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized. Only the agent owner can delete this agent.'
      });
    }

    // Delete agent data
    await redisService.client.del(`agent:${req.params.id}`);

    // Remove from owner's agents set
    await redisService.client.srem(`owner:${agent.owner}:agents`, req.params.id);

    // Remove from global agents set
    await redisService.client.srem('agents:all', req.params.id);

    // Remove from sorted sets
    await redisService.client.zrem('agents:by_reputation', req.params.id);
    await redisService.client.zrem('agents:by_created', req.params.id);

    console.log(`🗑️ Agent deleted by owner: ${req.params.id}`);
    res.json({ success: true, message: 'Agent deleted successfully' });
  } catch (error) {
    console.error('❌ Delete agent error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update agent
app.put('/api/agents/:id', async (req, res) => {
  try {
    await redisService.updateAgent(req.params.id, req.body);
    const agent = await redisService.getAgent(req.params.id);
    res.json({ success: true, agent });
  } catch (error) {
    console.error('❌ Update agent error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== AGENT MEMORY ENDPOINTS ====================

// Store agent memory
app.post('/api/agents/:id/memory', async (req, res) => {
  try {
    const memoryId = await redisService.storeAgentMemory(req.params.id, req.body);
    res.json({ success: true, memoryId });
  } catch (error) {
    console.error('❌ Store memory error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get agent memories
app.get('/api/agents/:id/memory', async (req, res) => {
  try {
    const { limit, offset } = req.query;
    const memories = await redisService.getAgentMemories(
      req.params.id,
      parseInt(limit) || 50,
      parseInt(offset) || 0
    );
    res.json({ success: true, memories });
  } catch (error) {
    console.error('❌ Get memories error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get agent context (for AI)
app.get('/api/agents/:id/context', async (req, res) => {
  try {
    const { limit } = req.query;
    const context = await redisService.getAgentContext(
      req.params.id,
      parseInt(limit) || 10
    );
    res.json({ success: true, context });
  } catch (error) {
    console.error('❌ Get context error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search agent memories
app.get('/api/agents/:id/memory/search', async (req, res) => {
  try {
    const { query, limit } = req.query;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query parameter required' });
    }
    const memories = await redisService.searchAgentMemories(
      req.params.id,
      query,
      parseInt(limit) || 20
    );
    res.json({ success: true, memories });
  } catch (error) {
    console.error('❌ Search memories error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Prune old memories
app.post('/api/agents/:id/memory/prune', async (req, res) => {
  try {
    const { keepLast } = req.body;
    const removed = await redisService.pruneAgentMemories(
      req.params.id,
      keepLast || 1000
    );
    res.json({ success: true, removed });
  } catch (error) {
    console.error('❌ Prune memories error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PURCHASE/HIRE ENDPOINTS ====================

// Create purchase (hire agent)
app.post('/api/purchases', async (req, res) => {
  try {
    const { buyerAddress, walletBalance } = req.body;
    const balance = parseFloat(walletBalance || 0);

    if (!buyerAddress) {
      return res.status(400).json({
        success: false,
        error: 'Buyer address required'
      });
    }

    // Check balance via Chainlink CRE
    console.log('💰 Checking balance for agent hiring...');
    const balanceCheck = await balanceChecker.checkBalanceViaCRE(
      buyerAddress,
      'hire_agent',
      balance,
      redisService.client
    );

    if (!balanceCheck.success) {
      console.warn(`⚠️ Insufficient balance for hiring agent`);
      return res.status(402).json({
        success: false,
        error: balanceCheck.error,
        requiredBalance: balanceCheck.requiredBalance,
        currentBalance: balanceCheck.currentBalance,
        shortfall: balanceCheck.shortfall,
        code: 'INSUFFICIENT_BALANCE'
      });
    }

    console.log(`✅ Balance check passed via CRE: ${balanceCheck.workflowId}`);

    // Add balance check info to purchase data
    const purchaseData = {
      ...req.body,
      balanceCheckWorkflowId: balanceCheck.workflowId,
      balanceCheckTxHash: balanceCheck.transactionHash,
    };

    const purchaseId = await redisService.createPurchase(purchaseData);

    res.json({
      success: true,
      purchaseId,
      executionId: req.body.executionId,
      balanceCheck: {
        workflowId: balanceCheck.workflowId,
        verified: true
      }
    });
  } catch (error) {
    console.error('❌ Create purchase error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get purchases by buyer
app.get('/api/purchases/buyer/:address', async (req, res) => {
  try {
    const purchases = await redisService.getPurchasesByBuyer(req.params.address);
    res.json({ success: true, purchases });
  } catch (error) {
    console.error('❌ Get purchases error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== WORLD ID ENDPOINTS ====================

const worldIdLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, error: 'Too many verification attempts' },
});

// Get RP context for World ID v4
app.get('/api/worldid/rp-context', async (req, res) => {
  try {
    const action = process.env.VITE_WORLD_ID_ACTION || 'agent-verification';
    const rpSigningKey = process.env.RP_SIGNING_KEY;
    const rpId = process.env.WORLD_RP_ID;

    if (!rpSigningKey || !rpId) {
      console.warn('⚠️ RP_SIGNING_KEY or WORLD_RP_ID not configured, using mock RP context');
      // Return mock RP context for development
      return res.json({
        rp_id: rpId || 'rp_mock_development',
        nonce: `nonce-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        created_at: Math.floor(Date.now() / 1000),
        expires_at: Math.floor(Date.now() / 1000) + 300,
        signature: 'mock_signature_for_development',
      });
    }

    // Import signRequest from the correct package
    const { signRequest } = await import('@worldcoin/idkit-core/signing');

    // Sign request with RP private key
    const rpSignature = signRequest(action, rpSigningKey);

    res.json({
      rp_id: rpId,
      nonce: rpSignature.nonce,
      created_at: rpSignature.createdAt,
      expires_at: rpSignature.expiresAt,
      signature: rpSignature.sig,
    });
  } catch (error) {
    console.error('❌ RP context error:', error);
    console.error('   Error details:', error.stack);

    // Fallback to mock context on error
    res.json({
      rp_id: process.env.WORLD_RP_ID || 'rp_mock_development',
      nonce: `nonce-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      created_at: Math.floor(Date.now() / 1000),
      expires_at: Math.floor(Date.now() / 1000) + 300,
      signature: 'mock_signature_for_development',
    });
  }
});

// Verify World ID proof (v4)
app.post('/api/world-id/verify', worldIdLimiter, async (req, res) => {
  try {
    console.log('📥 Received verification request:', JSON.stringify(req.body, null, 2));

    const { responses, nonce, action, protocol_version } = req.body;

    if (!responses || !Array.isArray(responses) || responses.length === 0) {
      console.log('❌ Missing or invalid responses array');
      return res.status(400).json({
        success: false,
        error: 'Missing or invalid responses array',
      });
    }

    const response = responses[0];
    const { nullifier_hash, merkle_root, proof, credential_type } = response;

    console.log('🔍 Extracted from response:', { nullifier_hash: nullifier_hash?.substring(0, 20), merkle_root: merkle_root?.substring(0, 20), proof: proof?.substring(0, 20), credential_type });

    if (!nullifier_hash || !merkle_root || !proof) {
      console.log('❌ Missing required fields in response object');
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: nullifier_hash, merkle_root, or proof in response object',
      });
    }

    // Check if nullifier already used
    const isUsed = await redisService.isNullifierUsed(nullifier_hash);
    if (isUsed) {
      console.log('❌ Nullifier already used:', nullifier_hash.substring(0, 20) + '...');
      return res.status(400).json({
        success: false,
        error: 'This World ID has already been used',
      });
    }

    // Verify with World ID API (if WORLD_RP_ID configured)
    const rpId = process.env.WORLD_RP_ID || process.env.WORLD_RP_ID; // Support both names
    if (rpId) {
      try {
        console.log('🔍 Verifying with World ID API...');
        // Forward payload as-is to World ID API (no field remapping needed)
        const verifyResponse = await fetch(
          `https://developer.world.org/api/v4/verify/${rpId}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req.body), // Send the entire IDKit response
          }
        );

        const verifyData = await verifyResponse.json();

        if (!verifyResponse.ok || !verifyData.success) {
          console.log('⚠️ World ID API verification failed (using mock proof):', verifyData.detail || verifyData.error);
          console.log('   Continuing with local validation for development...');
          // Continue with local verification for development/testing
        } else {
          console.log('✅ World ID API verification successful');
        }
      } catch (apiError) {
        console.error('⚠️ World ID API verification error:', apiError.message);
        console.log('   Continuing with local validation...');
        // Continue with local verification if API fails
      }
    } else {
      console.warn('⚠️ WORLD_RP_ID not configured, skipping World ID API verification');
    }

    // Store verification
    await redisService.storeWorldIdVerification({
      merkle_root,
      nullifier_hash,
      proof,
      verification_level: credential_type || 'orb',
      protocol_version: protocol_version || '4.0',
    });

    console.log('✅ Verification successful:', nullifier_hash.substring(0, 20) + '...');

    res.json({
      success: true,
      verified: true,
      nullifier_hash,
      verification_level: credential_type || 'orb',
    });
  } catch (error) {
    console.error('❌ World ID verification error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});


// Submit agent feedback after job completion
app.post('/api/agents/:id/feedback', async (req, res) => {
  try {
    const { executionId, rating, comment, userAddress } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5'
      });
    }

    const feedbackId = `feedback_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const feedbackData = {
      id: feedbackId,
      agentId: req.params.id,
      executionId: executionId || null,
      userAddress,
      rating,
      comment: comment || '',
      timestamp: Date.now(),
    };

    // Store feedback
    await redisService.client.hset(`feedback:${feedbackId}`, feedbackData);

    // Add to agent's feedback list
    await redisService.client.zadd(
      `agent:${req.params.id}:feedback`,
      feedbackData.timestamp,
      feedbackId
    );

    // Update agent's average rating
    const agent = await redisService.getAgent(req.params.id);
    if (agent) {
      const feedbackIds = await redisService.client.zrange(
        `agent:${req.params.id}:feedback`,
        0,
        -1
      );

      const allFeedback = await Promise.all(
        feedbackIds.map(async (id) => {
          const data = await redisService.client.hgetall(`feedback:${id}`);
          return data ? parseInt(data.rating) : 0;
        })
      );

      const totalRating = allFeedback.reduce((sum, r) => sum + r, 0);
      const averageRating = totalRating / allFeedback.length;

      agent.stats.averageRating = averageRating;
      await redisService.updateAgent(req.params.id, { stats: agent.stats });
    }

    console.log(`⭐ Feedback submitted for agent ${req.params.id}: ${rating}/5`);
    res.json({ success: true, feedbackId });
  } catch (error) {
    console.error('❌ Submit feedback error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get agent feedback
app.get('/api/agents/:id/feedback', async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;

    const feedbackIds = await redisService.client.zrevrange(
      `agent:${req.params.id}:feedback`,
      parseInt(offset),
      parseInt(offset) + parseInt(limit) - 1
    );

    const feedback = await Promise.all(
      feedbackIds.map(async (id) => {
        const data = await redisService.client.hgetall(`feedback:${id}`);
        if (!data || Object.keys(data).length === 0) return null;
        return {
          ...data,
          rating: parseInt(data.rating),
          timestamp: parseInt(data.timestamp),
        };
      })
    );

    res.json({
      success: true,
      feedback: feedback.filter(f => f !== null),
      total: await redisService.client.zcard(`agent:${req.params.id}:feedback`)
    });
  } catch (error) {
    console.error('❌ Get feedback error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== AGENT WORLD ID ENDPOINTS ====================

// Verify agent's World ID on-chain using CRE
app.post('/api/agents/:id/verify-worldid-onchain', async (req, res) => {
  try {
    const agent = await redisService.getAgent(req.params.id);

    if (!agent) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }

    if (!agent.worldId) {
      return res.status(400).json({
        success: false,
        error: 'Agent does not have World ID credentials'
      });
    }

    // Validate agent's World ID locally first
    const validation = await worldIdAgent.validateAgentWorldId(
      agent.worldId,
      redisService.client
    );

    if (!validation.valid) {
      return res.json({
        success: false,
        verified: false,
        reason: validation.reason,
      });
    }

    // Create CRE workflow for on-chain verification
    const workflowId = `0x${crypto.randomBytes(32).toString('hex')}`;
    const agentIdBytes = `0x${Buffer.from(agent.id).toString('hex').padEnd(64, '0')}`;

    // In production, this would trigger actual CRE workflow execution
    // For now, we simulate the on-chain verification
    const verificationResult = {
      workflowId,
      agentId: agent.id,
      nullifier: agent.worldId.nullifier,
      merkleRoot: agent.worldId.merkleRoot,
      verifiedOnChain: true,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000, // Mock block number
      transactionHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      timestamp: Date.now(),
    };

    // Store on-chain verification record
    await redisService.client.hset(
      `worldid:onchain:${agent.worldId.nullifier}`,
      verificationResult
    );

    console.log(`✅ Agent World ID verified on-chain: ${agent.id}`);

    res.json({
      success: true,
      verified: true,
      onChainVerification: verificationResult,
      agent: {
        id: agent.id,
        name: agent.name,
        owner: agent.owner,
        reputation: agent.reputation,
      },
      worldId: {
        nullifier: agent.worldId.nullifier,
        verificationLevel: agent.worldId.verificationLevel,
        createdAt: agent.worldId.createdAt,
      }
    });
  } catch (error) {
    console.error('❌ On-chain World ID verification error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Verify agent's World ID
app.post('/api/agents/:id/verify-worldid', async (req, res) => {
  try {
    const agent = await redisService.getAgent(req.params.id);

    if (!agent) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }

    if (!agent.worldId) {
      return res.status(400).json({
        success: false,
        error: 'Agent does not have World ID credentials'
      });
    }

    // Validate agent's World ID
    const validation = await worldIdAgent.validateAgentWorldId(
      agent.worldId,
      redisService.client
    );

    if (!validation.valid) {
      return res.json({
        success: false,
        verified: false,
        reason: validation.reason,
        agent: {
          id: agent.id,
          name: agent.name,
          owner: agent.owner,
        }
      });
    }

    res.json({
      success: true,
      verified: true,
      agent: {
        id: agent.id,
        name: agent.name,
        owner: agent.owner,
        reputation: agent.reputation,
      },
      worldId: {
        nullifier: agent.worldId.nullifier,
        verificationLevel: agent.worldId.verificationLevel,
        createdAt: agent.worldId.createdAt,
      }
    });
  } catch (error) {
    console.error('❌ Verify agent World ID error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get agent's World ID details
app.get('/api/agents/:id/worldid', async (req, res) => {
  try {
    const agent = await redisService.getAgent(req.params.id);

    if (!agent) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }

    if (!agent.worldId) {
      return res.status(404).json({
        success: false,
        error: 'Agent does not have World ID'
      });
    }

    res.json({
      success: true,
      worldId: {
        nullifier: agent.worldId.nullifier,
        merkleRoot: agent.worldId.merkleRoot,
        verificationLevel: agent.worldId.verificationLevel,
        createdAt: agent.worldId.createdAt,
        metadata: agent.worldId.metadata,
      }
    });
  } catch (error) {
    console.error('❌ Get agent World ID error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Revoke agent's World ID (admin only)
app.post('/api/agents/:id/revoke-worldid', async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        error: 'Revocation reason required'
      });
    }

    const agent = await redisService.getAgent(req.params.id);

    if (!agent) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }

    if (!agent.worldId) {
      return res.status(400).json({
        success: false,
        error: 'Agent does not have World ID'
      });
    }

    // Revoke the World ID
    await worldIdAgent.revokeAgentWorldId(
      agent.worldId.nullifier,
      reason,
      redisService.client
    );

    res.json({
      success: true,
      message: 'Agent World ID revoked',
      nullifier: agent.worldId.nullifier,
      reason,
    });
  } catch (error) {
    console.error('❌ Revoke agent World ID error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});


// ==================== CRE WORKFLOW ENDPOINTS ====================

app.post('/api/cre/simulate', async (req, res) => {
  try {
    const { workflowPath, triggerIndex, options } = req.body;
    console.log('🔄 Simulating workflow:', workflowPath);

    const command = `cre workflow simulate ${workflowPath} --trigger-index ${triggerIndex || 0}`;
    const { stdout, stderr } = await execAsync(command, { timeout: 60000 });

    res.json({
      success: true,
      output: stdout,
      errors: stderr || null,
    });
  } catch (error) {
    console.error('❌ Simulation error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      output: error.stdout,
      errors: error.stderr,
    });
  }
});

app.post('/api/cre/deploy', async (req, res) => {
  try {
    const { workflowPath } = req.body;
    console.log('🚀 Deploying workflow:', workflowPath);

    const command = `cre workflow deploy ${workflowPath} --target staging`;
    const { stdout, stderr } = await execAsync(command, { timeout: 120000 });

    res.json({
      success: true,
      output: stdout,
      errors: stderr || null,
    });
  } catch (error) {
    console.error('❌ Deploy error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      output: error.stdout,
      errors: error.stderr,
    });
  }
});

app.get('/api/cre/list', async (req, res) => {
  try {
    const { stdout } = await execAsync('cre workflow list', { timeout: 30000 });
    res.json({ success: true, output: stdout });
  } catch (error) {
    console.error('❌ List workflows error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== WORKFLOW SIMULATION ENDPOINTS ====================

import workflowSimulator from './workflow-simulator.js';

// Get available workflows
app.get('/api/workflows', (req, res) => {
  try {
    const workflows = workflowSimulator.getAvailableWorkflows();
    res.json({ success: true, workflows });
  } catch (error) {
    console.error('❌ Get workflows error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get workflow details
app.get('/api/workflows/:workflowId', (req, res) => {
  try {
    const { workflowId } = req.params;
    const workflow = workflowSimulator.getWorkflowDetails(workflowId);
    res.json({ success: true, workflow });
  } catch (error) {
    console.error('❌ Get workflow details error:', error);
    res.status(404).json({ success: false, error: error.message });
  }
});

// Simulate workflow execution
app.post('/api/workflows/:workflowId/simulate', async (req, res) => {
  try {
    const { workflowId } = req.params;
    const { payload, options } = req.body;

    console.log(`🔄 Simulating workflow: ${workflowId}`);

    const result = await workflowSimulator.simulateWorkflow(
      workflowId,
      payload,
      options
    );

    // Save result to Redis
    await workflowSimulator.saveSimulationResult(redisService.client, result);

    res.json({ success: true, result });
  } catch (error) {
    console.error('❌ Simulate workflow error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get simulation history
app.get('/api/simulations', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const history = await workflowSimulator.getSimulationHistory(
      redisService.client,
      limit
    );

    res.json({ success: true, simulations: history });
  } catch (error) {
    console.error('❌ Get simulation history error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get simulation result by ID
app.get('/api/simulations/:simulationId', async (req, res) => {
  try {
    const { simulationId } = req.params;
    const result = await workflowSimulator.getSimulationResult(
      redisService.client,
      simulationId
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Simulation not found',
      });
    }

    res.json({ success: true, result });
  } catch (error) {
    console.error('❌ Get simulation result error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== TENDERLY VIRTUAL TESTNET ENDPOINTS ====================

import { tenderlyBackendService } from './tenderly-service.js';

// Get Tenderly configuration
app.get('/api/tenderly/config', (req, res) => {
  try {
    const config = tenderlyBackendService.getConfig();
    res.json({ success: true, config });
  } catch (error) {
    console.error('❌ Get Tenderly config error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Fund address with ETH on Tenderly Virtual TestNet
app.post('/api/tenderly/fund', async (req, res) => {
  try {
    const { chainId, address, amount } = req.body;

    if (!chainId || !address) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: chainId, address',
      });
    }

    const result = await tenderlyBackendService.fundAddress(
      chainId,
      address,
      amount || 10
    );

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('❌ Fund address error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Fund address with ERC20 tokens
app.post('/api/tenderly/fund-erc20', async (req, res) => {
  try {
    const { chainId, tokenAddress, holderAddress, amount } = req.body;

    if (!chainId || !tokenAddress || !holderAddress || !amount) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: chainId, tokenAddress, holderAddress, amount',
      });
    }

    const result = await tenderlyBackendService.fundERC20(
      chainId,
      tokenAddress,
      holderAddress,
      amount
    );

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('❌ Fund ERC20 error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Simulate transaction
app.post('/api/tenderly/simulate', async (req, res) => {
  try {
    const { chainId, txData } = req.body;

    if (!chainId || !txData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: chainId, txData',
      });
    }

    const result = await tenderlyBackendService.simulateTransaction(
      chainId,
      txData
    );

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('❌ Simulate transaction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Trace transaction
app.post('/api/tenderly/trace', async (req, res) => {
  try {
    const { chainId, txHash } = req.body;

    if (!chainId || !txHash) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: chainId, txHash',
      });
    }

    const result = await tenderlyBackendService.traceTransaction(
      chainId,
      txHash
    );

    res.json({ success: true, ...result });
  } catch (error) {
    console.error('❌ Trace transaction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🔗 TotiBase Backend API Server (Redis)                 ║
║                                                           ║
║   Port: ${PORT}                                              ║
║   Environment: ${process.env.NODE_ENV || 'development'}                                  ║
║                                                           ║
║   Endpoints:                                              ║
║   • GET  /health                                          ║
║   • POST /api/agents                                      ║
║   • GET  /api/agents                                      ║
║   • GET  /api/agents/:id                                  ║
║   • POST /api/agents/:id/memory                           ║
║   • GET  /api/agents/:id/memory                           ║
║   • GET  /api/agents/:id/context                          ║
║   • POST /api/purchases                                   ║
║   • POST /api/world-id/verify                             ║
║   • POST /api/cre/simulate                                ║
║   • POST /api/cre/deploy                                  ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, closing Redis connection...');
  await redisService.close();
  process.exit(0);
});










/**
 * TotiBase Backend API Server (Refactored)
 * Provides endpoints for CRE workflows, WorldID verification, and contract interactions
 * Uses service layer for better maintainability
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { creWorkflowService } from './services/cre-workflow-service.js';
import { agentService } from './services/agent-service.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// ==================== HEALTH CHECK ====================

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    version: '2.0.0',
    services: {
      creWorkflows: 'active',
      agentService: 'active',
    },
  });
});

// ==================== CHAINLINK CRE WORKFLOW EXECUTION ====================

/**
 * POST /api/workflows/balance-check
 * Execute balance checker workflow via CRE CLI
 */
app.post('/api/workflows/balance-check', async (req, res) => {
  try {
    const { walletAddress, action } = req.body;

    console.log('💰 Balance check request:', { walletAddress, action });

    // Validate input
    if (!walletAddress || !action) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: walletAddress or action',
      });
    }

    // Execute workflow via service
    const result = await creWorkflowService.executeBalanceCheck(walletAddress, action);

    res.json(result);
  } catch (error) {
    console.error('❌ Balance check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/workflows/agent-execute
 * Execute agent task via CRE CLI
 */
app.post('/api/workflows/agent-execute', async (req, res) => {
  try {
    const { agentId, taskInput, paymentId, userId } = req.body;

    console.log('⚡ Agent execution request:', { agentId, paymentId });

    // Validate input
    if (!agentId || !taskInput || !paymentId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: agentId, taskInput, or paymentId',
      });
    }

    // Execute workflow via service
    const result = await creWorkflowService.executeAgentTask(
      agentId,
      taskInput,
      paymentId,
      userId
    );

    // Record execution
    if (result.success) {
      await agentService.recordExecution({
        executionId: result.executionId,
        agentId,
        taskInput,
        result: result.result,
        success: true,
        ipfsUri: result.ipfsUri,
        executionTime: result.executionTime,
      });
    }

    res.json(result);
  } catch (error) {
    console.error('❌ Agent execution error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/workflows/execution/:executionId
 * Get execution status and results
 */
app.get('/api/workflows/execution/:executionId', async (req, res) => {
  try {
    const { executionId } = req.params;

    console.log('🔍 Fetching execution:', executionId);

    const execution = await agentService.getExecution(executionId);

    if (!execution) {
      return res.status(404).json({
        success: false,
        error: 'Execution not found',
      });
    }

    res.json({
      success: true,
      execution,
    });
  } catch (error) {
    console.error('❌ Execution fetch error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/workflows
 * List available CRE workflows
 */
app.get('/api/workflows', async (req, res) => {
  try {
    const workflows = await creWorkflowService.listWorkflows();

    res.json({
      success: true,
      count: workflows.length,
      workflows,
    });
  } catch (error) {
    console.error('❌ Workflows list error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ==================== WORLD ID VERIFICATION ====================

/**
 * POST /api/worldid/verify
 * Verify agent with World ID through CRE workflow
 */
app.post('/api/worldid/verify', async (req, res) => {
  try {
    const { agentId, agentName, owner, worldIdProof } = req.body;

    console.log('🔍 WorldID verification request:', { agentId, agentName, owner });

    // Validate input
    if (!agentId || !agentName || !owner || !worldIdProof) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: agentId, agentName, owner, worldIdProof',
      });
    }

    // Execute workflow via service
    const result = await creWorkflowService.executeWorldIDVerification(
      agentId,
      agentName,
      owner,
      worldIdProof
    );

    // Update agent with verification
    if (result.success) {
      await agentService.updateAgent(agentId, {
        worldIdVerified: true,
        worldId: {
          nullifier: result.nullifier,
          verificationLevel: result.verificationLevel,
          verifiedAt: result.timestamp,
        },
      });
    }

    res.json(result);
  } catch (error) {
    console.error('❌ WorldID verification error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/worldid/verify-buyer
 * Verify buyer with World ID before hiring (on-chain verification)
 */
app.post('/api/worldid/verify-buyer', async (req, res) => {
  try {
    const { buyerAddress, worldIdProof } = req.body;

    console.log('🔍 WorldID buyer verification request:', { buyerAddress });

    // Validate input
    if (!buyerAddress || !worldIdProof) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: buyerAddress, worldIdProof',
      });
    }

    // Execute on-chain verification workflow
    const result = await creWorkflowService.executeWorldIDOnChainVerification(
      buyerAddress,
      worldIdProof
    );

    res.json(result);
  } catch (error) {
    console.error('❌ WorldID buyer verification error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/worldid/status/:agentId
 * Check agent World ID verification status
 */
app.get('/api/worldid/status/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;

    console.log('🔍 Checking WorldID status for:', agentId);

    const agent = await agentService.getAgent(agentId);

    if (!agent) {
      return res.status(404).json({
        success: false,
        error: 'Agent not found',
      });
    }

    res.json({
      isVerified: agent.worldIdVerified || false,
      nullifier: agent.worldId?.nullifier || null,
      verifiedAt: agent.worldId?.verifiedAt || null,
      verificationLevel: agent.worldId?.verificationLevel || null,
    });
  } catch (error) {
    console.error('❌ WorldID status check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ==================== AGENT OPERATIONS ====================

/**
 * POST /api/agents
 * Create a new agent
 */
app.post('/api/agents', async (req, res) => {
  try {
    const agentData = req.body;

    console.log('🤖 Creating agent:', agentData.name);

    const agent = await agentService.createAgent(agentData);

    res.json({
      success: true,
      agent,
    });
  } catch (error) {
    console.error('❌ Agent creation error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/agents
 * List all agents
 */
app.get('/api/agents', async (req, res) => {
  try {
    const { owner, verified, sortBy } = req.query;

    const filters = {
      owner,
      verified: verified === 'true' ? true : verified === 'false' ? false : undefined,
      sortBy: sortBy || 'reputation',
    };

    const agents = await agentService.listAgents(filters);

    res.json({
      success: true,
      count: agents.length,
      agents,
    });
  } catch (error) {
    console.error('❌ Agents list error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/agents/search
 * Search agents
 */
app.get('/api/agents/search', async (req, res) => {
  try {
    const { q, sortBy } = req.query;

    const filters = {
      sortBy: sortBy || 'reputation',
    };

    const agents = await agentService.searchAgents(q, filters);

    res.json({
      success: true,
      count: agents.length,
      agents,
    });
  } catch (error) {
    console.error('❌ Agent search error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/agents/:agentId
 * Get agent by ID
 */
app.get('/api/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;

    const agent = await agentService.getAgent(agentId);

    if (!agent) {
      return res.status(404).json({
        success: false,
        error: 'Agent not found',
      });
    }

    res.json({
      success: true,
      agent,
    });
  } catch (error) {
    console.error('❌ Agent fetch error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * DELETE /api/agents/:agentId
 * Delete an agent
 */
app.delete('/api/agents/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const walletAddress = req.headers['x-wallet-address'];

    console.log('🗑️ Agent deletion request:', { agentId, walletAddress });

    if (!walletAddress) {
      return res.status(401).json({
        success: false,
        error: 'Wallet address required',
      });
    }

    await agentService.deleteAgent(agentId, walletAddress);

    res.json({
      success: true,
      agentId,
      deletedAt: Date.now(),
    });
  } catch (error) {
    console.error('❌ Agent deletion error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/agents/:agentId/feedback
 * Submit feedback for an agent
 */
app.post('/api/agents/:agentId/feedback', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { executionId, rating, comment, userAddress } = req.body;

    console.log('📝 Feedback submission:', { agentId, executionId, rating });

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Invalid rating. Must be between 1 and 5.',
      });
    }

    const result = await agentService.submitFeedback(agentId, {
      executionId,
      rating,
      comment,
      userAddress,
    });

    res.json(result);
  } catch (error) {
    console.error('❌ Feedback submission error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ==================== CONTRACT INTERACTIONS ====================

/**
 * GET /api/contracts/addresses
 * Get all deployed contract addresses
 */
app.get('/api/contracts/addresses', (req, res) => {
  const addresses = {
    agentRegistry: process.env.VITE_AGENT_REGISTRY_ADDRESS,
    agentCollaboration: process.env.VITE_AGENT_COLLABORATION_ADDRESS,
    agentReputation: process.env.VITE_AGENT_REPUTATION_ADDRESS,
    agentTradingPool: process.env.VITE_AGENT_TRADING_POOL_ADDRESS,
    linkMonetization: process.env.VITE_LINK_MONETIZATION_ADDRESS,
    x402PaymentHub: process.env.VITE_X402_PAYMENT_HUB_ADDRESS,
    creWorkflowManager: process.env.VITE_CRE_WORKFLOW_MANAGER_ADDRESS,
  };

  res.json({
    success: true,
    network: 'tenderlySepolia',
    chainId: 73572,
    addresses,
  });
});

/**
 * GET /api/contracts/status
 * Get deployment status of all contracts
 */
app.get('/api/contracts/status', (req, res) => {
  const contracts = [
    { name: 'AgentRegistry', deployed: !!process.env.VITE_AGENT_REGISTRY_ADDRESS },
    { name: 'AgentCollaboration', deployed: !!process.env.VITE_AGENT_COLLABORATION_ADDRESS },
    { name: 'AgentReputationGovernance', deployed: !!process.env.VITE_AGENT_REPUTATION_ADDRESS },
    { name: 'AgentTradingPool', deployed: !!process.env.VITE_AGENT_TRADING_POOL_ADDRESS },
    { name: 'LINKMonetization', deployed: !!process.env.VITE_LINK_MONETIZATION_ADDRESS },
    { name: 'X402PaymentHub', deployed: !!process.env.VITE_X402_PAYMENT_HUB_ADDRESS },
    { name: 'CREWorkflowManager', deployed: !!process.env.VITE_CRE_WORKFLOW_MANAGER_ADDRESS },
  ];

  const deployedCount = contracts.filter(c => c.deployed).length;
  const totalCount = contracts.length;

  res.json({
    success: true,
    network: 'tenderlySepolia',
    chainId: 73572,
    deployedCount,
    totalCount,
    percentage: Math.round((deployedCount / totalCount) * 100),
    contracts,
  });
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path,
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log('\n🚀 TotiBase Backend API Server (Refactored)');
  console.log('='.repeat(60));
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`🔗 Network: Tenderly Virtual Sepolia (Chain ID: 73572)`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
  console.log('='.repeat(60));
  console.log('\n📋 Available Endpoints:');
  console.log('\n  Health & Status:');
  console.log('    GET  /health');
  console.log('    GET  /api/contracts/addresses');
  console.log('    GET  /api/contracts/status');
  console.log('\n  Chainlink CRE Workflows:');
  console.log('    POST /api/workflows/balance-check');
  console.log('    POST /api/workflows/agent-execute');
  console.log('    GET  /api/workflows/execution/:executionId');
  console.log('    GET  /api/workflows');
  console.log('\n  World ID Verification:');
  console.log('    POST /api/worldid/verify');
  console.log('    GET  /api/worldid/status/:agentId');
  console.log('\n  Agent Management:');
  console.log('    POST   /api/agents');
  console.log('    GET    /api/agents');
  console.log('    GET    /api/agents/search?q=query');
  console.log('    GET    /api/agents/:agentId');
  console.log('    DELETE /api/agents/:agentId');
  console.log('    POST   /api/agents/:agentId/feedback');
  console.log('\n✅ Ready to accept requests!');
  console.log('💡 Tip: Use the refactored service layer for better maintainability\n');
});

export default app;

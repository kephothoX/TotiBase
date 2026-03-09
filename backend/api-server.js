/**
 * TotiBase Backend API Server
 * Provides endpoints for CRE workflows, WorldID verification, and contract interactions
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
  });
});

// ==================== CHAINLINK CRE WORKFLOW EXECUTION ====================

/**
 * POST /api/workflows/balance-check
 * Execute balance checker workflow
 */
app.post('/api/workflows/balance-check', async (req, res) => {
  try {
    const { walletAddress, action } = req.body;

    console.log('💰 Balance check workflow request:', { walletAddress, action });

    // Validate input
    if (!walletAddress || !action) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: walletAddress or action',
      });
    }

    // In production, this would trigger the actual CRE workflow
    // For now, we'll simulate the workflow execution
    const startTime = Date.now();

    // Simulate workflow execution delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Mock balance check result
    const mockCurrentBalance = '15000000000000000'; // 0.015 ETH in wei
    const mockRequiredBalance = action === 'create_agent'
      ? '10000000000000000'  // 0.01 ETH
      : '5000000000000000';  // 0.005 ETH

    const currentBalanceBigInt = BigInt(mockCurrentBalance);
    const requiredBalanceBigInt = BigInt(mockRequiredBalance);
    const sufficient = currentBalanceBigInt >= requiredBalanceBigInt;
    const shortfall = sufficient ? BigInt(0) : requiredBalanceBigInt - currentBalanceBigInt;

    const executionTime = Date.now() - startTime;

    const result = {
      success: true,
      verified: sufficient,
      walletAddress,
      action,
      currentBalance: mockCurrentBalance,
      currentBalanceETH: (Number(mockCurrentBalance) / 1e18).toFixed(6),
      requiredBalance: mockRequiredBalance,
      requiredBalanceETH: (Number(mockRequiredBalance) / 1e18).toFixed(6),
      shortfall: shortfall.toString(),
      shortfallETH: (Number(shortfall) / 1e18).toFixed(6),
      executionTime,
      workflowId: `balance-check-${Date.now()}`,
      chainSelector: 'ethereum-sepolia',
    };

    console.log('✅ Balance check completed:', result);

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
 * Execute agent task via CRE workflow
 */
app.post('/api/workflows/agent-execute', async (req, res) => {
  try {
    const { agentId, taskInput, paymentId, userId } = req.body;

    console.log('⚡ Agent execution workflow request:', { agentId, taskInput, paymentId });

    // Validate input
    if (!agentId || !taskInput || !paymentId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: agentId, taskInput, or paymentId',
      });
    }

    // In production, this would trigger the actual CRE workflow
    // For now, we'll simulate the workflow execution
    const startTime = Date.now();

    // Simulate workflow execution delay (AI processing)
    await new Promise(resolve => setTimeout(resolve, 2500));

    // Mock AI response
    const mockAIResponse = `I've processed your request: "${taskInput}"\n\n` +
      `As an AI agent, I've analyzed your input and here's my response:\n\n` +
      `✅ Task completed successfully!\n` +
      `📊 Analysis: Your request has been processed using Chainlink CRE workflows.\n` +
      `🔗 This execution was verified by Byzantine Fault Tolerant consensus.\n` +
      `📦 Results are being stored on IPFS for permanent decentralized storage.\n\n` +
      `Execution Details:\n` +
      `- Agent ID: ${agentId}\n` +
      `- Payment ID: ${paymentId}\n` +
      `- Workflow: agent-executor\n` +
      `- Consensus: BFT (Byzantine Fault Tolerant)\n` +
      `- Storage: IPFS via Pinata\n\n` +
      `Thank you for using TotiBase!`;

    const executionTime = Date.now() - startTime;
    const executionId = `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const mockIPFSHash = `Qm${Math.random().toString(36).substr(2, 44)}`;

    const result = {
      success: true,
      result: mockAIResponse,
      executionId,
      ipfsUri: `ipfs://${mockIPFSHash}`,
      executionTime,
      agentId,
      paymentId,
      workflowId: `agent-executor-${Date.now()}`,
      chainSelector: 'ethereum-sepolia',
      consensus: 'BFT',
      storage: 'IPFS',
    };

    console.log('✅ Agent execution completed:', {
      executionId: result.executionId,
      executionTime: result.executionTime,
      ipfsUri: result.ipfsUri,
    });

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

    console.log('🔍 Fetching execution status:', executionId);

    // In production, this would query the actual execution status
    // For now, we'll return mock data
    const mockExecution = {
      executionId,
      status: 'completed',
      result: 'Task completed successfully',
      ipfsUri: `ipfs://Qm${Math.random().toString(36).substr(2, 44)}`,
      executionTime: Math.floor(Math.random() * 3000) + 1000,
      timestamp: Date.now() - Math.random() * 60000,
      workflowId: `agent-executor-${Date.now()}`,
    };

    res.json({
      success: true,
      execution: mockExecution,
    });
  } catch (error) {
    console.error('❌ Execution status error:', error);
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

    // In production, this would trigger the CRE workflow
    // For now, we'll simulate the verification
    const mockVerification = {
      success: true,
      agentId,
      nullifier: `0x${Math.random().toString(16).substr(2, 64)}`,
      txHash: `0x${Math.random().toString(16).substr(2, 64)}`,
      verificationLevel: worldIdProof.verificationLevel || 'device',
      timestamp: Date.now(),
    };

    console.log('✅ WorldID verification completed:', mockVerification);

    res.json(mockVerification);
  } catch (error) {
    console.error('❌ WorldID verification error:', error);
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

    // In production, this would query the on-chain contract
    // For now, we'll return mock data
    const mockStatus = {
      isVerified: Math.random() > 0.3, // 70% verified
      nullifier: `0x${Math.random().toString(16).substr(2, 64)}`,
      verifiedAt: Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000, // Random date in last 30 days
      verificationLevel: Math.random() > 0.5 ? 'orb' : 'device',
    };

    console.log('✅ WorldID status:', mockStatus);

    res.json(mockStatus);
  } catch (error) {
    console.error('❌ WorldID status check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ==================== CRE WORKFLOW SIMULATION ====================

/**
 * POST /api/cre/simulate
 * Simulate CRE workflow execution
 */
app.post('/api/cre/simulate', async (req, res) => {
  try {
    const { workflowPath, triggerIndex, httpPayload, target = 'staging' } = req.body;

    console.log('⚡ CRE simulation request:', { workflowPath, triggerIndex, target });

    // Validate input
    if (!workflowPath) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: workflowPath',
      });
    }

    // In production, this would execute the actual CRE CLI command
    // For now, we'll simulate the execution
    const startTime = Date.now();

    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const executionTime = Date.now() - startTime;

    const mockResult = {
      success: true,
      result: {
        status: 'success',
        workflowPath,
        triggerIndex,
        httpPayload,
        target,
        executedAt: Date.now(),
        mode: 'simulated',
      },
      logs: [
        `[${new Date().toISOString()}] Starting workflow simulation...`,
        `[${new Date().toISOString()}] Workflow: ${workflowPath}`,
        `[${new Date().toISOString()}] Trigger index: ${triggerIndex}`,
        `[${new Date().toISOString()}] Target: ${target}`,
        `[${new Date().toISOString()}] Executing workflow...`,
        `[${new Date().toISOString()}] ✅ Workflow completed successfully`,
      ],
      executionTime,
    };

    console.log('✅ CRE simulation completed:', mockResult);

    res.json(mockResult);
  } catch (error) {
    console.error('❌ CRE simulation error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/cre/deploy
 * Deploy CRE workflow to platform
 */
app.post('/api/cre/deploy', async (req, res) => {
  try {
    const { workflowPath, target = 'staging' } = req.body;

    console.log('🚀 CRE deployment request:', { workflowPath, target });

    // Validate input
    if (!workflowPath) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: workflowPath',
      });
    }

    // In production, this would execute the actual CRE CLI deployment
    // For now, we'll simulate the deployment
    await new Promise(resolve => setTimeout(resolve, 2000));

    const mockWorkflowId = `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const mockResult = {
      success: true,
      workflowId: mockWorkflowId,
      target,
      deployedAt: Date.now(),
    };

    console.log('✅ CRE deployment completed:', mockResult);

    res.json(mockResult);
  } catch (error) {
    console.error('❌ CRE deployment error:', error);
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
    worldIdVerifier: process.env.VITE_WORLD_ID_VERIFIER_ADDRESS,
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
    { name: 'WorldIDAgentVerifier', deployed: !!process.env.VITE_WORLD_ID_VERIFIER_ADDRESS },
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

// ==================== AGENT OPERATIONS ====================

/**
 * POST /api/agents/:agentId/feedback
 * Submit feedback for an agent
 */
app.post('/api/agents/:agentId/feedback', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { executionId, rating, comment, userAddress } = req.body;

    console.log('📝 Feedback submission:', { agentId, executionId, rating });

    // Validate input
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Invalid rating. Must be between 1 and 5.',
      });
    }

    // In production, this would update the database and on-chain reputation
    const mockResult = {
      success: true,
      agentId,
      executionId,
      rating,
      comment,
      timestamp: Date.now(),
    };

    console.log('✅ Feedback submitted:', mockResult);

    res.json(mockResult);
  } catch (error) {
    console.error('❌ Feedback submission error:', error);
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

    // Validate wallet address
    if (!walletAddress) {
      return res.status(401).json({
        success: false,
        error: 'Wallet address required',
      });
    }

    // In production, this would verify ownership and delete from database
    const mockResult = {
      success: true,
      agentId,
      deletedAt: Date.now(),
    };

    console.log('✅ Agent deleted:', mockResult);

    res.json(mockResult);
  } catch (error) {
    console.error('❌ Agent deletion error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// ==================== WORKFLOW OPERATIONS ====================

/**
 * GET /api/workflows
 * Get all available CRE workflows
 */
app.get('/api/workflows', (req, res) => {
  const workflows = [
    {
      id: 'agent-executor',
      name: 'Agent Executor',
      description: 'Execute AI agent tasks with BFT consensus',
      category: 'execution',
      triggers: ['http'],
      status: 'active',
    },
    {
      id: 'worldid-verifier',
      name: 'WorldID Verifier',
      description: 'Verify agent World ID on-chain',
      category: 'identity',
      triggers: ['http', 'cron'],
      status: 'active',
    },
    {
      id: 'payment-processor',
      name: 'Payment Processor',
      description: 'Process payments and release escrow',
      category: 'payment',
      triggers: ['evm'],
      status: 'active',
    },
    {
      id: 'reputation-updater',
      name: 'Reputation Updater',
      description: 'Update agent reputation scores',
      category: 'governance',
      triggers: ['cron'],
      status: 'active',
    },
    {
      id: 'balance-checker',
      name: 'Balance Checker',
      description: 'Check wallet balances',
      category: 'data',
      triggers: ['http', 'cron'],
      status: 'active',
    },
  ];

  res.json({
    success: true,
    count: workflows.length,
    workflows,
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
  console.log('\n🚀 TotiBase Backend API Server');
  console.log('='.repeat(50));
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`🔗 Network: Tenderly Virtual Sepolia (Chain ID: 73572)`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
  console.log('='.repeat(50));
  console.log('\n📋 Available Endpoints:');
  console.log('  GET  /health');
  console.log('  POST /api/workflows/balance-check');
  console.log('  POST /api/workflows/agent-execute');
  console.log('  GET  /api/workflows/execution/:executionId');
  console.log('  POST /api/worldid/verify');
  console.log('  GET  /api/worldid/status/:agentId');
  console.log('  POST /api/cre/simulate');
  console.log('  POST /api/cre/deploy');
  console.log('  GET  /api/contracts/addresses');
  console.log('  GET  /api/contracts/status');
  console.log('  POST /api/agents/:agentId/feedback');
  console.log('  DELETE /api/agents/:agentId');
  console.log('  GET  /api/workflows');
  console.log('\n✅ Ready to accept requests!\n');
});

export default app;

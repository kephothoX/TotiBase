/**
 * Contract Routes
 * Handles contract information endpoints
 */

import express from 'express';

const router = express.Router();

/**
 * GET /addresses
 * Get all deployed contract addresses
 */
router.get('/addresses', (req, res) => {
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
 * GET /status
 * Get deployment status of all contracts
 */
router.get('/status', (req, res) => {
  const contracts = [
    {
      name: 'AgentRegistry',
      deployed: !!process.env.VITE_AGENT_REGISTRY_ADDRESS,
    },
    {
      name: 'AgentCollaboration',
      deployed: !!process.env.VITE_AGENT_COLLABORATION_ADDRESS,
    },
    {
      name: 'AgentReputationGovernance',
      deployed: !!process.env.VITE_AGENT_REPUTATION_ADDRESS,
    },
    {
      name: 'AgentTradingPool',
      deployed: !!process.env.VITE_AGENT_TRADING_POOL_ADDRESS,
    },
    {
      name: 'LINKMonetization',
      deployed: !!process.env.VITE_LINK_MONETIZATION_ADDRESS,
    },
    {
      name: 'X402PaymentHub',
      deployed: !!process.env.VITE_X402_PAYMENT_HUB_ADDRESS,
    },
    {
      name: 'CREWorkflowManager',
      deployed: !!process.env.VITE_CRE_WORKFLOW_MANAGER_ADDRESS,
    },
  ];

  const deployedCount = contracts.filter((c) => c.deployed).length;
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

export default router;

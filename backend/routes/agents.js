/**
 * Agent Routes
 * Handles agent management endpoints
 */

import express from 'express';
import { agentService } from '../services/agent-service.js';

const router = express.Router();

/**
 * POST /
 * Create a new agent
 */
router.post('/', async (req, res) => {
  try {
    const agentData = req.body;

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
 * GET /
 * List all agents
 */
router.get('/', async (req, res) => {
  try {
    const { owner, verified, sortBy } = req.query;

    const filters = {
      owner,
      verified:
        verified === 'true' ? true : verified === 'false' ? false : undefined,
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
 * GET /search
 * Search agents
 */
router.get('/search', async (req, res) => {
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
 * GET /owner/:address
 * Get agents by owner address
 */
router.get('/owner/:address', async (req, res) => {
  try {
    const { address } = req.params;

    const agents = await agentService.listAgents({ owner: address });

    res.json({
      success: true,
      count: agents.length,
      agents,
    });
  } catch (error) {
    console.error('❌ Owner agents fetch error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /:agentId
 * Get agent by ID
 */
router.get('/:agentId', async (req, res) => {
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
 * DELETE /:agentId
 * Delete an agent
 */
router.delete('/:agentId', async (req, res) => {
  try {
    const { agentId } = req.params;
    const walletAddress = req.headers['x-wallet-address'];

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
 * POST /:agentId/feedback
 * Submit feedback for an agent
 */
router.post('/:agentId/feedback', async (req, res) => {
  try {
    const { agentId } = req.params;
    const { executionId, rating, comment, userAddress } = req.body;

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

export default router;

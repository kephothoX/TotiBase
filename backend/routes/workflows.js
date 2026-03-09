/**
 * Workflow Routes
 * Handles Chainlink CRE workflow execution endpoints
 */

import express from 'express';
import { creWorkflowService } from '../services/cre-workflow-service.js';
import { agentService } from '../services/agent-service.js';

const router = express.Router();

/**
 * POST /balance-check
 * Execute balance checker workflow via CRE CLI
 */
router.post('/balance-check', async (req, res) => {
  try {
    const { walletAddress, action } = req.body;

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
 * POST /agent-execute
 * Execute agent task via CRE CLI
 */
router.post('/agent-execute', async (req, res) => {
  try {
    const { agentId, taskInput, paymentId, userId } = req.body;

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
 * GET /execution/:executionId
 * Get execution status and results
 */
router.get('/execution/:executionId', async (req, res) => {
  try {
    const { executionId } = req.params;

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
 * GET /
 * List available CRE workflows
 */
router.get('/', async (req, res) => {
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

export default router;

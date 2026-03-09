/**
 * WorldID Routes
 * Handles World ID verification endpoints
 */

import express from 'express';
import { creWorkflowService } from '../services/cre-workflow-service.js';
import { agentService } from '../services/agent-service.js';

const router = express.Router();

/**
 * POST /verify
 * Verify agent with World ID
 */
router.post('/verify', async (req, res) => {
  try {
    const { agentId, agentName, owner, worldIdProof } = req.body;

    // Validate input
    if (!agentId || !agentName || !owner || !worldIdProof) {
      return res.status(400).json({
        success: false,
        error:
          'Missing required fields: agentId, agentName, owner, worldIdProof',
      });
    }

    // Execute workflow
    const result = await creWorkflowService.executeWorldIDVerification(
      agentId,
      agentName,
      owner,
      worldIdProof
    );

    // Update agent with verification if successful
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
 * POST /verify-buyer
 * Verify buyer with World ID before hiring (on-chain verification)
 */
router.post('/verify-buyer', async (req, res) => {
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
 * GET /buyer-status/:buyerAddress
 * Check buyer World ID verification status
 */
router.get('/buyer-status/:buyerAddress', async (req, res) => {
  try {
    const { buyerAddress } = req.params;

    console.log('🔍 Checking buyer verification status:', buyerAddress);

    // Call service method with error handling
    let status;
    try {
      status = await creWorkflowService.checkBuyerVerification(buyerAddress);
    } catch (serviceError) {
      console.error('❌ Service error:', serviceError);
      // Return not verified if service fails
      status = {
        isVerified: false,
        error: serviceError.message,
      };
    }

    res.json(status);
  } catch (error) {
    console.error('❌ Buyer status check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
});

/**
 * GET /status/:agentId
 * Check agent World ID verification status
 */
router.get('/status/:agentId', async (req, res) => {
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

export default router;

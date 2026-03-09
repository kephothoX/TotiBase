/**
 * Wallet Routes
 * Handles wallet-related endpoints
 */

import express from 'express';

const router = express.Router();

/**
 * GET /:address/verified
 * Check if wallet address is verified with World ID
 */
router.get('/:address/verified', async (req, res) => {
  try {
    const { address } = req.params;

    // For now, return false as we don't have a wallet verification system yet
    // This would typically check if the wallet has completed World ID verification
    res.json({
      success: true,
      address,
      verified: false,
      verificationDate: null,
    });
  } catch (error) {
    console.error('❌ Wallet verification check error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /:address/stats
 * Get wallet statistics
 */
router.get('/:address/stats', async (req, res) => {
  try {
    const { address } = req.params;

    // Return basic stats (can be expanded later)
    res.json({
      success: true,
      address,
      stats: {
        agentsCreated: 0,
        agentsHired: 0,
        totalSpent: '0',
        totalEarned: '0',
      },
    });
  } catch (error) {
    console.error('❌ Wallet stats error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;

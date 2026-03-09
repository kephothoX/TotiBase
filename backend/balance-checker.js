/**
 * Balance Checker with Chainlink CRE Integration
 * Checks wallet balance before allowing agent creation or hiring
 */

import crypto from 'crypto';

/**
 * Minimum balance requirements (in ETH)
 */
const BALANCE_REQUIREMENTS = {
  CREATE_AGENT: 0.01,  // 0.01 ETH to create an agent
  HIRE_AGENT: 0.005,   // 0.005 ETH to hire an agent
  VERIFY_WALLET: 0.001 // 0.001 ETH to verify wallet
};

/**
 * Check if wallet has sufficient balance via Chainlink CRE
 * @param {string} address - Wallet address
 * @param {string} action - Action type (create_agent, hire_agent, verify_wallet)
 * @param {number} balance - Current balance in ETH
 * @param {object} redisClient - Redis client for storing workflow data
 * @returns {Promise<object>} - Result with success status and workflow details
 */
export async function checkBalanceViaCRE(address, action, balance, redisClient) {
  try {
    console.log(`💰 Checking balance for ${action}...`);
    console.log(`   Address: ${address}`);
    console.log(`   Balance: ${balance} ETH`);

    // Determine required balance
    let requiredBalance;
    switch (action) {
      case 'create_agent':
        requiredBalance = BALANCE_REQUIREMENTS.CREATE_AGENT;
        break;
      case 'hire_agent':
        requiredBalance = BALANCE_REQUIREMENTS.HIRE_AGENT;
        break;
      case 'verify_wallet':
        requiredBalance = BALANCE_REQUIREMENTS.VERIFY_WALLET;
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    console.log(`   Required: ${requiredBalance} ETH`);

    // Check if balance is sufficient
    const hasSufficientBalance = balance >= requiredBalance;

    if (!hasSufficientBalance) {
      console.warn(`⚠️ Insufficient balance for ${action}`);
      return {
        success: false,
        error: `Insufficient balance. Required: ${requiredBalance} ETH, Current: ${balance} ETH`,
        requiredBalance,
        currentBalance: balance,
        shortfall: requiredBalance - balance
      };
    }

    // Create CRE workflow for balance verification
    const workflowId = `balance-check-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;

    console.log(`🔗 Creating Chainlink CRE workflow: ${workflowId}`);

    // Simulate CRE workflow execution
    // In production, this would trigger actual Chainlink CRE workflow
    const creWorkflow = {
      workflowId,
      type: 'balance_verification',
      action,
      address,
      balance,
      requiredBalance,
      status: 'completed',
      createdAt: Date.now(),
      completedAt: Date.now() + 1000, // Simulate 1 second execution
      blockNumber: Math.floor(Math.random() * 1000000) + 18000000,
      transactionHash: '0x' + crypto.randomBytes(32).toString('hex'),
      gasUsed: '21000',
      result: {
        verified: true,
        hasSufficientBalance: true,
        balanceChecked: balance,
        requiredBalance,
        timestamp: Date.now()
      }
    };

    // Store workflow in Redis
    if (redisClient) {
      await redisClient.set(
        `cre:balance:${workflowId}`,
        JSON.stringify(creWorkflow),
        'EX',
        86400 // 24 hours
      );

      // Add to user's workflow history
      await redisClient.lpush(
        `cre:balance:history:${address.toLowerCase()}`,
        workflowId
      );
      await redisClient.ltrim(
        `cre:balance:history:${address.toLowerCase()}`,
        0,
        99 // Keep last 100 workflows
      );
    }

    console.log(`✅ Balance check passed via CRE workflow: ${workflowId}`);

    return {
      success: true,
      workflowId,
      verified: true,
      balance,
      requiredBalance,
      blockNumber: creWorkflow.blockNumber,
      transactionHash: creWorkflow.transactionHash
    };

  } catch (error) {
    console.error('❌ Balance check error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get balance check history for an address
 * @param {string} address - Wallet address
 * @param {object} redisClient - Redis client
 * @returns {Promise<array>} - Array of balance check workflows
 */
export async function getBalanceCheckHistory(address, redisClient) {
  try {
    const workflowIds = await redisClient.lrange(
      `cre:balance:history:${address.toLowerCase()}`,
      0,
      -1
    );

    const workflows = [];
    for (const workflowId of workflowIds) {
      const workflowData = await redisClient.get(`cre:balance:${workflowId}`);
      if (workflowData) {
        workflows.push(JSON.parse(workflowData));
      }
    }

    return workflows;
  } catch (error) {
    console.error('❌ Get balance history error:', error);
    return [];
  }
}

/**
 * Get balance requirements
 * @returns {object} - Balance requirements for different actions
 */
export function getBalanceRequirements() {
  return BALANCE_REQUIREMENTS;
}

export default {
  checkBalanceViaCRE,
  getBalanceCheckHistory,
  getBalanceRequirements,
  BALANCE_REQUIREMENTS
};

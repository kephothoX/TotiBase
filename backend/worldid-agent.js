/**
 * World ID for Agents
 * Generates and manages World ID credentials for AI agents
 */

import crypto from 'crypto';

/**
 * Generate a unique World ID for an agent
 * This creates a deterministic identity based on agent metadata
 *
 * @param {Object} agentData - Agent metadata
 * @returns {Object} World ID credentials
 */
export function generateAgentWorldId(agentData) {
  const { id, owner, name, createdAt } = agentData;

  // Create deterministic nullifier from agent data
  const nullifierInput = `${id}:${owner}:${name}:${createdAt}`;
  const nullifier = '0x' + crypto
    .createHash('sha256')
    .update(nullifierInput)
    .digest('hex');

  // Generate merkle root (represents agent's verification tree)
  const merkleInput = `merkle:${id}:${Date.now()}`;
  const merkleRoot = '0x' + crypto
    .createHash('sha256')
    .update(merkleInput)
    .digest('hex');

  // Generate proof (cryptographic proof of agent identity)
  // In production, this would be a real zero-knowledge proof
  const proofParts = [];
  for (let i = 0; i < 8; i++) {
    const proofInput = `proof:${id}:${i}:${Date.now()}`;
    const proofPart = crypto
      .createHash('sha256')
      .update(proofInput)
      .digest('hex');
    proofParts.push(proofPart);
  }
  const proof = '0x' + proofParts.join('');

  return {
    nullifier,
    merkleRoot,
    proof,
    verificationLevel: 'agent', // Custom level for AI agents
    protocol_version: '4.0',
    createdAt: Date.now(),
    metadata: {
      agentId: id,
      agentName: name,
      owner,
      generatedBy: 'totibase-backend',
    }
  };
}

/**
 * Verify an agent's World ID
 * Checks if the World ID matches the agent's stored credentials
 *
 * @param {Object} agent - Agent data with worldId
 * @param {Object} providedWorldId - World ID to verify
 * @returns {boolean} True if valid
 */
export function verifyAgentWorldId(agent, providedWorldId) {
  if (!agent.worldId || !providedWorldId) {
    return false;
  }

  // Verify nullifier matches
  if (agent.worldId.nullifier !== providedWorldId.nullifier) {
    return false;
  }

  // Verify merkle root matches
  if (agent.worldId.merkleRoot !== providedWorldId.merkleRoot) {
    return false;
  }

  // Verify proof matches
  if (agent.worldId.proof !== providedWorldId.proof) {
    return false;
  }

  return true;
}

/**
 * Check if an agent's World ID is valid and not revoked
 *
 * @param {Object} worldId - World ID to check
 * @param {Object} redisClient - Redis client for checking revocation
 * @returns {Promise<Object>} Validation result
 */
export async function validateAgentWorldId(worldId, redisClient) {
  if (!worldId || !worldId.nullifier) {
    return {
      valid: false,
      reason: 'Missing World ID credentials'
    };
  }

  // Check if nullifier is revoked
  const isRevoked = await redisClient.sismember('worldid:revoked', worldId.nullifier);
  if (isRevoked) {
    return {
      valid: false,
      reason: 'World ID has been revoked'
    };
  }

  // Check if nullifier exists in valid set
  const exists = await redisClient.exists(`worldid:agent:${worldId.nullifier}`);
  if (!exists) {
    return {
      valid: false,
      reason: 'World ID not found in registry'
    };
  }

  return {
    valid: true,
    verificationLevel: worldId.verificationLevel,
    createdAt: worldId.createdAt
  };
}

/**
 * Store agent's World ID in Redis
 *
 * @param {string} agentId - Agent ID
 * @param {Object} worldId - World ID credentials
 * @param {Object} redisClient - Redis client
 */
export async function storeAgentWorldId(agentId, worldId, redisClient) {
  // Store World ID data
  await redisClient.hset(`worldid:agent:${worldId.nullifier}`, {
    agentId,
    nullifier: worldId.nullifier,
    merkleRoot: worldId.merkleRoot,
    verificationLevel: worldId.verificationLevel,
    createdAt: worldId.createdAt,
    metadata: JSON.stringify(worldId.metadata || {})
  });

  // Add to agent's World ID index
  await redisClient.set(`agent:${agentId}:worldid`, worldId.nullifier);

  // Add to global World ID registry
  await redisClient.sadd('worldid:agents:all', worldId.nullifier);

  console.log(`✅ World ID stored for agent: ${agentId}`);
}

/**
 * Revoke an agent's World ID (for banned/malicious agents)
 *
 * @param {string} nullifier - World ID nullifier to revoke
 * @param {string} reason - Reason for revocation
 * @param {Object} redisClient - Redis client
 */
export async function revokeAgentWorldId(nullifier, reason, redisClient) {
  // Add to revoked set
  await redisClient.sadd('worldid:revoked', nullifier);

  // Store revocation details
  await redisClient.hset(`worldid:revoked:${nullifier}`, {
    nullifier,
    reason,
    revokedAt: Date.now()
  });

  console.log(`⚠️ World ID revoked: ${nullifier} - Reason: ${reason}`);
}

export default {
  generateAgentWorldId,
  verifyAgentWorldId,
  validateAgentWorldId,
  storeAgentWorldId,
  revokeAgentWorldId
};

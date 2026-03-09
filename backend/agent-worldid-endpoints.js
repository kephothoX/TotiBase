// Add these endpoints to backend/server-redis.js after the Update agent endpoint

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

// Revoke agent's World ID (admin only - add auth middleware in production)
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

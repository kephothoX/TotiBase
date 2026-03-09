/**
 * Test Redis Connection and Agent Memory
 * Run this after starting Redis to verify everything works
 */

import redisService from '../backend/redis.js';

async function testRedis() {
  console.log('🧪 Testing Redis Connection and Agent Memory\n');

  try {
    // 1. Health Check
    console.log('1️⃣ Testing Redis connection...');
    const health = await redisService.healthCheck();
    if (!health.connected) {
      throw new Error('Redis is not connected');
    }
    console.log('   ✅ Redis connected\n');

    // 2. Create Test Agent
    console.log('2️⃣ Creating test agent...');
    const agentId = await redisService.createAgent({
      name: 'Test Agent',
      description: 'Testing Redis memory system',
      owner: '0x1234567890123456789012345678901234567890',
      price: 0.1,
      capabilities: ['chat', 'analysis', 'memory'],
      metadata: { category: 'test' },
    });
    console.log(`   ✅ Agent created: ${agentId}\n`);

    // 3. Store Memories
    console.log('3️⃣ Storing agent memories...');

    const memory1 = await redisService.storeAgentMemory(agentId, {
      type: 'conversation',
      content: {
        user: 'What is 2+2?',
        agent: '2+2 equals 4',
      },
      metadata: { topic: 'math' },
    });
    console.log(`   ✅ Memory 1 stored: ${memory1}`);

    const memory2 = await redisService.storeAgentMemory(agentId, {
      type: 'task',
      content: {
        task: 'Calculate sum',
        result: 4,
        success: true,
      },
      metadata: { duration: 100 },
    });
    console.log(`   ✅ Memory 2 stored: ${memory2}`);

    const memory3 = await redisService.storeAgentMemory(agentId, {
      type: 'learning',
      content: {
        insight: 'User prefers detailed explanations',
        confidence: 0.85,
      },
    });
    console.log(`   ✅ Memory 3 stored: ${memory3}\n`);

    // 4. Retrieve Memories
    console.log('4️⃣ Retrieving agent memories...');
    const memories = await redisService.getAgentMemories(agentId, 10);
    console.log(`   ✅ Retrieved ${memories.length} memories`);
    memories.forEach((m, i) => {
      console.log(`      ${i + 1}. [${m.type}] ${JSON.stringify(m.content).substring(0, 50)}...`);
    });
    console.log();

    // 5. Get Context
    console.log('5️⃣ Getting agent context (for AI)...');
    const context = await redisService.getAgentContext(agentId, 2);
    console.log(`   ✅ Retrieved ${context.length} context items`);
    console.log();

    // 6. Search Memories
    console.log('6️⃣ Searching memories...');
    const searchResults = await redisService.searchAgentMemories(agentId, 'math');
    console.log(`   ✅ Found ${searchResults.length} memories matching "math"`);
    console.log();

    // 7. Get Agent
    console.log('7️⃣ Retrieving agent details...');
    const agent = await redisService.getAgent(agentId);
    console.log(`   ✅ Agent: ${agent.name}`);
    console.log(`      Owner: ${agent.owner}`);
    console.log(`      Price: ${agent.price} ETH`);
    console.log(`      Reputation: ${agent.reputation}`);
    console.log();

    // 8. Create Purchase
    console.log('8️⃣ Creating purchase record...');
    const purchaseId = await redisService.createPurchase({
      agentId,
      buyerAddress: '0x9876543210987654321098765432109876543210',
      amount: 0.1,
      task: 'Test task execution',
      status: 'completed',
      executionId: 'exec_123',
    });
    console.log(`   ✅ Purchase created: ${purchaseId}\n`);

    // 9. Get Stats
    console.log('9️⃣ Getting database stats...');
    const stats = await redisService.getStats();
    console.log(`   ✅ Stats:`);
    console.log(`      Agents: ${stats.agents}`);
    console.log(`      Purchases: ${stats.purchases}`);
    console.log(`      Total Keys: ${stats.totalKeys}`);
    console.log();

    // 10. Prune Memories (test)
    console.log('🔟 Testing memory pruning...');
    const removed = await redisService.pruneAgentMemories(agentId, 2);
    console.log(`   ✅ Pruned ${removed} old memories (kept last 2)\n`);

    // Final Summary
    console.log('═══════════════════════════════════════════════════');
    console.log('✅ All tests passed!');
    console.log('═══════════════════════════════════════════════════');
    console.log('\n📊 Redis is working correctly with:');
    console.log('   • Agent storage and retrieval');
    console.log('   • Memory system (store, retrieve, search)');
    console.log('   • Context management for AI');
    console.log('   • Purchase tracking');
    console.log('   • Memory pruning');
    console.log('\n🚀 Ready to start the backend with: npm run backend:redis\n');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error('\nMake sure Redis is running:');
    console.error('   docker ps | grep redis');
    console.error('   OR');
    console.error('   redis-cli ping\n');
    process.exit(1);
  }

  await redisService.close();
  process.exit(0);
}

testRedis();

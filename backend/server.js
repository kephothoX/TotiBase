/**
 * TotiBase Backend Server
 * Main entry point for the Express application
 */

import app from './app.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log('\n🚀 TotiBase Backend API Server');
  console.log('='.repeat(60));
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`🔗 Network: Tenderly Virtual Sepolia (Chain ID: 73572)`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('='.repeat(60));
  console.log('\n📋 Available Endpoints:');
  console.log('\n  Health & Status:');
  console.log('    GET  /health');
  console.log('    GET  /api/contracts/addresses');
  console.log('    GET  /api/contracts/status');
  console.log('\n  Chainlink CRE Workflows:');
  console.log('    POST /api/workflows/balance-check');
  console.log('    POST /api/workflows/agent-execute');
  console.log('    GET  /api/workflows/execution/:executionId');
  console.log('    GET  /api/workflows');
  console.log('\n  World ID Verification:');
  console.log('    POST /api/worldid/verify');
  console.log('    GET  /api/worldid/status/:agentId');
  console.log('\n  Agent Management:');
  console.log('    POST   /api/agents');
  console.log('    GET    /api/agents');
  console.log('    GET    /api/agents/owner/:address');
  console.log('    GET    /api/agents/search?q=query');
  console.log('    GET    /api/agents/:agentId');
  console.log('    DELETE /api/agents/:agentId');
  console.log('    POST   /api/agents/:agentId/feedback');
  console.log('\n  Wallet:');
  console.log('    GET    /api/wallet/:address/verified');
  console.log('    GET    /api/wallet/:address/stats');
  console.log('\n✅ Ready to accept requests!');
  console.log('💡 Modular architecture with Express best practices\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n⚠️  SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n⚠️  SIGINT received, shutting down gracefully...');
  process.exit(0);
});

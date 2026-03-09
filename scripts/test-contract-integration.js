/**
 * Test Contract Integration Script
 * Verifies that deployed contracts are accessible and functional
 */

import { ethers } from 'ethers';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

console.log('\n╔═══════════════════════════════════════════════════════════╗');
console.log('║                                                           ║');
console.log('║         Contract Integration Test                         ║');
console.log('║                                                           ║');
console.log('╚═══════════════════════════════════════════════════════════╝\n');

async function main() {
  // Check environment variables
  console.log('1️⃣  Checking environment configuration...\n');

  const requiredVars = [
    'VITE_AGENT_REGISTRY_ADDRESS',
    'VITE_AGENT_COLLABORATION_ADDRESS',
    'VITE_AGENT_REPUTATION_ADDRESS',
    'VITE_AGENT_TRADING_POOL_ADDRESS',
    'VITE_LINK_MONETIZATION_ADDRESS',
    'VITE_X402_PAYMENT_HUB_ADDRESS',
    'VITE_CRE_WORKFLOW_MANAGER_ADDRESS',
  ];

  const missing = [];
  const configured = [];

  requiredVars.forEach((varName) => {
    const value = process.env[varName];
    if (!value || value === '0x0000000000000000000000000000000000000000') {
      missing.push(varName);
      console.log(`   ❌ ${varName}: Not configured`);
    } else {
      configured.push({ name: varName, address: value });
      console.log(`   ✅ ${varName}: ${value}`);
    }
  });

  if (missing.length > 0) {
    console.log('\n⚠️  Some contracts are not configured.');
    console.log('   Deploy contracts with: npm run deploy:all:tenderly\n');
    return;
  }

  console.log('\n✅ All contracts configured!\n');

  // Check RPC connection
  console.log('2️⃣  Checking RPC connection...\n');

  const rpcUrl =
    process.env.VITE_TENDERLY_VIRTUAL_MAINNET_RPC ||
    process.env.VITE_RPC_URL ||
    'http://127.0.0.1:8545';

  console.log(`   RPC URL: ${rpcUrl}`);

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const network = await provider.getNetwork();
    const blockNumber = await provider.getBlockNumber();

    console.log(`   ✅ Connected to network: ${network.name}`);
    console.log(`   ✅ Chain ID: ${network.chainId}`);
    console.log(`   ✅ Current block: ${blockNumber}\n`);

    // Test contract calls
    console.log('3️⃣  Testing contract calls...\n');

    // Simple ABI for testing
    const AGENT_REGISTRY_ABI = [
      'function totalAgents() external view returns (uint256)',
      'function owner() external view returns (address)',
    ];

    const agentRegistry = new ethers.Contract(
      process.env.VITE_AGENT_REGISTRY_ADDRESS,
      AGENT_REGISTRY_ABI,
      provider
    );

    try {
      const totalAgents = await agentRegistry.totalAgents();
      console.log(`   ✅ AgentRegistry.totalAgents(): ${totalAgents}`);

      const owner = await agentRegistry.owner();
      console.log(`   ✅ AgentRegistry.owner(): ${owner}`);
    } catch (error) {
      console.log(`   ⚠️  Contract call failed: ${error.message}`);
      console.log('   This might be normal if contracts were just deployed');
    }

    console.log('\n4️⃣  Checking contract bytecode...\n');

    for (const { name, address } of configured) {
      try {
        const code = await provider.getCode(address);
        if (code === '0x') {
          console.log(`   ❌ ${name}: No bytecode (not deployed)`);
        } else {
          console.log(`   ✅ ${name}: Deployed (${code.length} bytes)`);
        }
      } catch (error) {
        console.log(`   ❌ ${name}: Error checking bytecode`);
      }
    }

    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║              Integration Test Complete!                   ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    console.log('🎯 Next Steps:\n');
    console.log('   1. Start frontend: npm run dev');
    console.log('   2. Start backend: npm run backend');
    console.log('   3. Connect wallet in the app');
    console.log('   4. Test contract interactions\n');
  } catch (error) {
    console.error('\n❌ RPC connection failed:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('   - Check RPC URL in .env');
    console.log('   - Ensure network is running (for local/Tenderly)');
    console.log('   - Verify network configuration in hardhat.config.cjs\n');
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

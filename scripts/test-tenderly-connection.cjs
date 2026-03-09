/**
 * Test Tenderly Virtual TestNet Connections
 * Verifies all Tenderly RPC URLs are working
 */

const { ethers } = require('ethers');
require('dotenv').config();

const networks = {
  'Sepolia Virtual TestNet': process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_RPC,
  'Optimism Sepolia Virtual TestNet': process.env.VITE_TENDERLY_OPTIMISM_SEPOLIA_RPC,
  'Arbitrum Sepolia Virtual TestNet': process.env.VITE_TENDERLY_ARBITRUM_SEPOLIA_RPC,
  'Polygon Amoy Virtual TestNet': process.env.VITE_TENDERLY_POLYGON_AMOY_RPC,
  'Base Sepolia Virtual TestNet': process.env.VITE_TENDERLY_BASE_SEPOLIA_RPC,
  'Avalanche Virtual TestNet': process.env.VITE_TENDERLY_AVALANCHE_RPC,
  'Tenderly Gateway': process.env.VITE_TENDERLY_GATEWAY_RPC,
};

async function testConnection(name, rpcUrl) {
  if (!rpcUrl) {
    console.log(`❌ ${name}: RPC URL not configured`);
    return false;
  }

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const network = await provider.getNetwork();
    const blockNumber = await provider.getBlockNumber();

    console.log(`✅ ${name}`);
    console.log(`   Chain ID: ${network.chainId}`);
    console.log(`   Block Number: ${blockNumber}`);
    console.log(`   RPC: ${rpcUrl.substring(0, 50)}...`);
    console.log('');
    return true;
  } catch (error) {
    console.log(`❌ ${name}: ${error.message}`);
    console.log('');
    return false;
  }
}

async function main() {
  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║                                                           ║');
  console.log('║         Testing Tenderly Virtual TestNet Connections     ║');
  console.log('║                                                           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  let successCount = 0;
  let totalCount = 0;

  for (const [name, rpcUrl] of Object.entries(networks)) {
    totalCount++;
    const success = await testConnection(name, rpcUrl);
    if (success) successCount++;
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log(`\n📊 Results: ${successCount}/${totalCount} networks connected successfully\n`);

  if (successCount === totalCount) {
    console.log('✅ All Tenderly networks are configured and working!\n');
    console.log('🚀 Ready to deploy contracts to any network:\n');
    console.log('   npx hardhat run scripts/deploy-all-contracts.cjs --network tenderlySepolia');
    console.log('   npx hardhat run scripts/deploy-all-contracts.cjs --network tenderlyOptimismSepolia');
    console.log('   npx hardhat run scripts/deploy-all-contracts.cjs --network tenderlyPolygonAmoy');
    console.log('');
  } else {
    console.log('⚠️  Some networks failed to connect. Check your .env configuration.\n');
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

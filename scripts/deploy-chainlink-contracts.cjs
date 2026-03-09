#!/usr/bin/env node

/**
 * Deploy Chainlink Integration Contracts
 *
 * Deploys all Chainlink CRE contracts for TotiBase
 *
 * Usage:
 *   npx hardhat run scripts/deploy-chainlink-contracts.cjs --network tenderlyOptimismSepolia
 */

const hre = require('hardhat');
const fs = require('fs');
const path = require('path');

// Chainlink contract addresses per network
const CHAINLINK_ADDRESSES = {
  // Optimism Sepolia
  tenderlyOptimismSepolia: {
    vrfCoordinator: '0x4e8e8A297bD9aD0Bc2B1e2e8b8b8b8b8b8b8b8b8',
    keyHash: '0x',
    linkToken: '0xE4aB69C077896252FAFBD49EFD26B5D171A32410',
    ccipRouter: '0x...',
    functionsRouter: '0x...',
    donId: '0x...',
    priceFeeds: {
      'ETH/USD': '0x61Ec26aA57019C486B10502285c5A3D4A4750AD7',
      'LINK/USD': '0xc59E3633BAAC79493d908e63626716e204A45EdF'
    }
  },
  // Polygon Amoy
  tenderlyPolygonAmoy: {
    vrfCoordinator: '0x343300b5d84D444B2ADc9116FEF1bED02BE49Cf2',
    keyHash: '0x',
    linkToken: '0x0Fd9e8d3aF1aaee056EB9e802c3A762a667b1904',
    ccipRouter: '0x...',
    functionsRouter: '0x...',
    donId: '0x...',
    priceFeeds: {
      'MATIC/USD': '0x001382149eBa3441043c1c66972b4772963f5D43',
      'ETH/USD': '0xF0d50568e3A7e8259E16663972b11910F89BD8e7'
    }
  },
  // Base Sepolia
  tenderlyBaseSepolia: {
    vrfCoordinator: '0x',
    keyHash: '0x',
    linkToken: '0xE4aB69C077896252FAFBD49EFD26B5D171A32410',
    ccipRouter: '0x...',
    functionsRouter: '0x...',
    donId: '0x...',
    priceFeeds: {
      'ETH/USD': '0x4aDC67696bA383F43DD60A9e78F2C97Fbbfc7cb1'
    }
  },
  // Avalanche Fuji
  tenderlyAvalanche: {
    vrfCoordinator: '0x5C210eF41CD1a72de73bF76eC39637bB0d3d7BEE',
    keyHash: '0x',
    linkToken: '0x0b9d5D9136855f6FEc3c0993feE6E9CE8a297846',
    ccipRouter: '0x...',
    functionsRouter: '0x...',
    donId: '0x...',
    priceFeeds: {
      'AVAX/USD': '0x5498BB86BC934c8D34FDA08E81D444153d0D06aD',
      'ETH/USD': '0x86d67c3D38D2bCeE722E601025C25a575021c6EA'
    }
  }
};

async function main() {
  console.log('\n🚀 Deploying Chainlink Integration Contracts');
  console.log('==========================================\n');

  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;

  console.log(`Network: ${network}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Balance: ${hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address))} ETH\n`);

  // Get network-specific addresses
  const networkAddresses = CHAINLINK_ADDRESSES[network];
  if (!networkAddresses) {
    throw new Error(`Network ${network} not configured for Chainlink deployment`);
  }

  const deployedContracts = {};

  // 1. Deploy ChainlinkPriceFeed
  console.log('1️⃣  Deploying ChainlinkPriceFeed...');
  const ChainlinkPriceFeed = await hre.ethers.getContractFactory('ChainlinkPriceFeed');
  const priceFeed = await ChainlinkPriceFeed.deploy();
  await priceFeed.waitForDeployment();
  const priceFeedAddress = await priceFeed.getAddress();
  console.log(`✅ ChainlinkPriceFeed deployed to: ${priceFeedAddress}\n`);
  deployedContracts.ChainlinkPriceFeed = priceFeedAddress;

  // Add price feeds
  console.log('   Adding price feeds...');
  for (const [pair, feedAddress] of Object.entries(networkAddresses.priceFeeds)) {
    try {
      const tx = await priceFeed.addPriceFeed(pair, feedAddress);
      await tx.wait();
      console.log(`   ✅ Added ${pair} price feed: ${feedAddress}`);
    } catch (error) {
      console.log(`   ⚠️  ${pair} price feed may already exist or failed: ${error.message}`);
    }
  }
  console.log();

  // 2. Deploy ChainlinkVRFConsumer (if VRF is available on network)
  if (networkAddresses.vrfCoordinator && networkAddresses.vrfCoordinator !== '0x') {
    console.log('2️⃣  Deploying ChainlinkVRFConsumer...');

    // Note: You need to create a VRF subscription first at https://vrf.chain.link/
    const subscriptionId = process.env.CHAINLINK_VRF_SUBSCRIPTION_ID || 0;

    if (subscriptionId === 0) {
      console.log('⚠️  Warning: CHAINLINK_VRF_SUBSCRIPTION_ID not set in .env');
      console.log('   Please create a subscription at https://vrf.chain.link/');
      console.log('   Skipping VRF deployment...\n');
    } else {
      const ChainlinkVRFConsumer = await hre.ethers.getContractFactory('ChainlinkVRFConsumer');
      const vrfConsumer = await ChainlinkVRFConsumer.deploy(
        subscriptionId,
        networkAddresses.vrfCoordinator,
        networkAddresses.keyHash
      );
      await vrfConsumer.waitForDeployment();
      const vrfConsumerAddress = await vrfConsumer.getAddress();
      console.log(`✅ ChainlinkVRFConsumer deployed to: ${vrfConsumerAddress}`);
      console.log(`   Remember to add this contract as a consumer in your VRF subscription!\n`);
      deployedContracts.ChainlinkVRFConsumer = vrfConsumerAddress;
    }
  } else {
    console.log('2️⃣  Skipping ChainlinkVRFConsumer (VRF not available on this network)\n');
  }

  // 3. Deploy ChainlinkAutomation
  console.log('3️⃣  Deploying ChainlinkAutomation...');
  const reputationAddress = process.env.AGENT_REPUTATION_GOVERNANCE_ADDRESS;

  if (!reputationAddress) {
    console.log('   ⚠️  AGENT_REPUTATION_GOVERNANCE_ADDRESS not set in .env');
    console.log('   Skipping Automation deployment...\n');
  } else {
    const ChainlinkAutomation = await hre.ethers.getContractFactory('ChainlinkAutomation');
    const automation = await ChainlinkAutomation.deploy(reputationAddress);
    await automation.waitForDeployment();
    const automationAddress = await automation.getAddress();
    console.log(`✅ ChainlinkAutomation deployed to: ${automationAddress}`);
    console.log(`   Remember to register this contract as an upkeep at https://automation.chain.link/\n`);
    deployedContracts.ChainlinkAutomation = automationAddress;
  }

  // 4. Deploy ChainlinkCCIPBridge
  console.log('4️⃣  Deploying ChainlinkCCIPBridge...');
  const ccipRouter = networkAddresses.ccipRouter;
  const agentRegistryAddress = process.env.AGENT_REGISTRY_V2_ADDRESS;

  if (!ccipRouter || !agentRegistryAddress) {
    console.log('   ⚠️  CCIP Router or AgentRegistry address not configured');
    console.log('   Skipping CCIP Bridge deployment...\n');
  } else {
    const ChainlinkCCIPBridge = await hre.ethers.getContractFactory('ChainlinkCCIPBridge');
    const ccipBridge = await ChainlinkCCIPBridge.deploy(
      ccipRouter,
      networkAddresses.linkToken,
      agentRegistryAddress
    );
    await ccipBridge.waitForDeployment();
    const ccipBridgeAddress = await ccipBridge.getAddress();
    console.log(`✅ ChainlinkCCIPBridge deployed to: ${ccipBridgeAddress}`);
    console.log(`   Configure supported chains with addSupportedChain()\n`);
    deployedContracts.ChainlinkCCIPBridge = ccipBridgeAddress;
  }

  // 5. Deploy ChainlinkFunctions
  console.log('5️⃣  Deploying ChainlinkFunctions...');
  const functionsRouter = networkAddresses.functionsRouter;
  const functionsSubscriptionId = process.env.CHAINLINK_FUNCTIONS_SUBSCRIPTION_ID || 0;
  const donId = networkAddresses.donId || '0x';

  if (!functionsRouter || functionsSubscriptionId === 0) {
    console.log('   ⚠️  Functions Router or Subscription ID not configured');
    console.log('   Create subscription at https://functions.chain.link/');
    console.log('   Skipping Functions deployment...\n');
  } else {
    const ChainlinkFunctions = await hre.ethers.getContractFactory('ChainlinkFunctions');
    const functions = await ChainlinkFunctions.deploy(
      functionsRouter,
      functionsSubscriptionId,
      donId
    );
    await functions.waitForDeployment();
    const functionsAddress = await functions.getAddress();
    console.log(`✅ ChainlinkFunctions deployed to: ${functionsAddress}`);
    console.log(`   Add this contract as a consumer in your Functions subscription!\n`);
    deployedContracts.ChainlinkFunctions = functionsAddress;
  }

  // Save deployment info
  const deploymentInfo = {
    network: network,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: deployedContracts,
    chainlinkAddresses: networkAddresses,
    notes: {
      vrf: 'Create subscription at https://vrf.chain.link/',
      automation: 'Register upkeep at https://automation.chain.link/',
      functions: 'Create subscription at https://functions.chain.link/',
      ccip: 'Check supported chains at https://docs.chain.link/ccip/supported-networks'
    }
  };

  const deploymentsDir = path.join(__dirname, '..', 'deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const filename = `chainlink-${network}-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));

  // Also save as latest
  const latestFilepath = path.join(deploymentsDir, `chainlink-${network}-latest.json`);
  fs.writeFileSync(latestFilepath, JSON.stringify(deploymentInfo, null, 2));

  console.log('📄 Deployment Summary');
  console.log('====================\n');
  console.log('Deployed Contracts:');
  for (const [name, address] of Object.entries(deployedContracts)) {
    console.log(`  ${name}: ${address}`);
  }
  console.log();

  console.log('Next Steps:');
  console.log('1. Get testnet LINK tokens from https://faucets.chain.link/');
  console.log('2. Create VRF subscription at https://vrf.chain.link/');
  console.log('3. Add VRFConsumer as consumer in subscription');
  console.log('4. Fund subscription with LINK');
  console.log('5. Test price feeds with: npx hardhat run scripts/test-chainlink-price-feeds.cjs');
  console.log('6. Test VRF with: npx hardhat run scripts/test-chainlink-vrf.cjs');
  console.log();

  console.log(`✅ Deployment info saved to: ${filename}\n`);

  // Verify contracts on Tenderly
  console.log('🔍 Verifying contracts on Tenderly...');
  console.log('Run: node scripts/verify-on-tenderly.cjs --deployment', network, filename);
  console.log();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });

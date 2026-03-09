/**
 * Deploy All Smart Contracts Script
 * Deploys all TotiBase contracts and saves addresses to .env
 */

const hre = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║                                                           ║');
  console.log('║         TotiBase Smart Contract Deployment                ║');
  console.log('║                                                           ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;
  const chainId = (await hre.ethers.provider.getNetwork()).chainId;

  console.log('📋 Deployment Information:');
  console.log(`   Network: ${network}`);
  console.log(`   Chain ID: ${chainId}`);
  console.log(`   Deployer: ${deployer.address}`);
  console.log(`   Balance: ${hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address))} ETH\n`);

  const deployedContracts = {};

  try {
    // 1. Deploy AgentRegistryV2
    console.log('1️⃣  Deploying AgentRegistryV2...');

    // World ID configuration
    const WORLD_ID_ADDRESS = process.env.WORLD_ID_ROUTER_ADDRESS || '0x0000000000000000000000000000000000000000';
    const APP_ID = process.env.VITE_WORLD_ID_APP_ID || 'app_staging_test';
    const ACTION_ID = process.env.VITE_WORLD_ID_ACTION || 'agent-verification';
    const GROUP_ID = 1; // 1 = Orb verification, 0 = Device verification

    const AgentRegistryV2 = await hre.ethers.getContractFactory('AgentRegistryV2');
    const agentRegistry = await AgentRegistryV2.deploy(
      WORLD_ID_ADDRESS,
      APP_ID,
      ACTION_ID,
      GROUP_ID
    );
    await agentRegistry.waitForDeployment();
    const agentRegistryAddress = await agentRegistry.getAddress();
    deployedContracts.VITE_AGENT_REGISTRY_ADDRESS = agentRegistryAddress;
    console.log(`   ✅ AgentRegistryV2: ${agentRegistryAddress}\n`);

    // 2. Deploy AgentCollaboration
    console.log('2️⃣  Deploying AgentCollaboration...');
    const AgentCollaboration = await hre.ethers.getContractFactory('AgentCollaboration');
    const agentCollaboration = await AgentCollaboration.deploy();
    await agentCollaboration.waitForDeployment();
    const agentCollaborationAddress = await agentCollaboration.getAddress();
    deployedContracts.VITE_AGENT_COLLABORATION_ADDRESS = agentCollaborationAddress;
    console.log(`   ✅ AgentCollaboration: ${agentCollaborationAddress}\n`);

    // 3. Deploy AgentReputationGovernance
    console.log('3️⃣  Deploying AgentReputationGovernance...');
    const AgentReputationGovernance = await hre.ethers.getContractFactory('AgentReputationGovernance');
    const agentReputation = await AgentReputationGovernance.deploy();
    await agentReputation.waitForDeployment();
    const agentReputationAddress = await agentReputation.getAddress();
    deployedContracts.VITE_AGENT_REPUTATION_ADDRESS = agentReputationAddress;
    console.log(`   ✅ AgentReputationGovernance: ${agentReputationAddress}\n`);

    // 4. Deploy AgentTradingPool
    console.log('4️⃣  Deploying AgentTradingPool...');
    const AgentTradingPool = await hre.ethers.getContractFactory('AgentTradingPool');
    const agentTradingPool = await AgentTradingPool.deploy();
    await agentTradingPool.waitForDeployment();
    const agentTradingPoolAddress = await agentTradingPool.getAddress();
    deployedContracts.VITE_AGENT_TRADING_POOL_ADDRESS = agentTradingPoolAddress;
    console.log(`   ✅ AgentTradingPool: ${agentTradingPoolAddress}\n`);

    // 5. Deploy LINKMonetization
    console.log('5️⃣  Deploying LINKMonetization...');
    const LINK_TOKEN_ADDRESS = process.env.LINK_TOKEN_ADDRESS || '0x0000000000000000000000000000000000000000';
    const LINKMonetization = await hre.ethers.getContractFactory('LINKMonetization');
    const linkMonetization = await LINKMonetization.deploy(
      LINK_TOKEN_ADDRESS,
      deployer.address // treasury address
    );
    await linkMonetization.waitForDeployment();
    const linkMonetizationAddress = await linkMonetization.getAddress();
    deployedContracts.VITE_LINK_MONETIZATION_ADDRESS = linkMonetizationAddress;
    console.log(`   ✅ LINKMonetization: ${linkMonetizationAddress}\n`);

    // 6. Deploy X402PaymentHub
    console.log('6️⃣  Deploying X402PaymentHub...');
    const X402PaymentHub = await hre.ethers.getContractFactory('X402PaymentHub');
    const x402PaymentHub = await X402PaymentHub.deploy(deployer.address); // platform treasury
    await x402PaymentHub.waitForDeployment();
    const x402PaymentHubAddress = await x402PaymentHub.getAddress();
    deployedContracts.VITE_X402_PAYMENT_HUB_ADDRESS = x402PaymentHubAddress;
    console.log(`   ✅ X402PaymentHub: ${x402PaymentHubAddress}\n`);

    // 7. Deploy CREWorkflowManager
    console.log('7️⃣  Deploying CREWorkflowManager...');
    const CREWorkflowManager = await hre.ethers.getContractFactory('CREWorkflowManager');
    const creWorkflowManager = await CREWorkflowManager.deploy();
    await creWorkflowManager.waitForDeployment();
    const creWorkflowManagerAddress = await creWorkflowManager.getAddress();
    deployedContracts.VITE_CRE_WORKFLOW_MANAGER_ADDRESS = creWorkflowManagerAddress;
    console.log(`   ✅ CREWorkflowManager: ${creWorkflowManagerAddress}\n`);

    // Save deployment info
    console.log('💾 Saving deployment information...\n');

    const deploymentInfo = {
      network,
      chainId: chainId.toString(),
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      contracts: deployedContracts,
    };

    // Save to JSON file
    const deploymentsDir = path.join(__dirname, '..', 'deployments');
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const deploymentFile = path.join(deploymentsDir, `${network}-${Date.now()}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`   ✅ Deployment info saved to: ${deploymentFile}`);

    // Save latest deployment
    const latestFile = path.join(deploymentsDir, `${network}-latest.json`);
    fs.writeFileSync(latestFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`   ✅ Latest deployment saved to: ${latestFile}\n`);

    // Update .env file
    console.log('📝 Updating .env file...\n');
    updateEnvFile(deployedContracts, network);

    // Print summary
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║                                                           ║');
    console.log('║              Deployment Completed Successfully!           ║');
    console.log('║                                                           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    console.log('📋 Deployed Contracts:\n');
    Object.entries(deployedContracts).forEach(([name, address]) => {
      console.log(`   ${name.replace('VITE_', '').replace(/_/g, ' ')}: ${address}`);
    });

    console.log('\n🎯 Next Steps:\n');
    console.log('   1. Verify contracts on block explorer (if on testnet/mainnet)');
    console.log('   2. Restart your frontend: npm run dev');
    console.log('   3. Restart your backend: npm run backend');
    console.log('   4. Test contract interactions in the app\n');

    if (network !== 'hardhat' && network !== 'localhost') {
      console.log('🔍 Verify contracts with:\n');
      console.log(`   npm run verify:${network}\n`);
    }

  } catch (error) {
    console.error('\n❌ Deployment failed:', error);
    process.exit(1);
  }
}

/**
 * Update .env file with deployed contract addresses
 */
function updateEnvFile(contracts, network) {
  const envPath = path.join(__dirname, '..', '.env');

  let envContent = '';
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf-8');
  }

  // Update or add contract addresses
  Object.entries(contracts).forEach(([key, value]) => {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(envContent)) {
      envContent = envContent.replace(regex, `${key}=${value}`);
      console.log(`   ✅ Updated ${key}`);
    } else {
      envContent += `\n${key}=${value}`;
      console.log(`   ✅ Added ${key}`);
    }
  });

  // Add network info
  const networkKey = 'VITE_DEPLOYED_NETWORK';
  const networkRegex = new RegExp(`^${networkKey}=.*$`, 'm');
  if (networkRegex.test(envContent)) {
    envContent = envContent.replace(networkRegex, `${networkKey}=${network}`);
  } else {
    envContent += `\n${networkKey}=${network}`;
  }

  fs.writeFileSync(envPath, envContent);
  console.log(`   ✅ .env file updated\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

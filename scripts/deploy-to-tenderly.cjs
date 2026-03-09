/**
 * Deploy All Contracts to Tenderly Virtual TestNets
 *
 * This script deploys all 14 smart contracts to Tenderly Virtual TestNets
 * and saves the deployed addresses to a JSON file.
 *
 * Usage:
 *   npx hardhat run scripts/deploy-to-tenderly.cjs --network tenderlySepolia
 *   npx hardhat run scripts/deploy-to-tenderly.cjs --network tenderlyOptimismSepolia
 *   npx hardhat run scripts/deploy-to-tenderly.cjs --network tenderlyArbitrumSepolia
 */

const hre = require('hardhat');
const fs = require('fs');
const path = require('path');

// Contract deployment order (dependencies first)
const CONTRACTS_TO_DEPLOY = [
  // 1. Core Infrastructure
  {
    name: 'WorldIDAgentVerifier',
    args: (addresses) => [
      '0x469449f251692e0779667583026b5a1e99512157', // World ID Router (Sepolia)
    ],
    description: 'World ID verification for agents',
  },
  {
    name: 'AgentRegistry',
    args: (addresses) => [],
    description: 'Agent registration and management',
  },
  {
    name: 'AgentRegistryV2',
    args: (addresses) => [
      '0x469449f251692e0779667583026b5a1e99512157', // World ID Router
    ],
    description: 'Enhanced agent registry with World ID',
  },

  // 2. Payment Infrastructure
  {
    name: 'X402PaymentHub',
    args: (addresses) => [],
    description: 'x402 micropayment hub',
  },
  {
    name: 'LINKMonetization',
    args: (addresses) => [
      '0x779877A7B0D9E8603169DdbD7836e478b4624789', // LINK Token (Sepolia)
    ],
    description: 'LINK token monetization',
  },

  // 3. Collaboration & Trading
  {
    name: 'AgentCollaboration',
    args: (addresses) => [
      addresses.AgentRegistry || '0x0000000000000000000000000000000000000000',
      addresses.X402PaymentHub || '0x0000000000000000000000000000000000000000',
    ],
    description: 'Multi-agent collaboration',
  },
  {
    name: 'AgentTradingPool',
    args: (addresses) => [
      addresses.AgentRegistry || '0x0000000000000000000000000000000000000000',
    ],
    description: 'Agent trading marketplace',
  },

  // 4. Governance
  {
    name: 'AgentReputationGovernance',
    args: (addresses) => [
      addresses.AgentRegistry || '0x0000000000000000000000000000000000000000',
    ],
    description: 'Reputation governance',
  },

  // 5. CRE Integration
  {
    name: 'CREWorkflowManager',
    args: (addresses) => [],
    description: 'Chainlink CRE workflow manager',
  },

  // 6. Chainlink Services
  {
    name: 'ChainlinkAutomation',
    args: (addresses) => [],
    description: 'Chainlink Automation integration',
  },
  {
    name: 'ChainlinkCCIPBridge',
    args: (addresses) => [],
    description: 'Cross-chain messaging via CCIP',
  },
  {
    name: 'ChainlinkFunctions',
    args: (addresses) => [],
    description: 'Off-chain computation',
  },
  {
    name: 'ChainlinkPriceFeed',
    args: (addresses) => [],
    description: 'Price feed integration',
  },
  {
    name: 'ChainlinkVRFConsumer',
    args: (addresses) => [],
    description: 'Verifiable randomness',
  },
];

async function main() {
  console.log('\n🚀 Starting Tenderly Virtual TestNet Deployment\n');
  console.log('='.repeat(60));

  // Get network info
  const network = hre.network.name;
  const chainId = hre.network.config.chainId;
  const [deployer] = await hre.ethers.getSigners();

  console.log(`\n📡 Network: ${network}`);
  console.log(`🔗 Chain ID: ${chainId}`);
  console.log(`👤 Deployer: ${deployer.address}`);

  // Check balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance: ${hre.ethers.formatEther(balance)} ETH`);

  if (balance === 0n) {
    console.log('\n⚠️  WARNING: Deployer has 0 balance!');
    console.log('💡 For Tenderly Virtual TestNets, you can use any address.');
    console.log('💡 Virtual TestNets provide unlimited test ETH automatically.');
  }

  console.log('\n' + '='.repeat(60));
  console.log(`\n📦 Deploying ${CONTRACTS_TO_DEPLOY.length} contracts...\n`);

  const deployedAddresses = {};
  const deploymentResults = [];
  let successCount = 0;
  let failCount = 0;

  // Deploy each contract
  for (let i = 0; i < CONTRACTS_TO_DEPLOY.length; i++) {
    const contract = CONTRACTS_TO_DEPLOY[i];
    const contractNum = i + 1;

    console.log(`\n[${contractNum}/${CONTRACTS_TO_DEPLOY.length}] Deploying ${contract.name}...`);
    console.log(`📝 ${contract.description}`);

    try {
      // Get constructor arguments
      const args = contract.args(deployedAddresses);

      if (args.length > 0) {
        console.log(`📋 Constructor args:`, args);
      }

      // Deploy contract
      const ContractFactory = await hre.ethers.getContractFactory(contract.name);
      const deployedContract = await ContractFactory.deploy(...args);

      // Wait for deployment
      await deployedContract.waitForDeployment();
      const address = await deployedContract.getAddress();

      // Save address
      deployedAddresses[contract.name] = address;

      console.log(`✅ Deployed to: ${address}`);

      // Get deployment transaction
      const deployTx = deployedContract.deploymentTransaction();
      if (deployTx) {
        console.log(`📝 Tx Hash: ${deployTx.hash}`);
      }

      deploymentResults.push({
        name: contract.name,
        address,
        description: contract.description,
        status: 'success',
        txHash: deployTx?.hash || 'N/A',
      });

      successCount++;

      // Small delay between deployments
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      console.error(`❌ Failed to deploy ${contract.name}:`, error.message);

      deploymentResults.push({
        name: contract.name,
        address: null,
        description: contract.description,
        status: 'failed',
        error: error.message,
      });

      failCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📊 Deployment Summary\n');
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📦 Total: ${CONTRACTS_TO_DEPLOY.length}`);

  // Save deployment results
  const timestamp = new Date().toISOString();
  const deploymentData = {
    network,
    chainId,
    deployer: deployer.address,
    timestamp,
    contracts: deploymentResults,
    addresses: deployedAddresses,
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, '..', 'deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save to network-specific file
  const filename = `${network}-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentData, null, 2));

  console.log(`\n💾 Deployment data saved to: ${filepath}`);

  // Also save to latest file
  const latestFilepath = path.join(deploymentsDir, `${network}-latest.json`);
  fs.writeFileSync(latestFilepath, JSON.stringify(deploymentData, null, 2));

  console.log(`💾 Latest deployment saved to: ${latestFilepath}`);

  // Print deployed addresses
  console.log('\n' + '='.repeat(60));
  console.log('\n📋 Deployed Contract Addresses\n');

  for (const [name, address] of Object.entries(deployedAddresses)) {
    console.log(`${name}:`);
    console.log(`  ${address}`);
  }

  // Generate .env updates
  console.log('\n' + '='.repeat(60));
  console.log('\n📝 Environment Variable Updates\n');
  console.log('Add these to your .env file:\n');

  for (const [name, address] of Object.entries(deployedAddresses)) {
    const envVarName = `VITE_${name.replace(/([A-Z])/g, '_$1').toUpperCase().substring(1)}_ADDRESS`;
    console.log(`${envVarName}=${address}`);
  }

  // Print Tenderly dashboard link
  if (network.startsWith('tenderly')) {
    console.log('\n' + '='.repeat(60));
    console.log('\n🔍 View on Tenderly Dashboard\n');

    const tenderlyUrl = process.env.VITE_TENDERLY_VIRTUAL_SEPOLIA_EXPLORER ||
                        process.env.VITE_TENDERLY_VIRTUAL_MAINNET_EXPLORER ||
                        'https://dashboard.tenderly.co/';

    console.log(`Dashboard: ${tenderlyUrl}`);

    for (const [name, address] of Object.entries(deployedAddresses)) {
      console.log(`\n${name}:`);
      console.log(`  ${tenderlyUrl}/address/${address}`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ Deployment Complete!\n');

  if (failCount > 0) {
    console.log('⚠️  Some contracts failed to deploy. Check the logs above for details.\n');
    process.exit(1);
  }
}

// Execute deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Deployment failed:', error);
    process.exit(1);
  });

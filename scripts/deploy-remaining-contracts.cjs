/**
 * Deploy Remaining Contracts to Tenderly Virtual TestNet
 *
 * This script deploys the contracts that haven't been deployed yet:
 * - WorldIDAgentVerifier
 * - AgentRegistryV2
 * - ChainlinkAutomation
 * - ChainlinkPriceFeed
 * - ChainlinkVRFConsumer
 *
 * Usage:
 *   npx hardhat run scripts/deploy-remaining-contracts.cjs --network tenderlySepolia
 */

const hre = require('hardhat');
const fs = require('fs');
const path = require('path');

// Remaining contracts to deploy
const CONTRACTS_TO_DEPLOY = [
  {
    name: 'WorldIDAgentVerifier',
    args: (addresses) => [
      '0x469449f251692e0779667583026b5a1e99512157', // World ID Router (Sepolia)
    ],
    description: 'World ID verification for agents',
  },
  {
    name: 'AgentRegistryV2',
    args: (addresses) => [
      '0x469449f251692e0779667583026b5a1e99512157', // World ID Router
    ],
    description: 'Enhanced agent registry with World ID',
  },
  {
    name: 'ChainlinkAutomation',
    args: (addresses) => [],
    description: 'Chainlink Automation integration',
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
  console.log('\n🚀 Deploying Remaining Contracts to Tenderly Virtual TestNet\n');
  console.log('='.repeat(60));

  const network = hre.network.name;
  const chainId = hre.network.config.chainId;
  const [deployer] = await hre.ethers.getSigners();

  console.log(`\n📡 Network: ${network}`);
  console.log(`🔗 Chain ID: ${chainId}`);
  console.log(`👤 Deployer: ${deployer.address}`);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance: ${hre.ethers.formatEther(balance)} ETH`);

  if (balance === 0n) {
    console.error('\n❌ ERROR: Deployer has no balance!');
    console.log('💡 Fund your wallet using Tenderly faucet:');
    console.log('   https://dashboard.tenderly.co/');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(60));
  console.log(`\n📦 Deploying ${CONTRACTS_TO_DEPLOY.length} contracts...\n`);

  const deployedAddresses = {};
  const deploymentResults = [];
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < CONTRACTS_TO_DEPLOY.length; i++) {
    const contract = CONTRACTS_TO_DEPLOY[i];
    const contractNum = i + 1;

    console.log(`\n[${contractNum}/${CONTRACTS_TO_DEPLOY.length}] Deploying ${contract.name}...`);
    console.log(`📝 ${contract.description}`);

    try {
      const args = contract.args(deployedAddresses);

      if (args.length > 0) {
        console.log(`📋 Constructor args:`, args);
      }

      const ContractFactory = await hre.ethers.getContractFactory(contract.name);
      const deployedContract = await ContractFactory.deploy(...args);

      await deployedContract.waitForDeployment();
      const address = await deployedContract.getAddress();

      deployedAddresses[contract.name] = address;

      console.log(`✅ Deployed to: ${address}`);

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

  const timestamp = new Date().toISOString();
  const deploymentData = {
    network,
    chainId,
    deployer: deployer.address,
    timestamp,
    contracts: deploymentResults,
    addresses: deployedAddresses,
  };

  const deploymentsDir = path.join(__dirname, '..', 'deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const filename = `${network}-remaining-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentData, null, 2));

  console.log(`\n💾 Deployment data saved to: ${filepath}`);

  // Update latest file
  const latestFilepath = path.join(deploymentsDir, `${network}-latest.json`);
  let existingData = {};
  if (fs.existsSync(latestFilepath)) {
    existingData = JSON.parse(fs.readFileSync(latestFilepath, 'utf8'));
  }

  // Merge addresses
  const mergedAddresses = {
    ...existingData.addresses,
    ...deployedAddresses,
  };

  const mergedData = {
    ...deploymentData,
    addresses: mergedAddresses,
  };

  fs.writeFileSync(latestFilepath, JSON.stringify(mergedData, null, 2));
  console.log(`💾 Latest deployment updated: ${latestFilepath}`);

  console.log('\n' + '='.repeat(60));
  console.log('\n📋 Newly Deployed Contract Addresses\n');

  for (const [name, address] of Object.entries(deployedAddresses)) {
    console.log(`${name}:`);
    console.log(`  ${address}`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📝 Environment Variable Updates\n');
  console.log('Add these to your .env file:\n');

  for (const [name, address] of Object.entries(deployedAddresses)) {
    const envVarName = `VITE_${name.replace(/([A-Z])/g, '_$1').toUpperCase().substring(1)}_ADDRESS`;
    console.log(`${envVarName}=${address}`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n📋 All Deployed Contracts (Including Previous)\n');

  if (existingData.addresses) {
    for (const [name, address] of Object.entries(mergedAddresses)) {
      console.log(`${name}: ${address}`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ Deployment Complete!\n');

  if (failCount > 0) {
    console.log('⚠️  Some contracts failed to deploy.\n');
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Deployment failed:', error);
    process.exit(1);
  });

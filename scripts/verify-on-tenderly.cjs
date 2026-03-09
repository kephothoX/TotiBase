#!/usr/bin/env node

/**
 * Tenderly Contract Verification Script
 *
 * Verifies deployed contracts on Tenderly Virtual TestNets
 * Following: https://docs.tenderly.co/contract-verification
 *
 * Usage:
 *   node scripts/verify-on-tenderly.cjs <network> <contractAddress> <contractName>
 *
 * Example:
 *   node scripts/verify-on-tenderly.cjs tenderlyOptimismSepolia 0x123... AgentRegistryV2
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const https = require('https');

// Configuration
const TENDERLY_ACCESS_TOKEN = process.env.TENDERLY_ACCESS_TOKEN;
const TENDERLY_ACCOUNT_SLUG = process.env.TENDERLY_ACCOUNT_SLUG;
const TENDERLY_PROJECT_SLUG = process.env.TENDERLY_PROJECT_SLUG;

// Network ID mapping
const NETWORK_IDS = {
  tenderlyOptimismSepolia: '99911155420',
  tenderlyPolygonAmoy: '80002',
  tenderlyBaseSepolia: '84532',
  tenderlyAvalanche: '99943114',
  tenderlyEthereum: '11155111',
  tenderlyArbitrum: '421614',
  tenderlyBnb: '97',
};

/**
 * Read contract artifact
 */
function readArtifact(contractName) {
  const artifactPath = path.join(
    __dirname,
    '..',
    'artifacts',
    'contracts',
    `${contractName}.sol`,
    `${contractName}.json`
  );

  if (!fs.existsSync(artifactPath)) {
    throw new Error(`Artifact not found: ${artifactPath}`);
  }

  return JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
}

/**
 * Read contract source code
 */
function readSource(contractName) {
  const sourcePath = path.join(__dirname, '..', 'contracts', `${contractName}.sol`);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Source file not found: ${sourcePath}`);
  }

  return fs.readFileSync(sourcePath, 'utf8');
}

/**
 * Get compiler configuration from Hardhat config
 */
function getCompilerConfig() {
  const hardhatConfig = require('../hardhat.config.cjs');
  const solidity = hardhatConfig.solidity;

  if (typeof solidity === 'object' && solidity.compilers) {
    return solidity.compilers[0];
  }

  return {
    version: '0.8.20',
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      evmVersion: 'paris',
    },
  };
}

/**
 * Verify contract on Tenderly
 */
async function verifyContract(network, contractAddress, contractName) {
  console.log('\n🔍 Tenderly Contract Verification');
  console.log('================================\n');

  // Validate inputs
  if (!TENDERLY_ACCESS_TOKEN) {
    throw new Error('TENDERLY_ACCESS_TOKEN not found in .env');
  }

  if (!TENDERLY_ACCOUNT_SLUG) {
    throw new Error('TENDERLY_ACCOUNT_SLUG not found in .env');
  }

  if (!TENDERLY_PROJECT_SLUG) {
    throw new Error('TENDERLY_PROJECT_SLUG not found in .env');
  }

  const networkId = NETWORK_IDS[network];
  if (!networkId) {
    throw new Error(`Unknown network: ${network}`);
  }

  console.log(`Network: ${network} (Chain ID: ${networkId})`);
  console.log(`Contract: ${contractName}`);
  console.log(`Address: ${contractAddress}\n`);

  // Read artifact and source
  const artifact = readArtifact(contractName);
  const source = readSource(contractName);
  const compilerConfig = getCompilerConfig();

  // Prepare verification payload
  const verificationData = {
    config: {
      compiler_version: compilerConfig.version,
      optimizations_used: compilerConfig.settings.optimizer.enabled,
      optimizations_count: compilerConfig.settings.optimizer.runs,
      evm_version: compilerConfig.settings.evmVersion || 'paris',
    },
    contracts: [
      {
        contractName: contractName,
        source: source,
        sourcePath: `contracts/${contractName}.sol`,
        networks: {
          [networkId]: {
            address: contractAddress,
          },
        },
        compiler: {
          version: compilerConfig.version,
        },
      },
    ],
  };

  // Make API request
  const apiUrl = `https://api.tenderly.co/api/v1/account/${TENDERLY_ACCOUNT_SLUG}/project/${TENDERLY_PROJECT_SLUG}/contracts`;

  console.log('Sending verification request...\n');

  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(verificationData);

    const options = {
      method: 'POST',
      headers: {
        'X-Access-Key': TENDERLY_ACCESS_TOKEN,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(apiUrl, options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          console.log('✅ Contract verified successfully!\n');
          console.log('View on Tenderly Dashboard:');
          console.log(
            `https://dashboard.tenderly.co/${TENDERLY_ACCOUNT_SLUG}/${TENDERLY_PROJECT_SLUG}/contract/${networkId}/${contractAddress}\n`
          );
          resolve(JSON.parse(data));
        } else {
          console.error('❌ Verification failed\n');
          console.error(`Status: ${res.statusCode}`);
          console.error(`Response: ${data}\n`);
          reject(new Error(`Verification failed with status ${res.statusCode}`));
        }
      });
    });

    req.on('error', (error) => {
      console.error('❌ Request failed:', error.message);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Verify multiple contracts from deployment file
 */
async function verifyFromDeployment(network, deploymentFile) {
  console.log('\n🔍 Verifying contracts from deployment file');
  console.log('==========================================\n');

  const deploymentPath = path.join(__dirname, '..', 'deployments', deploymentFile);

  if (!fs.existsSync(deploymentPath)) {
    throw new Error(`Deployment file not found: ${deploymentPath}`);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));

  console.log(`Network: ${deployment.network}`);
  console.log(`Timestamp: ${deployment.timestamp}\n`);

  const contracts = [
    { name: 'AgentRegistryV2', address: deployment.contracts.AgentRegistryV2 },
    { name: 'AgentTradingPool', address: deployment.contracts.AgentTradingPool },
    { name: 'AgentCollaboration', address: deployment.contracts.AgentCollaboration },
    {
      name: 'AgentReputationGovernance',
      address: deployment.contracts.AgentReputationGovernance,
    },
  ];

  for (const contract of contracts) {
    if (contract.address) {
      try {
        await verifyContract(network, contract.address, contract.name);
        console.log('---\n');
      } catch (error) {
        console.error(`Failed to verify ${contract.name}:`, error.message);
        console.log('---\n');
      }
    }
  }

  console.log('✅ Verification process complete!\n');
}

// Main execution
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('\nUsage:');
    console.log('  Single contract:');
    console.log(
      '    node scripts/verify-on-tenderly.cjs <network> <contractAddress> <contractName>'
    );
    console.log('\n  From deployment file:');
    console.log('    node scripts/verify-on-tenderly.cjs --deployment <network> <filename>');
    console.log('\nExamples:');
    console.log(
      '    node scripts/verify-on-tenderly.cjs tenderlyOptimismSepolia 0x123... AgentRegistryV2'
    );
    console.log(
      '    node scripts/verify-on-tenderly.cjs --deployment tenderlyOptimismSepolia tenderlyOptimismSepolia-latest.json\n'
    );
    process.exit(1);
  }

  if (args[0] === '--deployment') {
    const network = args[1];
    const deploymentFile = args[2];

    verifyFromDeployment(network, deploymentFile)
      .then(() => process.exit(0))
      .catch((error) => {
        console.error('Error:', error.message);
        process.exit(1);
      });
  } else {
    const network = args[0];
    const contractAddress = args[1];
    const contractName = args[2];

    verifyContract(network, contractAddress, contractName)
      .then(() => process.exit(0))
      .catch((error) => {
        console.error('Error:', error.message);
        process.exit(1);
      });
  }
}

module.exports = { verifyContract, verifyFromDeployment }

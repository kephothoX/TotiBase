/**
 * Update .env file with deployed contract addresses
 *
 * This script reads the latest deployment file and updates the .env file
 * with the deployed contract addresses.
 *
 * Usage:
 *   node scripts/update-env-with-addresses.cjs [network]
 *   node scripts/update-env-with-addresses.cjs tenderlySepolia
 */

const fs = require('fs');
const path = require('path');

function updateEnvFile(network) {
  console.log(`\n📝 Updating .env with ${network} addresses...\n`);

  // Read deployment file
  const deploymentFile = path.join(__dirname, '..', 'deployments', `${network}-latest.json`);

  if (!fs.existsSync(deploymentFile)) {
    console.error(`❌ Deployment file not found: ${deploymentFile}`);
    console.log(`\n💡 Run deployment first: npx hardhat run scripts/deploy-to-tenderly.cjs --network ${network}\n`);
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));

  console.log(`✅ Loaded deployment from: ${deploymentFile}`);
  console.log(`📡 Network: ${deployment.network}`);
  console.log(`🔗 Chain ID: ${deployment.chainId}`);
  console.log(`📅 Timestamp: ${deployment.timestamp}`);
  console.log(`📦 Contracts: ${Object.keys(deployment.addresses).length}\n`);

  // Read .env file
  const envFile = path.join(__dirname, '..', '.env');
  let envContent = fs.readFileSync(envFile, 'utf8');

  // Update each contract address
  const updates = [];

  for (const [contractName, address] of Object.entries(deployment.addresses)) {
    // Convert contract name to env variable name
    // e.g., AgentRegistry -> VITE_AGENT_REGISTRY_ADDRESS
    const envVarName = `VITE_${contractName.replace(/([A-Z])/g, '_$1').toUpperCase().substring(1)}_ADDRESS`;

    // Check if variable exists
    const regex = new RegExp(`^${envVarName}=.*$`, 'm');

    if (regex.test(envContent)) {
      // Update existing variable
      envContent = envContent.replace(regex, `${envVarName}=${address}`);
      updates.push({ name: envVarName, address, action: 'updated' });
    } else {
      // Add new variable
      envContent += `\n${envVarName}=${address}`;
      updates.push({ name: envVarName, address, action: 'added' });
    }
  }

  // Write updated .env file
  fs.writeFileSync(envFile, envContent);

  console.log('📋 Environment Variable Updates:\n');

  for (const update of updates) {
    const icon = update.action === 'updated' ? '🔄' : '➕';
    console.log(`${icon} ${update.name}`);
    console.log(`   ${update.address}`);
  }

  console.log(`\n✅ Updated ${updates.length} environment variables in .env\n`);

  // Also create a network-specific env file
  const networkEnvFile = path.join(__dirname, '..', `.env.${network}`);
  const networkEnvContent = updates.map(u => `${u.name}=${u.address}`).join('\n');
  fs.writeFileSync(networkEnvFile, networkEnvContent);

  console.log(`💾 Network-specific env saved to: .env.${network}\n`);
}

// Get network from command line or use default
const network = process.argv[2] || 'tenderlySepolia';

updateEnvFile(network);

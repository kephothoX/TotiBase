const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying AgentRegistryV2 to", hre.network.name);
  console.log("================================================");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "ETH");
  console.log("");

  // World ID configuration
  const WORLD_ID_ADDRESSES = {
    sepolia: "0x469449f251692e0779667583026b5a1e99512157", // World ID Router on Sepolia
    mainnet: "0x163b09b4fE21177c455D850BD815B6D583732432", // World ID Router on Mainnet
    localhost: "0x0000000000000000000000000000000000000000", // Will deploy mock
  };

  const APP_ID = process.env.WORLD_ID_APP_ID || "app_staging_test";
  const ACTION_ID = "register-agent";
  const GROUP_ID = 1; // 1 = Orb verification, 0 = Device verification

  let worldIdAddress = WORLD_ID_ADDRESSES[hre.network.name];

  // Deploy MockWorldID for local testing
  if (hre.network.name === "localhost" || hre.network.name === "hardhat") {
    console.log("📦 Deploying MockWorldID for local testing...");
    const MockWorldID = await hre.ethers.getContractFactory("MockWorldID");
    const mockWorldId = await MockWorldID.deploy();
    await mockWorldId.waitForDeployment();
    worldIdAddress = await mockWorldId.getAddress();
    console.log("✅ MockWorldID deployed to:", worldIdAddress);
    console.log("");
  }

  if (!worldIdAddress || worldIdAddress === "0x0000000000000000000000000000000000000000") {
    throw new Error("World ID address not configured for network: " + hre.network.name);
  }

  console.log("🌍 World ID Configuration:");
  console.log("  - World ID Address:", worldIdAddress);
  console.log("  - App ID:", APP_ID);
  console.log("  - Action ID:", ACTION_ID);
  console.log("  - Group ID:", GROUP_ID, "(", GROUP_ID === 1 ? "Orb" : "Device", ")");
  console.log("");

  // Deploy AgentRegistryV2
  console.log("📦 Deploying AgentRegistryV2...");
  const AgentRegistryV2 = await hre.ethers.getContractFactory("AgentRegistryV2");
  const agentRegistry = await AgentRegistryV2.deploy(
    worldIdAddress,
    APP_ID,
    ACTION_ID,
    GROUP_ID
  );

  await agentRegistry.waitForDeployment();
  const registryAddress = await agentRegistry.getAddress();

  console.log("✅ AgentRegistryV2 deployed to:", registryAddress);
  console.log("");

  // Verify deployment
  console.log("🔍 Verifying deployment...");
  const worldId = await agentRegistry.worldId();
  const externalNullifier = await agentRegistry.externalNullifier();
  const groupId = await agentRegistry.groupId();
  const totalAgents = await agentRegistry.getTotalAgents();

  console.log("  - World ID:", worldId);
  console.log("  - External Nullifier:", externalNullifier.toString());
  console.log("  - Group ID:", groupId.toString());
  console.log("  - Total Agents:", totalAgents.toString());
  console.log("");

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      AgentRegistryV2: {
        address: registryAddress,
        worldId: worldId,
        appId: APP_ID,
        actionId: ACTION_ID,
        groupId: GROUP_ID.toString(),
        externalNullifier: externalNullifier.toString(),
      },
    },
  };

  console.log("💾 Deployment Info:");
  console.log(JSON.stringify(deploymentInfo, null, 2));
  console.log("");

  // Save to file
  const fs = require("fs");
  const path = require("path");
  const deploymentsDir = path.join(__dirname, "..", "deployments");

  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const filename = `agent-registry-v2-${hre.network.name}-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));

  console.log("📄 Deployment info saved to:", filepath);
  console.log("");

  // Verification instructions
  if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
    console.log("🔐 To verify on Etherscan, run:");
    console.log(`npx hardhat verify --network ${hre.network.name} ${registryAddress} "${worldIdAddress}" "${APP_ID}" "${ACTION_ID}" ${GROUP_ID}`);
    console.log("");
  }

  console.log("================================================");
  console.log("✅ Deployment Complete!");
  console.log("================================================");
  console.log("");
  console.log("📋 Next Steps:");
  console.log("1. Update .env with contract address:");
  console.log(`   VITE_AGENT_REGISTRY_ADDRESS=${registryAddress}`);
  console.log("");
  console.log("2. Update frontend to use new contract");
  console.log("");
  console.log("3. Test agent registration with World ID");
  console.log("");

  return {
    agentRegistry: registryAddress,
    worldId: worldIdAddress,
  };
}

// Execute deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });

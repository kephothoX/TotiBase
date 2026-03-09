const { expect } = require("chai");
const { ethers } = require("hardhat");

/**
 * Integration Tests for World ID Flow
 * Tests the complete flow from frontend to smart contract
 */
describe("World ID Integration Tests", function () {
  let agentRegistry;
  let mockWorldId;
  let owner;
  let user;
  let agent;

  const APP_ID = "app_staging_test";
  const ACTION_ID = "register-agent";
  const GROUP_ID = 1; // Orb verification

  beforeEach(async function () {
    [owner, user, agent] = await ethers.getSigners();

    // Deploy MockWorldID
    const MockWorldID = await ethers.getContractFactory("MockWorldID");
    mockWorldId = await MockWorldID.deploy();
    await mockWorldId.waitForDeployment();

    // Deploy AgentRegistryV2
    const AgentRegistryV2 = await ethers.getContractFactory("AgentRegistryV2");
    agentRegistry = await AgentRegistryV2.deploy(
      await mockWorldId.getAddress(),
      APP_ID,
      ACTION_ID,
      GROUP_ID
    );
    await agentRegistry.waitForDeployment();
  });

  describe("Complete Registration Flow", function () {
    it("Should complete full agent registration with World ID", async function () {
      // Simulate frontend flow
      const agentId = ethers.id("agent-001");
      const signal = user.address;
      const root = 12345;
      const nullifierHash = 67890;
      const proof = [1, 2, 3, 4, 5, 6, 7, 8];
      const metadataURI = "ipfs://QmTest123";

      // Step 1: User clicks "Verify with World ID" (frontend)
      // Step 2: IDKit widget opens and user verifies
      // Step 3: Frontend receives proof
      // Step 4: Frontend sends proof to backend
      // Step 5: Backend validates and stores (simulated here)

      // Step 6: Frontend sends transaction to smart contract
      await agentRegistry
        .connect(user)
        .registerAgent(
          agentId,
          signal,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );

      // Verify agent was registered
      const registeredAgent = await agentRegistry.getAgent(agentId);
      expect(registeredAgent.agentId).to.equal(agentId);
      expect(registeredAgent.creatorAddress).to.equal(user.address);
      expect(registeredAgent.nullifierHash).to.equal(nullifierHash);
      expect(registeredAgent.isActive).to.equal(true);
    });

    it("Should prevent duplicate registration with same nullifier", async function () {
      const agentId1 = ethers.id("agent-001");
      const agentId2 = ethers.id("agent-002");
      const signal = user.address;
      const root = 12345;
      const nullifierHash = 67890; // Same nullifier
      const proof = [1, 2, 3, 4, 5, 6, 7, 8];
      const metadataURI = "ipfs://QmTest123";

      // Register first agent
      await agentRegistry
        .connect(user)
        .registerAgent(
          agentId1,
          signal,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );

      // Try to register second agent with same nullifier
      await expect(
        agentRegistry
          .connect(user)
          .registerAgent(
            agentId2,
            signal,
            root,
            nullifierHash, // Same nullifier
            proof,
            agent.address,
            metadataURI
          )
      ).to.be.revertedWithCustomError(agentRegistry, "NullifierAlreadyUsed");
    });

    it("Should allow multiple agents from different users", async function () {
      const agentId1 = ethers.id("agent-001");
      const agentId2 = ethers.id("agent-002");
      const root = 12345;
      const nullifierHash1 = 11111;
      const nullifierHash2 = 22222;
      const proof = [1, 2, 3, 4, 5, 6, 7, 8];
      const metadataURI = "ipfs://QmTest123";

      // Register first agent
      await agentRegistry
        .connect(user)
        .registerAgent(
          agentId1,
          user.address,
          root,
          nullifierHash1,
          proof,
          agent.address,
          metadataURI
        );

      // Register second agent from different user
      await agentRegistry
        .connect(owner)
        .registerAgent(
          agentId2,
          owner.address,
          root,
          nullifierHash2,
          proof,
          agent.address,
          metadataURI
        );

      // Verify both agents exist
      const agent1 = await agentRegistry.getAgent(agentId1);
      const agent2 = await agentRegistry.getAgent(agentId2);

      expect(agent1.creatorAddress).to.equal(user.address);
      expect(agent2.creatorAddress).to.equal(owner.address);
      expect(await agentRegistry.getTotalAgents()).to.equal(2);
    });
  });

  describe("Agent Management After Registration", function () {
    let agentId;
    const nullifierHash = 67890;

    beforeEach(async function () {
      agentId = ethers.id("agent-001");
      const signal = user.address;
      const root = 12345;
      const proof = [1, 2, 3, 4, 5, 6, 7, 8];
      const metadataURI = "ipfs://QmTest123";

      await agentRegistry
        .connect(user)
        .registerAgent(
          agentId,
          signal,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );
    });

    it("Should allow creator to update metadata", async function () {
      const newMetadataURI = "ipfs://QmNewTest456";

      await agentRegistry
        .connect(user)
        .updateAgentMetadata(agentId, newMetadataURI);

      const updatedAgent = await agentRegistry.getAgent(agentId);
      expect(updatedAgent.metadataURI).to.equal(newMetadataURI);
    });

    it("Should allow creator to deactivate agent", async function () {
      await agentRegistry.connect(user).deactivateAgent(agentId);

      const deactivatedAgent = await agentRegistry.getAgent(agentId);
      expect(deactivatedAgent.isActive).to.equal(false);
    });

    it("Should track job completions", async function () {
      // Record successful job
      await agentRegistry.recordJobCompletion(agentId, true);

      let agentData = await agentRegistry.getAgent(agentId);
      expect(agentData.totalJobs).to.equal(1);
      expect(agentData.successfulJobs).to.equal(1);

      // Record failed job
      await agentRegistry.recordJobCompletion(agentId, false);

      agentData = await agentRegistry.getAgent(agentId);
      expect(agentData.totalJobs).to.equal(2);
      expect(agentData.successfulJobs).to.equal(1);

      // Check success rate
      const successRate = await agentRegistry.getSuccessRate(agentId);
      expect(successRate).to.equal(50); // 1/2 = 50%
    });

    it("Should update reputation", async function () {
      const newReputation = 75;

      await agentRegistry.updateReputation(agentId, newReputation);

      const updatedAgent = await agentRegistry.getAgent(agentId);
      expect(updatedAgent.reputation).to.equal(newReputation);
    });
  });

  describe("Query Functions", function () {
    beforeEach(async function () {
      // Register multiple agents
      const agents = [
        { id: ethers.id("agent-001"), nullifier: 11111, creator: user },
        { id: ethers.id("agent-002"), nullifier: 22222, creator: user },
        { id: ethers.id("agent-003"), nullifier: 33333, creator: owner },
      ];

      for (const agentData of agents) {
        await agentRegistry
          .connect(agentData.creator)
          .registerAgent(
            agentData.id,
            agentData.creator.address,
            12345,
            agentData.nullifier,
            [1, 2, 3, 4, 5, 6, 7, 8],
            agent.address,
            "ipfs://QmTest123"
          );
      }
    });

    it("Should get agent by World ID nullifier", async function () {
      const foundAgent = await agentRegistry.getAgentByWorldId(11111);
      expect(foundAgent.agentId).to.equal(ethers.id("agent-001"));
    });

    it("Should get agents by creator", async function () {
      const userAgents = await agentRegistry.getAgentsByCreator(user.address);
      expect(userAgents.length).to.equal(2);
    });

    it("Should get all active agents", async function () {
      const activeAgents = await agentRegistry.getActiveAgents();
      expect(activeAgents.length).to.equal(3);

      // Deactivate one
      await agentRegistry.connect(user).deactivateAgent(ethers.id("agent-001"));

      const activeAgentsAfter = await agentRegistry.getActiveAgents();
      expect(activeAgentsAfter.length).to.equal(2);
    });

    it("Should check if nullifier is used", async function () {
      expect(await agentRegistry.isWorldIdUsed(11111)).to.equal(true);
      expect(await agentRegistry.isWorldIdUsed(99999)).to.equal(false);
    });

    it("Should verify active agent", async function () {
      expect(await agentRegistry.verifyAgent(11111)).to.equal(true);

      // Deactivate and check again
      await agentRegistry.connect(user).deactivateAgent(ethers.id("agent-001"));
      expect(await agentRegistry.verifyAgent(11111)).to.equal(false);
    });
  });

  describe("Error Handling", function () {
    it("Should reject invalid agent address", async function () {
      await expect(
        agentRegistry.registerAgent(
          ethers.id("agent-001"),
          user.address,
          12345,
          67890,
          [1, 2, 3, 4, 5, 6, 7, 8],
          ethers.ZeroAddress, // Invalid
          "ipfs://QmTest123"
        )
      ).to.be.revertedWithCustomError(agentRegistry, "InvalidAddress");
    });

    it("Should reject empty metadata URI", async function () {
      await expect(
        agentRegistry.registerAgent(
          ethers.id("agent-001"),
          user.address,
          12345,
          67890,
          [1, 2, 3, 4, 5, 6, 7, 8],
          agent.address,
          "" // Empty
        )
      ).to.be.revertedWithCustomError(agentRegistry, "InvalidMetadataURI");
    });

    it("Should reject invalid reputation value", async function () {
      const agentId = ethers.id("agent-001");

      // Register agent first
      await agentRegistry.registerAgent(
        agentId,
        user.address,
        12345,
        67890,
        [1, 2, 3, 4, 5, 6, 7, 8],
        agent.address,
        "ipfs://QmTest123"
      );

      // Try to set reputation > 100
      await expect(
        agentRegistry.updateReputation(agentId, 101)
      ).to.be.revertedWithCustomError(agentRegistry, "InvalidReputation");
    });
  });

  describe("Gas Optimization", function () {
    it("Should use reasonable gas for registration", async function () {
      const tx = await agentRegistry.registerAgent(
        ethers.id("agent-001"),
        user.address,
        12345,
        67890,
        [1, 2, 3, 4, 5, 6, 7, 8],
        agent.address,
        "ipfs://QmTest123"
      );

      const receipt = await tx.wait();
      console.log("      Gas used for registration:", receipt.gasUsed.toString());

      // Should be under 700k gas (World ID verification adds overhead)
      expect(receipt.gasUsed).to.be.below(700000);
    });

    it("Should use reasonable gas for queries", async function () {
      // Register agent
      await agentRegistry.registerAgent(
        ethers.id("agent-001"),
        user.address,
        12345,
        67890,
        [1, 2, 3, 4, 5, 6, 7, 8],
        agent.address,
        "ipfs://QmTest123"
      );

      // Query should be cheap (view function)
      const agentData = await agentRegistry.getAgent(ethers.id("agent-001"));
      expect(agentData.agentId).to.equal(ethers.id("agent-001"));
    });
  });
});

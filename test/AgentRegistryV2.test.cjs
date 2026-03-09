const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AgentRegistryV2 with World ID", function () {
  let agentRegistry;
  let mockWorldId;
  let owner;
  let creator;
  let agent;

  const APP_ID = "app_staging_test";
  const ACTION_ID = "register-agent";
  const GROUP_ID = 1; // Orb verification

  beforeEach(async function () {
    [owner, creator, agent] = await ethers.getSigners();

    // Deploy mock World ID contract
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

  describe("Deployment", function () {
    it("Should set the correct World ID address", async function () {
      expect(await agentRegistry.worldId()).to.equal(
        await mockWorldId.getAddress()
      );
    });

    it("Should set the correct group ID", async function () {
      expect(await agentRegistry.groupId()).to.equal(GROUP_ID);
    });

    it("Should start with zero agents", async function () {
      expect(await agentRegistry.getTotalAgents()).to.equal(0);
    });
  });

  describe("Agent Registration", function () {
    const agentId = ethers.id("agent-001");
    const metadataURI = "ipfs://QmTest123";
    const nullifierHash = 12345;
    const root = 67890;
    const proof = [1, 2, 3, 4, 5, 6, 7, 8];

    it("Should register agent with valid World ID proof", async function () {
      await expect(
        agentRegistry
          .connect(creator)
          .registerAgent(
            agentId,
            creator.address,
            root,
            nullifierHash,
            proof,
            agent.address,
            metadataURI
          )
      )
        .to.emit(agentRegistry, "AgentRegistered")
        .withArgs(agentId, nullifierHash, creator.address, metadataURI, GROUP_ID);

      expect(await agentRegistry.getTotalAgents()).to.equal(1);
    });

    it("Should prevent duplicate agent registration", async function () {
      await agentRegistry
        .connect(creator)
        .registerAgent(
          agentId,
          creator.address,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );

      await expect(
        agentRegistry
          .connect(creator)
          .registerAgent(
            agentId,
            creator.address,
            root,
            nullifierHash + 1,
            proof,
            agent.address,
            metadataURI
          )
      ).to.be.revertedWithCustomError(agentRegistry, "AgentAlreadyExists");
    });

    it("Should prevent reuse of nullifier hash", async function () {
      await agentRegistry
        .connect(creator)
        .registerAgent(
          agentId,
          creator.address,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );

      const agentId2 = ethers.id("agent-002");

      await expect(
        agentRegistry
          .connect(creator)
          .registerAgent(
            agentId2,
            creator.address,
            root,
            nullifierHash, // Same nullifier
            proof,
            agent.address,
            metadataURI
          )
      ).to.be.revertedWithCustomError(agentRegistry, "NullifierAlreadyUsed");
    });

    it("Should reject invalid agent address", async function () {
      await expect(
        agentRegistry
          .connect(creator)
          .registerAgent(
            agentId,
            creator.address,
            root,
            nullifierHash,
            proof,
            ethers.ZeroAddress,
            metadataURI
          )
      ).to.be.revertedWithCustomError(agentRegistry, "InvalidAddress");
    });

    it("Should reject empty metadata URI", async function () {
      await expect(
        agentRegistry
          .connect(creator)
          .registerAgent(
            agentId,
            creator.address,
            root,
            nullifierHash,
            proof,
            agent.address,
            ""
          )
      ).to.be.revertedWithCustomError(agentRegistry, "InvalidMetadataURI");
    });

    it("Should store agent details correctly", async function () {
      await agentRegistry
        .connect(creator)
        .registerAgent(
          agentId,
          creator.address,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );

      const storedAgent = await agentRegistry.getAgent(agentId);

      expect(storedAgent.agentId).to.equal(agentId);
      expect(storedAgent.nullifierHash).to.equal(nullifierHash);
      expect(storedAgent.agentAddress).to.equal(agent.address);
      expect(storedAgent.creatorAddress).to.equal(creator.address);
      expect(storedAgent.metadataURI).to.equal(metadataURI);
      expect(storedAgent.isActive).to.equal(true);
      expect(storedAgent.reputation).to.equal(50);
      expect(storedAgent.totalJobs).to.equal(0);
      expect(storedAgent.successfulJobs).to.equal(0);
      expect(storedAgent.verificationLevel).to.equal(GROUP_ID);
    });
  });

  describe("Agent Management", function () {
    const agentId = ethers.id("agent-001");
    const metadataURI = "ipfs://QmTest123";
    const nullifierHash = 12345;
    const root = 67890;
    const proof = [1, 2, 3, 4, 5, 6, 7, 8];

    beforeEach(async function () {
      await agentRegistry
        .connect(creator)
        .registerAgent(
          agentId,
          creator.address,
          root,
          nullifierHash,
          proof,
          agent.address,
          metadataURI
        );
    });

    it("Should update agent metadata", async function () {
      const newMetadataURI = "ipfs://QmNewTest456";

      await expect(
        agentRegistry.connect(creator).updateAgentMetadata(agentId, newMetadataURI)
      )
        .to.emit(agentRegistry, "AgentUpdated")
        .withArgs(agentId, newMetadataURI);

      const storedAgent = await agentRegistry.getAgent(agentId);
      expect(storedAgent.metadataURI).to.equal(newMetadataURI);
    });

    it("Should prevent non-creator from updating metadata", async function () {
      const newMetadataURI = "ipfs://QmNewTest456";

      await expect(
        agentRegistry.connect(agent).updateAgentMetadata(agentId, newMetadataURI)
      ).to.be.revertedWithCustomError(agentRegistry, "Unauthorized");
    });

    it("Should deactivate agent", async function () {
      await expect(agentRegistry.connect(creator).deactivateAgent(agentId))
        .to.emit(agentRegistry, "AgentDeactivated")
        .withArgs(agentId);

      const storedAgent = await agentRegistry.getAgent(agentId);
      expect(storedAgent.isActive).to.equal(false);
    });

    it("Should reactivate agent", async function () {
      await agentRegistry.connect(creator).deactivateAgent(agentId);

      await expect(agentRegistry.connect(creator).reactivateAgent(agentId))
        .to.emit(agentRegistry, "AgentReactivated")
        .withArgs(agentId);

      const storedAgent = await agentRegistry.getAgent(agentId);
      expect(storedAgent.isActive).to.equal(true);
    });

    it("Should update reputation (owner only)", async function () {
      const newReputation = 75;

      await expect(agentRegistry.updateReputation(agentId, newReputation))
        .to.emit(agentRegistry, "ReputationUpdated")
        .withArgs(agentId, 50, newReputation);

      const storedAgent = await agentRegistry.getAgent(agentId);
      expect(storedAgent.reputation).to.equal(newReputation);
    });

    it("Should record job completion", async function () {
      await expect(agentRegistry.recordJobCompletion(agentId, true))
        .to.emit(agentRegistry, "JobCompleted")
        .withArgs(agentId, true, 1);

      const storedAgent = await agentRegistry.getAgent(agentId);
      expect(storedAgent.totalJobs).to.equal(1);
      expect(storedAgent.successfulJobs).to.equal(1);
    });

    it("Should calculate success rate correctly", async function () {
      await agentRegistry.recordJobCompletion(agentId, true);
      await agentRegistry.recordJobCompletion(agentId, true);
      await agentRegistry.recordJobCompletion(agentId, false);

      const successRate = await agentRegistry.getSuccessRate(agentId);
      expect(successRate).to.equal(66); // 2/3 = 66%
    });
  });

  describe("Query Functions", function () {
    const agentId1 = ethers.id("agent-001");
    const agentId2 = ethers.id("agent-002");
    const metadataURI = "ipfs://QmTest123";
    const nullifierHash1 = 12345;
    const nullifierHash2 = 67890;
    const root = 11111;
    const proof = [1, 2, 3, 4, 5, 6, 7, 8];

    beforeEach(async function () {
      await agentRegistry
        .connect(creator)
        .registerAgent(
          agentId1,
          creator.address,
          root,
          nullifierHash1,
          proof,
          agent.address,
          metadataURI
        );

      await agentRegistry
        .connect(creator)
        .registerAgent(
          agentId2,
          creator.address,
          root,
          nullifierHash2,
          proof,
          agent.address,
          metadataURI
        );
    });

    it("Should get agent by World ID", async function () {
      const storedAgent = await agentRegistry.getAgentByWorldId(nullifierHash1);
      expect(storedAgent.agentId).to.equal(agentId1);
    });

    it("Should get agent by address", async function () {
      const storedAgent = await agentRegistry.getAgentByAddress(agent.address);
      expect(storedAgent.agentId).to.equal(agentId1);
    });

    it("Should get agents by creator", async function () {
      const creatorAgents = await agentRegistry.getAgentsByCreator(
        creator.address
      );
      expect(creatorAgents.length).to.equal(2);
      expect(creatorAgents[0]).to.equal(agentId1);
      expect(creatorAgents[1]).to.equal(agentId2);
    });

    it("Should get active agents", async function () {
      await agentRegistry.connect(creator).deactivateAgent(agentId2);

      const activeAgents = await agentRegistry.getActiveAgents();
      expect(activeAgents.length).to.equal(1);
      expect(activeAgents[0]).to.equal(agentId1);
    });

    it("Should check if nullifier is used", async function () {
      expect(await agentRegistry.isWorldIdUsed(nullifierHash1)).to.equal(true);
      expect(await agentRegistry.isWorldIdUsed(99999)).to.equal(false);
    });

    it("Should verify active agent", async function () {
      expect(await agentRegistry.verifyAgent(nullifierHash1)).to.equal(true);

      await agentRegistry.connect(creator).deactivateAgent(agentId1);
      expect(await agentRegistry.verifyAgent(nullifierHash1)).to.equal(false);
    });
  });
});

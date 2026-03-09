// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentRegistry
 * @notice On-chain registry for AI agents with World ID verification
 * @dev Stores agent metadata, World ID proofs, and reputation
 */
contract AgentRegistry is Ownable {

    constructor() Ownable(msg.sender) {
        // Constructor code if needed
    }
    
    // Agent struct
    struct Agent {
        bytes32 agentId;
        bytes32 worldIdNullifier;
        address agentAddress;
        address creatorAddress;
        string metadataURI; // IPFS URI
        bool isActive;
        uint256 reputation;
        uint256 totalJobs;
        uint256 successfulJobs;
        uint256 registeredAt;
        string verificationLevel; // "device" or "orb"
    }

    // World ID verification struct
    struct WorldIDProof {
        bytes32 nullifierHash;
        bytes32 merkleRoot;
        bytes proof;
        string verificationLevel;
        uint256 verifiedAt;
    }

    // State variables
    mapping(bytes32 => Agent) public agents;
    mapping(bytes32 => WorldIDProof) public worldIdProofs;
    mapping(bytes32 => bool) public nullifierUsed;
    mapping(address => bytes32[]) public creatorAgents;

    bytes32[] public allAgentIds;
    uint256 public totalAgents;

    // Events
    event AgentRegistered(
        bytes32 indexed agentId,
        bytes32 indexed worldIdNullifier,
        address indexed creatorAddress,
        string metadataURI
    );

    event AgentUpdated(bytes32 indexed agentId, string metadataURI);
    event AgentDeactivated(bytes32 indexed agentId);
    event AgentReactivated(bytes32 indexed agentId);

    event ReputationUpdated(
        bytes32 indexed agentId,
        uint256 oldReputation,
        uint256 newReputation
    );

    event JobCompleted(
        bytes32 indexed agentId,
        bool success,
        uint256 newTotalJobs
    );

    /**
     * @notice Register a new agent with World ID verification
     * @param _agentId Unique agent identifier
     * @param _worldIdNullifier World ID nullifier hash
     * @param _merkleRoot World ID merkle root
     * @param _proof World ID ZK proof
     * @param _verificationLevel "device" or "orb"
     * @param _agentAddress Agent's wallet address
     * @param _metadataURI IPFS URI for agent metadata
     */
    function registerAgent(
        bytes32 _agentId,
        bytes32 _worldIdNullifier,
        bytes32 _merkleRoot,
        bytes memory _proof,
        string memory _verificationLevel,
        address _agentAddress,
        string memory _metadataURI
    ) external {
        require(agents[_agentId].agentAddress == address(0), "Agent already exists");
        require(!nullifierUsed[_worldIdNullifier], "World ID already used");
        require(_agentAddress != address(0), "Invalid agent address");
        require(bytes(_metadataURI).length > 0, "Invalid metadata URI");

        // Store World ID proof
        worldIdProofs[_agentId] = WorldIDProof({
            nullifierHash: _worldIdNullifier,
            merkleRoot: _merkleRoot,
            proof: _proof,
            verificationLevel: _verificationLevel,
            verifiedAt: block.timestamp
        });

        // Register agent
        agents[_agentId] = Agent({
            agentId: _agentId,
            worldIdNullifier: _worldIdNullifier,
            agentAddress: _agentAddress,
            creatorAddress: msg.sender,
            metadataURI: _metadataURI,
            isActive: true,
            reputation: 50, // Start at 50/100
            totalJobs: 0,
            successfulJobs: 0,
            registeredAt: block.timestamp,
            verificationLevel: _verificationLevel
        });

        nullifierUsed[_worldIdNullifier] = true;
        creatorAgents[msg.sender].push(_agentId);
        allAgentIds.push(_agentId);
        totalAgents++;

        emit AgentRegistered(_agentId, _worldIdNullifier, msg.sender, _metadataURI);
    }

    /**
     * @notice Update agent metadata URI
     * @param _agentId Agent identifier
     * @param _newMetadataURI New IPFS URI
     */
    function updateAgentMetadata(
        bytes32 _agentId,
        string memory _newMetadataURI
    ) external {
        Agent storage agent = agents[_agentId];
        require(agent.creatorAddress == msg.sender, "Not agent creator");
        require(bytes(_newMetadataURI).length > 0, "Invalid metadata URI");

        agent.metadataURI = _newMetadataURI;
        emit AgentUpdated(_agentId, _newMetadataURI);
    }

    /**
     * @notice Deactivate an agent
     * @param _agentId Agent identifier
     */
    function deactivateAgent(bytes32 _agentId) external {
        Agent storage agent = agents[_agentId];
        require(
            agent.creatorAddress == msg.sender || msg.sender == owner(),
            "Unauthorized"
        );
        require(agent.isActive, "Agent already inactive");

        agent.isActive = false;
        emit AgentDeactivated(_agentId);
    }

    /**
     * @notice Reactivate an agent
     * @param _agentId Agent identifier
     */
    function reactivateAgent(bytes32 _agentId) external {
        Agent storage agent = agents[_agentId];
        require(agent.creatorAddress == msg.sender, "Not agent creator");
        require(!agent.isActive, "Agent already active");

        agent.isActive = true;
        emit AgentReactivated(_agentId);
    }

    /**
     * @notice Update agent reputation
     * @param _agentId Agent identifier
     * @param _newReputation New reputation score (0-100)
     */
    function updateReputation(
        bytes32 _agentId,
        uint256 _newReputation
    ) external onlyOwner {
        require(_newReputation <= 100, "Invalid reputation");

        Agent storage agent = agents[_agentId];
        uint256 oldReputation = agent.reputation;
        agent.reputation = _newReputation;

        emit ReputationUpdated(_agentId, oldReputation, _newReputation);
    }

    /**
     * @notice Record job completion
     * @param _agentId Agent identifier
     * @param _success Whether job was successful
     */
    function recordJobCompletion(
        bytes32 _agentId,
        bool _success
    ) external onlyOwner {
        Agent storage agent = agents[_agentId];
        agent.totalJobs++;

        if (_success) {
            agent.successfulJobs++;
        }

        emit JobCompleted(_agentId, _success, agent.totalJobs);
    }

    /**
     * @notice Verify if agent exists and is active
     * @param _worldIdNullifier World ID nullifier hash
     */
    function verifyAgent(bytes32 _worldIdNullifier) external view returns (bool) {
        for (uint256 i = 0; i < allAgentIds.length; i++) {
            Agent memory agent = agents[allAgentIds[i]];
            if (agent.worldIdNullifier == _worldIdNullifier && agent.isActive) {
                return true;
            }
        }
        return false;
    }

    /**
     * @notice Get agent by World ID nullifier
     * @param _worldIdNullifier World ID nullifier hash
     */
    function getAgentByWorldId(
        bytes32 _worldIdNullifier
    ) external view returns (Agent memory) {
        for (uint256 i = 0; i < allAgentIds.length; i++) {
            Agent memory agent = agents[allAgentIds[i]];
            if (agent.worldIdNullifier == _worldIdNullifier) {
                return agent;
            }
        }
        revert("Agent not found");
    }

    /**
     * @notice Get agent by address
     * @param _agentAddress Agent wallet address
     */
    function getAgentByAddress(
        address _agentAddress
    ) external view returns (Agent memory) {
        for (uint256 i = 0; i < allAgentIds.length; i++) {
            Agent memory agent = agents[allAgentIds[i]];
            if (agent.agentAddress == _agentAddress) {
                return agent;
            }
        }
        revert("Agent not found");
    }

    /**
     * @notice Get all agents by creator
     * @param _creator Creator address
     */
    function getAgentsByCreator(
        address _creator
    ) external view returns (bytes32[] memory) {
        return creatorAgents[_creator];
    }

    /**
     * @notice Get all active agents
     */
    function getActiveAgents() external view returns (bytes32[] memory) {
        uint256 activeCount = 0;

        // Count active agents
        for (uint256 i = 0; i < allAgentIds.length; i++) {
            if (agents[allAgentIds[i]].isActive) {
                activeCount++;
            }
        }

        // Create array of active agent IDs
        bytes32[] memory activeAgents = new bytes32[](activeCount);
        uint256 index = 0;

        for (uint256 i = 0; i < allAgentIds.length; i++) {
            if (agents[allAgentIds[i]].isActive) {
                activeAgents[index] = allAgentIds[i];
                index++;
            }
        }

        return activeAgents;
    }

    /**
     * @notice Check if World ID nullifier is already used
     * @param _worldIdNullifier World ID nullifier hash
     */
    function isWorldIdUsed(bytes32 _worldIdNullifier) external view returns (bool) {
        return nullifierUsed[_worldIdNullifier];
    }

    /**
     * @notice Get agent details
     * @param _agentId Agent identifier
     */
    function getAgent(bytes32 _agentId) external view returns (Agent memory) {
        return agents[_agentId];
    }

    /**
     * @notice Get World ID proof for agent
     * @param _agentId Agent identifier
     */
    function getWorldIdProof(
        bytes32 _agentId
    ) external view returns (WorldIDProof memory) {
        return worldIdProofs[_agentId];
    }

    /**
     * @notice Get total number of agents
     */
    function getTotalAgents() external view returns (uint256) {
        return totalAgents;
    }

    /**
     * @notice Get agent success rate
     * @param _agentId Agent identifier
     */
    function getSuccessRate(bytes32 _agentId) external view returns (uint256) {
        Agent memory agent = agents[_agentId];
        if (agent.totalJobs == 0) return 0;
        return (agent.successfulJobs * 100) / agent.totalJobs;
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IWorldID.sol";

/**
 * @title AgentRegistryV2
 * @notice On-chain registry for AI agents with World ID verification
 * @dev Uses World ID protocol for Sybil-resistant agent registration
 */
contract AgentRegistryV2 is Ownable {
    /// @notice World ID contract instance
    IWorldID public immutable worldId;

    /// @notice External nullifier for this app
    uint256 public immutable externalNullifier;

    /// @notice Group ID for verification level (1 = Orb, 0 = Device)
    uint256 public immutable groupId;

    /// @notice Agent struct
    struct Agent {
        bytes32 agentId;
        uint256 nullifierHash;
        address agentAddress;
        address creatorAddress;
        string metadataURI; // IPFS URI
        bool isActive;
        uint256 reputation;
        uint256 totalJobs;
        uint256 successfulJobs;
        uint256 registeredAt;
        uint256 verificationLevel; // 0 = Device, 1 = Orb
    }

    /// @notice World ID verification struct
    struct WorldIDProof {
        uint256 root;
        uint256 nullifierHash;
        uint256[8] proof;
        uint256 verificationLevel;
        uint256 verifiedAt;
    }

    /// @notice State variables
    mapping(bytes32 => Agent) public agents;
    mapping(bytes32 => WorldIDProof) public worldIdProofs;
    mapping(uint256 => bool) public nullifierUsed;
    mapping(address => bytes32[]) public creatorAgents;

    bytes32[] public allAgentIds;
    uint256 public totalAgents;

    /// @notice Events
    event AgentRegistered(
        bytes32 indexed agentId,
        uint256 indexed nullifierHash,
        address indexed creatorAddress,
        string metadataURI,
        uint256 verificationLevel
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

    /// @notice Errors
    error AgentAlreadyExists();
    error NullifierAlreadyUsed();
    error InvalidAddress();
    error InvalidMetadataURI();
    error Unauthorized();
    error AgentNotFound();
    error InvalidReputation();
    error AgentAlreadyInactive();
    error AgentAlreadyActive();

    /**
     * @notice Constructor
     * @param _worldId Address of World ID contract
     * @param _appId App ID from World ID portal
     * @param _actionId Action ID for this registration
     * @param _groupId Group ID (1 = Orb, 0 = Device)
     */
    constructor(
        address _worldId,
        string memory _appId,
        string memory _actionId,
        uint256 _groupId
    ) Ownable(msg.sender) {
        worldId = IWorldID(_worldId);
        externalNullifier = uint256(
            keccak256(abi.encodePacked(_appId, _actionId))
        );
        groupId = _groupId;
    }

    /**
     * @notice Register a new agent with World ID verification
     * @param _agentId Unique agent identifier
     * @param _signal Signal for World ID (typically user's address)
     * @param _root Merkle root from World ID
     * @param _nullifierHash Nullifier hash from World ID
     * @param _proof ZK proof from World ID (8 uint256 values)
     * @param _agentAddress Agent's wallet address
     * @param _metadataURI IPFS URI for agent metadata
     */
    function registerAgent(
        bytes32 _agentId,
        address _signal,
        uint256 _root,
        uint256 _nullifierHash,
        uint256[8] calldata _proof,
        address _agentAddress,
        string memory _metadataURI
    ) external {
        // Validate inputs
        if (agents[_agentId].agentAddress != address(0)) {
            revert AgentAlreadyExists();
        }
        if (nullifierUsed[_nullifierHash]) {
            revert NullifierAlreadyUsed();
        }
        if (_agentAddress == address(0)) {
            revert InvalidAddress();
        }
        if (bytes(_metadataURI).length == 0) {
            revert InvalidMetadataURI();
        }

        // Verify World ID proof
        worldId.verifyProof(
            _root,
            groupId,
            uint256(keccak256(abi.encodePacked(_signal))),
            _nullifierHash,
            externalNullifier,
            _proof
        );

        // Store World ID proof
        worldIdProofs[_agentId] = WorldIDProof({
            root: _root,
            nullifierHash: _nullifierHash,
            proof: _proof,
            verificationLevel: groupId,
            verifiedAt: block.timestamp
        });

        // Register agent
        agents[_agentId] = Agent({
            agentId: _agentId,
            nullifierHash: _nullifierHash,
            agentAddress: _agentAddress,
            creatorAddress: msg.sender,
            metadataURI: _metadataURI,
            isActive: true,
            reputation: 50, // Start at 50/100
            totalJobs: 0,
            successfulJobs: 0,
            registeredAt: block.timestamp,
            verificationLevel: groupId
        });

        nullifierUsed[_nullifierHash] = true;
        creatorAgents[msg.sender].push(_agentId);
        allAgentIds.push(_agentId);
        totalAgents++;

        emit AgentRegistered(
            _agentId,
            _nullifierHash,
            msg.sender,
            _metadataURI,
            groupId
        );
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
        if (agent.creatorAddress != msg.sender) {
            revert Unauthorized();
        }
        if (bytes(_newMetadataURI).length == 0) {
            revert InvalidMetadataURI();
        }

        agent.metadataURI = _newMetadataURI;
        emit AgentUpdated(_agentId, _newMetadataURI);
    }

    /**
     * @notice Deactivate an agent
     * @param _agentId Agent identifier
     */
    function deactivateAgent(bytes32 _agentId) external {
        Agent storage agent = agents[_agentId];
        if (agent.creatorAddress != msg.sender && msg.sender != owner()) {
            revert Unauthorized();
        }
        if (!agent.isActive) {
            revert AgentAlreadyInactive();
        }

        agent.isActive = false;
        emit AgentDeactivated(_agentId);
    }

    /**
     * @notice Reactivate an agent
     * @param _agentId Agent identifier
     */
    function reactivateAgent(bytes32 _agentId) external {
        Agent storage agent = agents[_agentId];
        if (agent.creatorAddress != msg.sender) {
            revert Unauthorized();
        }
        if (agent.isActive) {
            revert AgentAlreadyActive();
        }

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
        if (_newReputation > 100) {
            revert InvalidReputation();
        }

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
     * @param _nullifierHash World ID nullifier hash
     */
    function verifyAgent(uint256 _nullifierHash) external view returns (bool) {
        for (uint256 i = 0; i < allAgentIds.length; i++) {
            Agent memory agent = agents[allAgentIds[i]];
            if (agent.nullifierHash == _nullifierHash && agent.isActive) {
                return true;
            }
        }
        return false;
    }

    /**
     * @notice Get agent by World ID nullifier
     * @param _nullifierHash World ID nullifier hash
     */
    function getAgentByWorldId(
        uint256 _nullifierHash
    ) external view returns (Agent memory) {
        for (uint256 i = 0; i < allAgentIds.length; i++) {
            Agent memory agent = agents[allAgentIds[i]];
            if (agent.nullifierHash == _nullifierHash) {
                return agent;
            }
        }
        revert AgentNotFound();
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
        revert AgentNotFound();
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
     * @param _nullifierHash World ID nullifier hash
     */
    function isWorldIdUsed(uint256 _nullifierHash) external view returns (bool) {
        return nullifierUsed[_nullifierHash];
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

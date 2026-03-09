// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title WorldIDAgentVerifier
 * @notice On-chain World ID verification for AI agents using World ID 4.0
 * @dev Integrates with WorldIDVerifier.sol for uniqueness proofs
 */

interface IWorldIDVerifier {
    function verify(
        uint256 nullifier,
        uint256 action,
        uint64 rpId,
        uint256 nonce,
        uint256 signalHash,
        uint64 expiresAtMin,
        uint64 issuerSchemaId,
        uint256 credentialGenesisIssuedAtMin,
        uint256[5] calldata zeroKnowledgeProof
    ) external view;
}

contract WorldIDAgentVerifier {
    // ==================== STATE VARIABLES ====================

    IWorldIDVerifier public immutable worldIdVerifier;

    // Mapping: nullifier => agent ID (ensures one World ID per agent)
    mapping(uint256 => string) public nullifierToAgent;

    // Mapping: agent ID => nullifier (reverse lookup)
    mapping(string => uint256) public agentToNullifier;

    // Mapping: agent ID => verification timestamp
    mapping(string => uint256) public agentVerifiedAt;

    // Mapping: agent ID => verification level
    mapping(string => string) public agentVerificationLevel;

    // Mapping: nullifier => revoked status
    mapping(uint256 => bool) public revokedNullifiers;

    // Owner for admin functions
    address public owner;

    // ==================== EVENTS ====================

    event AgentVerified(
        string indexed agentId,
        uint256 indexed nullifier,
        string verificationLevel,
        uint256 timestamp
    );

    event AgentRevoked(
        string indexed agentId,
        uint256 indexed nullifier,
        string reason,
        uint256 timestamp
    );

    event VerificationChecked(
        string indexed agentId,
        address indexed checker,
        bool isValid,
        uint256 timestamp
    );

    // ==================== ERRORS ====================

    error InvalidNullifier();
    error AgentAlreadyVerified();
    error NullifierAlreadyUsed();
    error AgentNotVerified();
    error NullifierRevoked();
    error Unauthorized();
    error InvalidProof();

    // ==================== CONSTRUCTOR ====================

    constructor(IWorldIDVerifier _worldIdVerifier) {
        worldIdVerifier = _worldIdVerifier;
        owner = msg.sender;
    }

    // ==================== MODIFIERS ====================

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    // ==================== CORE FUNCTIONS ====================

    /**
     * @notice Verify and register an agent with World ID
     * @param agentId Unique identifier for the agent
     * @param nullifier World ID nullifier (unique per human)
     * @param action Action identifier (hashed)
     * @param rpId Relying Party ID
     * @param nonce Nonce from RP context
     * @param signalHash Hash of the signal (agent metadata)
     * @param expiresAtMin Minimum expiration timestamp
     * @param issuerSchemaId Schema ID from issuer
     * @param credentialGenesisIssuedAtMin Credential genesis timestamp
     * @param proof Zero-knowledge proof (5 uint256 values)
     * @param verificationLevel Verification level (e.g., "orb", "device")
     */
    function verifyAndRegisterAgent(
        string calldata agentId,
        uint256 nullifier,
        uint256 action,
        uint64 rpId,
        uint256 nonce,
        uint256 signalHash,
        uint64 expiresAtMin,
        uint64 issuerSchemaId,
        uint256 credentialGenesisIssuedAtMin,
        uint256[5] calldata proof,
        string calldata verificationLevel
    ) external {
        // Check if nullifier is revoked
        if (revokedNullifiers[nullifier]) revert NullifierRevoked();

        // Check if nullifier already used
        if (bytes(nullifierToAgent[nullifier]).length > 0) {
            revert NullifierAlreadyUsed();
        }

        // Check if agent already verified
        if (agentToNullifier[agentId] != 0) {
            revert AgentAlreadyVerified();
        }

        // Verify World ID proof on-chain
        try worldIdVerifier.verify(
            nullifier,
            action,
            rpId,
            nonce,
            signalHash,
            expiresAtMin,
            issuerSchemaId,
            credentialGenesisIssuedAtMin,
            proof
        ) {
            // Proof verified successfully
            nullifierToAgent[nullifier] = agentId;
            agentToNullifier[agentId] = nullifier;
            agentVerifiedAt[agentId] = block.timestamp;
            agentVerificationLevel[agentId] = verificationLevel;

            emit AgentVerified(agentId, nullifier, verificationLevel, block.timestamp);
        } catch {
            revert InvalidProof();
        }
    }

    /**
     * @notice Check if an agent is verified
     * @param agentId Agent identifier
     * @return isVerified True if agent has valid World ID
     * @return nullifier Agent's World ID nullifier
     * @return verifiedAt Timestamp of verification
     * @return level Verification level
     */
    function checkAgentVerification(string calldata agentId)
        external
        returns (
            bool isVerified,
            uint256 nullifier,
            uint256 verifiedAt,
            string memory level
        )
    {
        nullifier = agentToNullifier[agentId];

        if (nullifier == 0) {
            emit VerificationChecked(agentId, msg.sender, false, block.timestamp);
            return (false, 0, 0, "");
        }

        // Check if revoked
        if (revokedNullifiers[nullifier]) {
            emit VerificationChecked(agentId, msg.sender, false, block.timestamp);
            return (false, nullifier, 0, "");
        }

        verifiedAt = agentVerifiedAt[agentId];
        level = agentVerificationLevel[agentId];

        emit VerificationChecked(agentId, msg.sender, true, block.timestamp);
        return (true, nullifier, verifiedAt, level);
    }

    /**
     * @notice Revoke an agent's World ID (admin only)
     * @param agentId Agent to revoke
     * @param reason Reason for revocation
     */
    function revokeAgent(string calldata agentId, string calldata reason)
        external
        onlyOwner
    {
        uint256 nullifier = agentToNullifier[agentId];
        if (nullifier == 0) revert AgentNotVerified();

        revokedNullifiers[nullifier] = true;

        emit AgentRevoked(agentId, nullifier, reason, block.timestamp);
    }

    /**
     * @notice Get agent ID from nullifier
     * @param nullifier World ID nullifier
     * @return agentId Associated agent ID
     */
    function getAgentByNullifier(uint256 nullifier)
        external
        view
        returns (string memory agentId)
    {
        return nullifierToAgent[nullifier];
    }

    /**
     * @notice Check if nullifier is revoked
     * @param nullifier World ID nullifier
     * @return isRevoked True if revoked
     */
    function isNullifierRevoked(uint256 nullifier)
        external
        view
        returns (bool isRevoked)
    {
        return revokedNullifiers[nullifier];
    }

    /**
     * @notice Transfer ownership
     * @param newOwner New owner address
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }
}

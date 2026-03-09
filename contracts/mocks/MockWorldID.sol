// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MockWorldID
 * @notice Mock World ID contract for testing
 * @dev Simulates World ID verification without actual ZK proof verification
 */
contract MockWorldID {
    /// @notice Mapping to track which proofs should fail
    mapping(uint256 => bool) public shouldFail;

    /// @notice Event emitted when verification is called
    event VerificationCalled(
        uint256 root,
        uint256 groupId,
        uint256 signalHash,
        uint256 nullifierHash,
        uint256 externalNullifierHash
    );

    /**
     * @notice Set whether a nullifier should fail verification
     * @param nullifierHash The nullifier hash
     * @param _shouldFail Whether it should fail
     */
    function setShouldFail(uint256 nullifierHash, bool _shouldFail) external {
        shouldFail[nullifierHash] = _shouldFail;
    }

    /**
     * @notice Mock verify proof function
     * @param root The root of the Merkle tree
     * @param groupId The group ID (1 for Orb, 0 for Device)
     * @param signalHash The signal hash
     * @param nullifierHash The nullifier hash
     * @param externalNullifierHash The external nullifier hash
     * @param proof The ZK proof (8 uint256 values)
     */
    function verifyProof(
        uint256 root,
        uint256 groupId,
        uint256 signalHash,
        uint256 nullifierHash,
        uint256 externalNullifierHash,
        uint256[8] calldata proof
    ) external {
        // Revert if marked to fail
        require(!shouldFail[nullifierHash], "MockWorldID: Verification failed");

        // In a real implementation, this would verify the ZK proof
        // For testing, we just check that all parameters are provided
        require(root > 0, "MockWorldID: Invalid root");
        require(signalHash > 0, "MockWorldID: Invalid signal");
        require(nullifierHash > 0, "MockWorldID: Invalid nullifier");
        require(externalNullifierHash > 0, "MockWorldID: Invalid external nullifier");
        require(proof.length == 8, "MockWorldID: Invalid proof length");

        // Emit event for testing
        emit VerificationCalled(
            root,
            groupId,
            signalHash,
            nullifierHash,
            externalNullifierHash
        );
    }
}

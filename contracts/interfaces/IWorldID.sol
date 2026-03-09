// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IWorldID
 * @notice Interface for World ID verification
 * @dev Based on World ID protocol
 */
interface IWorldID {
    /**
     * @notice Verify a World ID proof
     * @param root The root of the Merkle tree
     * @param groupId The group ID (1 for Orb, 0 for Device)
     * @param signalHash The signal hash (keccak256 of the signal)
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
    ) external;
}

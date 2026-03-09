// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title BalanceVerifier
 * @notice Records balance verifications from Chainlink CRE workflows
 * @dev Used by balance-checker workflow to store on-chain verification records
 */
contract BalanceVerifier is Ownable, ReentrancyGuard {

    // Verification record
    struct BalanceVerification {
        address wallet;
        string actionType;
        uint256 balance;
        uint256 requiredBalance;
        bytes32 workflowId;
        uint256 timestamp;
        bool verified;
    }

    // Mapping: workflowId => verification
    mapping(bytes32 => BalanceVerification) public verifications;

    // Mapping: wallet => workflowIds
    mapping(address => bytes32[]) public walletVerifications;

    // Mapping: actionType => minimum balance required
    mapping(string => uint256) public balanceRequirements;

    // Authorized CRE workflow addresses
    mapping(address => bool) public authorizedWorkflows;

    // Events
    event BalanceVerified(
        address indexed wallet,
        string actionType,
        uint256 balance,
        uint256 requiredBalance,
        bytes32 indexed workflowId,
        bool verified
    );

    event RequirementUpdated(
        string actionType,
        uint256 oldRequirement,
        uint256 newRequirement
    );

    event WorkflowAuthorized(address indexed workflow, bool authorized);

    constructor() {
        // Set initial balance requirements (in wei)
        balanceRequirements["create_agent"] = 0.01 ether;
        balanceRequirements["hire_agent"] = 0.005 ether;
        balanceRequirements["verify_wallet"] = 0.001 ether;
    }

    /**
     * @notice Record a balance verification
     * @param wallet Wallet address that was verified
     * @param actionType Type of action (create_agent, hire_agent, etc.)
     * @param balance Current wallet balance
     * @param requiredBalance Required balance for action
     * @param workflowId Chainlink CRE workflow execution ID
     */
    function recordVerification(
        address wallet,
        string memory actionType,
        uint256 balance,
        uint256 requiredBalance,
        bytes32 workflowId
    ) external nonReentrant {
        require(authorizedWorkflows[msg.sender], "Not authorized");
        require(wallet != address(0), "Invalid wallet");
        require(workflowId != bytes32(0), "Invalid workflow ID");

        bool verified = balance >= requiredBalance;

        verifications[workflowId] = BalanceVerification({
            wallet: wallet,
            actionType: actionType,
            balance: balance,
            requiredBalance: requiredBalance,
            workflowId: workflowId,
            timestamp: block.timestamp,
            verified: verified
        });

        walletVerifications[wallet].push(workflowId);

        emit BalanceVerified(
            wallet,
            actionType,
            balance,
            requiredBalance,
            workflowId,
            verified
        );
    }

    /**
     * @notice Get verification by workflow ID
     * @param workflowId Workflow execution ID
     * @return Verification record
     */
    function getVerification(bytes32 workflowId)
        external
        view
        returns (BalanceVerification memory)
    {
        return verifications[workflowId];
    }

    /**
     * @notice Get all verifications for a wallet
     * @param wallet Wallet address
     * @return Array of workflow IDs
     */
    function getWalletVerifications(address wallet)
        external
        view
        returns (bytes32[] memory)
    {
        return walletVerifications[wallet];
    }

    /**
     * @notice Check if wallet has sufficient balance for action
     * @param wallet Wallet address
     * @param actionType Action type
     * @return Whether balance is sufficient
     */
    function hasSufficientBalance(address wallet, string memory actionType)
        external
        view
        returns (bool)
    {
        uint256 required = balanceRequirements[actionType];
        return wallet.balance >= required;
    }

    /**
     * @notice Update balance requirement for an action
     * @param actionType Action type
     * @param newRequirement New minimum balance required (in wei)
     */
    function updateRequirement(string memory actionType, uint256 newRequirement)
        external
        onlyOwner
    {
        uint256 oldRequirement = balanceRequirements[actionType];
        balanceRequirements[actionType] = newRequirement;

        emit RequirementUpdated(actionType, oldRequirement, newRequirement);
    }

    /**
     * @notice Authorize or deauthorize a CRE workflow
     * @param workflow Workflow address
     * @param authorized Whether to authorize
     */
    function setWorkflowAuthorization(address workflow, bool authorized)
        external
        onlyOwner
    {
        authorizedWorkflows[workflow] = authorized;
        emit WorkflowAuthorized(workflow, authorized);
    }

    /**
     * @notice Get balance requirement for action
     * @param actionType Action type
     * @return Required balance in wei
     */
    function getRequirement(string memory actionType)
        external
        view
        returns (uint256)
    {
        return balanceRequirements[actionType];
    }
}

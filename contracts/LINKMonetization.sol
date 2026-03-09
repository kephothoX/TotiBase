// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@chainlink/contracts/src/v0.8/shared/interfaces/LinkTokenInterface.sol";

/**
 * @title LINKMonetization
 * @notice Handles all LINK token-based monetization for TotiBase
 * @dev Implements subscription tiers, pay-per-use, and revenue sharing
 */
contract LINKMonetization {
    LinkTokenInterface public immutable linkToken;

    address public owner;
    address public treasury;

    // Subscription tiers (prices in LINK wei - 1 LINK = 1e18)
    uint256 public constant TIER_FREE = 0;
    uint256 public constant TIER_STARTER = 10 * 1e18;      // 10 LINK/month
    uint256 public constant TIER_PRO = 50 * 1e18;          // 50 LINK/month
    uint256 public constant TIER_ENTERPRISE = 200 * 1e18;  // 200 LINK/month

    // Pay-per-use pricing (in LINK wei)
    uint256 public agentDeploymentFee = 1 * 1e18;          // 1 LINK per deployment
    uint256 public crossChainMessageFee = 0.5 * 1e18;      // 0.5 LINK per CCIP message
    uint256 public aiExecutionFee = 0.2 * 1e18;            // 0.2 LINK per AI execution
    uint256 public arbitrageScanFee = 0.3 * 1e18;          // 0.3 LINK per scan
    uint256 public worldIdVerificationFee = 0.1 * 1e18;    // 0.1 LINK per verification

    // Revenue sharing percentages (basis points: 10000 = 100%)
    uint256 public platformFee = 500;        // 5%
    uint256 public agentCreatorFee = 8500;   // 85%
    uint256 public operationsFee = 1000;     // 10%

    // Subscription tracking
    struct Subscription {
        uint256 tier;
        uint256 expiresAt;
        uint256 usageCount;
        bool active;
    }

    mapping(address => Subscription) public subscriptions;

    // Agent creator earnings
    mapping(address => uint256) public creatorEarnings;
    mapping(string => address) public agentCreators; // agentId => creator

    // Usage limits per tier
    mapping(uint256 => uint256) public tierLimits;

    // Events
    event SubscriptionPurchased(address indexed user, uint256 tier, uint256 expiresAt);
    event SubscriptionRenewed(address indexed user, uint256 tier, uint256 expiresAt);
    event PayPerUseCharged(address indexed user, string operation, uint256 amount);
    event RevenueDistributed(address indexed creator, uint256 amount);
    event CreatorRegistered(string agentId, address creator);
    event FeesUpdated(string feeType, uint256 newAmount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor(address _linkToken, address _treasury) {
        linkToken = LinkTokenInterface(_linkToken);
        owner = msg.sender;
        treasury = _treasury;

        // Set tier limits (operations per month)
        tierLimits[TIER_FREE] = 10;
        tierLimits[TIER_STARTER] = 100;
        tierLimits[TIER_PRO] = 1000;
        tierLimits[TIER_ENTERPRISE] = type(uint256).max;
    }

    /**
     * @notice Purchase a subscription tier
     * @param tier The tier to purchase (TIER_STARTER, TIER_PRO, or TIER_ENTERPRISE)
     */
    function purchaseSubscription(uint256 tier) external {
        require(tier > TIER_FREE, "Cannot purchase free tier");
        require(tier <= TIER_ENTERPRISE, "Invalid tier");

        uint256 price = tier;
        require(
            linkToken.transferFrom(msg.sender, treasury, price),
            "LINK transfer failed"
        );

        uint256 expiresAt = block.timestamp + 30 days;

        subscriptions[msg.sender] = Subscription({
            tier: tier,
            expiresAt: expiresAt,
            usageCount: 0,
            active: true
        });

        emit SubscriptionPurchased(msg.sender, tier, expiresAt);
    }

    /**
     * @notice Renew an existing subscription
     */
    function renewSubscription() external {
        Subscription storage sub = subscriptions[msg.sender];
        require(sub.tier > TIER_FREE, "No subscription to renew");

        uint256 price = sub.tier;
        require(
            linkToken.transferFrom(msg.sender, treasury, price),
            "LINK transfer failed"
        );

        // Extend from current expiry or now, whichever is later
        uint256 baseTime = sub.expiresAt > block.timestamp ? sub.expiresAt : block.timestamp;
        sub.expiresAt = baseTime + 30 days;
        sub.active = true;
        sub.usageCount = 0; // Reset usage counter

        emit SubscriptionRenewed(msg.sender, sub.tier, sub.expiresAt);
    }

    /**
     * @notice Charge for agent deployment
     * @param user The user deploying the agent
     * @param agentId The ID of the agent being deployed
     * @param creator The creator of the agent (for revenue sharing)
     */
    function chargeAgentDeployment(
        address user,
        string calldata agentId,
        address creator
    ) external onlyOwner returns (bool) {
        if (!_checkUsageLimit(user)) {
            return false;
        }

        uint256 fee = agentDeploymentFee;

        // Distribute revenue
        _distributeRevenue(user, creator, fee);

        // Register creator
        if (agentCreators[agentId] == address(0)) {
            agentCreators[agentId] = creator;
            emit CreatorRegistered(agentId, creator);
        }

        emit PayPerUseCharged(user, "agent_deployment", fee);
        return true;
    }

    /**
     * @notice Charge for cross-chain message
     */
    function chargeCrossChainMessage(address user) external onlyOwner returns (bool) {
        if (!_checkUsageLimit(user)) {
            return false;
        }

        uint256 fee = crossChainMessageFee;
        require(
            linkToken.transferFrom(user, treasury, fee),
            "LINK transfer failed"
        );

        emit PayPerUseCharged(user, "cross_chain_message", fee);
        return true;
    }

    /**
     * @notice Charge for AI execution
     */
    function chargeAIExecution(
        address user,
        string calldata agentId
    ) external onlyOwner returns (bool) {
        if (!_checkUsageLimit(user)) {
            return false;
        }

        address creator = agentCreators[agentId];
        uint256 fee = aiExecutionFee;

        _distributeRevenue(user, creator, fee);

        emit PayPerUseCharged(user, "ai_execution", fee);
        return true;
    }

    /**
     * @notice Charge for arbitrage scan
     */
    function chargeArbitrageScan(address user) external onlyOwner returns (bool) {
        if (!_checkUsageLimit(user)) {
            return false;
        }

        uint256 fee = arbitrageScanFee;
        require(
            linkToken.transferFrom(user, treasury, fee),
            "LINK transfer failed"
        );

        emit PayPerUseCharged(user, "arbitrage_scan", fee);
        return true;
    }

    /**
     * @notice Charge for World ID verification
     */
    function chargeWorldIdVerification(address user) external onlyOwner returns (bool) {
        if (!_checkUsageLimit(user)) {
            return false;
        }

        uint256 fee = worldIdVerificationFee;
        require(
            linkToken.transferFrom(user, treasury, fee),
            "LINK transfer failed"
        );

        emit PayPerUseCharged(user, "world_id_verification", fee);
        return true;
    }

    /**
     * @notice Distribute revenue between platform, creator, and operations
     */
    function _distributeRevenue(
        address user,
        address creator,
        uint256 totalAmount
    ) internal {
        // Calculate shares
        uint256 platformShare = (totalAmount * platformFee) / 10000;
        uint256 creatorShare = (totalAmount * agentCreatorFee) / 10000;
        uint256 operationsShare = (totalAmount * operationsFee) / 10000;

        // Transfer from user
        require(
            linkToken.transferFrom(user, treasury, platformShare + operationsShare),
            "Platform transfer failed"
        );

        // Transfer to creator (if exists)
        if (creator != address(0)) {
            require(
                linkToken.transferFrom(user, address(this), creatorShare),
                "Creator transfer failed"
            );
            creatorEarnings[creator] += creatorShare;
            emit RevenueDistributed(creator, creatorShare);
        } else {
            // If no creator, add to platform
            require(
                linkToken.transferFrom(user, treasury, creatorShare),
                "Fallback transfer failed"
            );
        }
    }

    /**
     * @notice Check if user has usage remaining
     */
    function _checkUsageLimit(address user) internal returns (bool) {
        Subscription storage sub = subscriptions[user];

        // Check if subscription is active
        if (sub.expiresAt < block.timestamp) {
            sub.active = false;
        }

        // Get tier (default to free)
        uint256 tier = sub.active ? sub.tier : TIER_FREE;
        uint256 limit = tierLimits[tier];

        // Check usage
        if (sub.usageCount >= limit) {
            return false;
        }

        sub.usageCount++;
        return true;
    }

    /**
     * @notice Withdraw creator earnings
     */
    function withdrawCreatorEarnings() external {
        uint256 amount = creatorEarnings[msg.sender];
        require(amount > 0, "No earnings to withdraw");

        creatorEarnings[msg.sender] = 0;
        require(linkToken.transfer(msg.sender, amount), "Transfer failed");
    }

    /**
     * @notice Get subscription info for a user
     */
    function getSubscription(address user) external view returns (
        uint256 tier,
        uint256 expiresAt,
        uint256 usageCount,
        uint256 usageLimit,
        bool active
    ) {
        Subscription memory sub = subscriptions[user];
        uint256 currentTier = sub.active && sub.expiresAt >= block.timestamp ? sub.tier : TIER_FREE;

        return (
            currentTier,
            sub.expiresAt,
            sub.usageCount,
            tierLimits[currentTier],
            sub.active && sub.expiresAt >= block.timestamp
        );
    }

    /**
     * @notice Update fees (owner only)
     */
    function updateFee(string calldata feeType, uint256 newAmount) external onlyOwner {
        if (keccak256(bytes(feeType)) == keccak256(bytes("deployment"))) {
            agentDeploymentFee = newAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("ccip"))) {
            crossChainMessageFee = newAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("ai"))) {
            aiExecutionFee = newAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("arbitrage"))) {
            arbitrageScanFee = newAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("worldid"))) {
            worldIdVerificationFee = newAmount;
        }

        emit FeesUpdated(feeType, newAmount);
    }

    /**
     * @notice Update revenue sharing percentages (owner only)
     */
    function updateRevenueSharing(
        uint256 _platformFee,
        uint256 _creatorFee,
        uint256 _operationsFee
    ) external onlyOwner {
        require(_platformFee + _creatorFee + _operationsFee == 10000, "Must sum to 100%");

        platformFee = _platformFee;
        agentCreatorFee = _creatorFee;
        operationsFee = _operationsFee;
    }

    /**
     * @notice Update tier limits (owner only)
     */
    function updateTierLimit(uint256 tier, uint256 limit) external onlyOwner {
        tierLimits[tier] = limit;
    }

    /**
     * @notice Transfer ownership
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }

    /**
     * @notice Update treasury address
     */
    function updateTreasury(address newTreasury) external onlyOwner {
        require(newTreasury != address(0), "Invalid address");
        treasury = newTreasury;
    }
}

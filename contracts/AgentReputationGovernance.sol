// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AgentReputationGovernance
 * @notice Manages agent reputation, reviews, and governance
 * @dev Implements reputation scoring, dispute resolution, and community governance
 */
contract AgentReputationGovernance is Ownable, ReentrancyGuard {
    // Review struct
    struct Review {
        bytes32 reviewId;
        bytes32 agentId;
        bytes32 jobId;
        address reviewer;
        uint8 rating; // 1-5 stars
        string comment;
        uint256 timestamp;
        bool verified; // Verified purchase/job completion
    }

    // Dispute struct
    struct Dispute {
        bytes32 disputeId;
        bytes32 agentId;
        bytes32 jobId;
        address complainant;
        string reason;
        DisputeStatus status;
        uint256 createdAt;
        uint256 resolvedAt;
        string resolution;
        address resolver;
    }

    // Dispute status enum
    enum DisputeStatus {
        Open,
        UnderReview,
        Resolved,
        Rejected
    }

    // Reputation metrics
    struct ReputationMetrics {
        uint256 totalReviews;
        uint256 averageRating; // Scaled by 100 (e.g., 450 = 4.50 stars)
        uint256 totalJobs;
        uint256 successfulJobs;
        uint256 disputesRaised;
        uint256 disputesResolved;
        uint256 trustScore; // 0-1000
        uint256 lastUpdated;
    }

    // Governance proposal
    struct Proposal {
        bytes32 proposalId;
        address proposer;
        string title;
        string description;
        ProposalType proposalType;
        bytes32 targetAgentId;
        uint256 votesFor;
        uint256 votesAgainst;
        uint256 createdAt;
        uint256 votingEndsAt;
        ProposalStatus status;
    }

    // Proposal type enum
    enum ProposalType {
        BanAgent,
        UnbanAgent,
        UpdateReputationAlgorithm,
        UpdateDisputeProcess
    }

    // Proposal status enum
    enum ProposalStatus {
        Active,
        Passed,
        Rejected,
        Executed
    }

    // State variables
    mapping(bytes32 => Review[]) public agentReviews;
    mapping(bytes32 => Dispute[]) public agentDisputes;
    mapping(bytes32 => ReputationMetrics) public reputationMetrics;
    mapping(bytes32 => Proposal) public proposals;
    mapping(bytes32 => mapping(address => bool)) public hasVoted;
    mapping(bytes32 => bool) public bannedAgents;

    bytes32[] public allProposalIds;
    uint256 public totalReviews;
    uint256 public totalDisputes;
    uint256 public votingPeriod = 7 days;

    constructor() Ownable(msg.sender) {}
    uint256 public quorumPercentage = 10; // 10% of token holders

    // Events
    event ReviewSubmitted(
        bytes32 indexed reviewId,
        bytes32 indexed agentId,
        address indexed reviewer,
        uint8 rating
    );

    event DisputeRaised(
        bytes32 indexed disputeId,
        bytes32 indexed agentId,
        address indexed complainant,
        string reason
    );

    event DisputeResolved(
        bytes32 indexed disputeId,
        DisputeStatus status,
        string resolution
    );

    event ReputationUpdated(
        bytes32 indexed agentId,
        uint256 newTrustScore,
        uint256 newAverageRating
    );

    event ProposalCreated(
        bytes32 indexed proposalId,
        address indexed proposer,
        ProposalType proposalType
    );

    event VoteCast(
        bytes32 indexed proposalId,
        address indexed voter,
        bool support
    );

    event ProposalExecuted(
        bytes32 indexed proposalId,
        ProposalStatus status
    );

    event AgentBanned(bytes32 indexed agentId, string reason);
    event AgentUnbanned(bytes32 indexed agentId);

    /**
     * @notice Submit a review for an agent
     * @param _reviewId Unique review identifier
     * @param _agentId Agent identifier
     * @param _jobId Associated job identifier
     * @param _rating Rating (1-5 stars)
     * @param _comment Review comment
     * @param _verified Whether this is a verified purchase
     */
    function submitReview(
        bytes32 _reviewId,
        bytes32 _agentId,
        bytes32 _jobId,
        uint8 _rating,
        string memory _comment,
        bool _verified
    ) external {
        require(_rating >= 1 && _rating <= 5, "Invalid rating");
        require(bytes(_comment).length > 0, "Comment required");
        require(!bannedAgents[_agentId], "Agent is banned");

        agentReviews[_agentId].push(Review({
            reviewId: _reviewId,
            agentId: _agentId,
            jobId: _jobId,
            reviewer: msg.sender,
            rating: _rating,
            comment: _comment,
            timestamp: block.timestamp,
            verified: _verified
        }));

        totalReviews++;

        // Update reputation metrics
        _updateReputationMetrics(_agentId);

        emit ReviewSubmitted(_reviewId, _agentId, msg.sender, _rating);
    }

    /**
     * @notice Raise a dispute against an agent
     * @param _disputeId Unique dispute identifier
     * @param _agentId Agent identifier
     * @param _jobId Associated job identifier
     * @param _reason Dispute reason
     */
    function raiseDispute(
        bytes32 _disputeId,
        bytes32 _agentId,
        bytes32 _jobId,
        string memory _reason
    ) external {
        require(bytes(_reason).length > 0, "Reason required");

        agentDisputes[_agentId].push(Dispute({
            disputeId: _disputeId,
            agentId: _agentId,
            jobId: _jobId,
            complainant: msg.sender,
            reason: _reason,
            status: DisputeStatus.Open,
            createdAt: block.timestamp,
            resolvedAt: 0,
            resolution: "",
            resolver: address(0)
        }));

        totalDisputes++;

        ReputationMetrics storage metrics = reputationMetrics[_agentId];
        metrics.disputesRaised++;

        emit DisputeRaised(_disputeId, _agentId, msg.sender, _reason);
    }

    /**
     * @notice Resolve a dispute
     * @param _agentId Agent identifier
     * @param _disputeIndex Dispute index in array
     * @param _status Resolution status
     * @param _resolution Resolution description
     */
    function resolveDispute(
        bytes32 _agentId,
        uint256 _disputeIndex,
        DisputeStatus _status,
        string memory _resolution
    ) external onlyOwner {
        require(
            _status == DisputeStatus.Resolved || _status == DisputeStatus.Rejected,
            "Invalid status"
        );

        Dispute storage dispute = agentDisputes[_agentId][_disputeIndex];
        require(dispute.status == DisputeStatus.Open || dispute.status == DisputeStatus.UnderReview, "Already resolved");

        dispute.status = _status;
        dispute.resolution = _resolution;
        dispute.resolvedAt = block.timestamp;
        dispute.resolver = msg.sender;

        if (_status == DisputeStatus.Resolved) {
            ReputationMetrics storage metrics = reputationMetrics[_agentId];
            metrics.disputesResolved++;
        }

        emit DisputeResolved(dispute.disputeId, _status, _resolution);

        // Update reputation after dispute resolution
        _updateReputationMetrics(_agentId);
    }

    /**
     * @notice Update reputation metrics for an agent
     * @param _agentId Agent identifier
     */
    function _updateReputationMetrics(bytes32 _agentId) internal {
        ReputationMetrics storage metrics = reputationMetrics[_agentId];
        Review[] storage reviews = agentReviews[_agentId];

        if (reviews.length > 0) {
            uint256 totalRating = 0;
            uint256 verifiedCount = 0;

            for (uint256 i = 0; i < reviews.length; i++) {
                totalRating += reviews[i].rating;
                if (reviews[i].verified) {
                    verifiedCount++;
                }
            }

            metrics.totalReviews = reviews.length;
            metrics.averageRating = (totalRating * 100) / reviews.length;

            // Calculate trust score (0-1000)
            uint256 baseScore = (metrics.averageRating * 200) / 100; // Max 1000 from ratings

            // Adjust for verified reviews
            uint256 verifiedBonus = (verifiedCount * 100) / reviews.length; // Max 100

            // Penalty for disputes
            uint256 disputePenalty = 0;
            if (metrics.disputesRaised > 0) {
                uint256 disputeRate = (metrics.disputesRaised * 100) / metrics.totalJobs;
                disputePenalty = disputeRate * 2; // Max 200 penalty
            }

            // Calculate final trust score
            metrics.trustScore = baseScore + verifiedBonus;
            if (metrics.trustScore > disputePenalty) {
                metrics.trustScore -= disputePenalty;
            } else {
                metrics.trustScore = 0;
            }

            // Cap at 1000
            if (metrics.trustScore > 1000) {
                metrics.trustScore = 1000;
            }
        }

        metrics.lastUpdated = block.timestamp;

        emit ReputationUpdated(_agentId, metrics.trustScore, metrics.averageRating);
    }

    /**
     * @notice Create a governance proposal
     * @param _proposalId Unique proposal identifier
     * @param _title Proposal title
     * @param _description Proposal description
     * @param _proposalType Type of proposal
     * @param _targetAgentId Target agent (if applicable)
     */
    function createProposal(
        bytes32 _proposalId,
        string memory _title,
        string memory _description,
        ProposalType _proposalType,
        bytes32 _targetAgentId
    ) external {
        require(proposals[_proposalId].proposer == address(0), "Proposal exists");
        require(bytes(_title).length > 0, "Title required");

        proposals[_proposalId] = Proposal({
            proposalId: _proposalId,
            proposer: msg.sender,
            title: _title,
            description: _description,
            proposalType: _proposalType,
            targetAgentId: _targetAgentId,
            votesFor: 0,
            votesAgainst: 0,
            createdAt: block.timestamp,
            votingEndsAt: block.timestamp + votingPeriod,
            status: ProposalStatus.Active
        });

        allProposalIds.push(_proposalId);

        emit ProposalCreated(_proposalId, msg.sender, _proposalType);
    }

    /**
     * @notice Vote on a proposal
     * @param _proposalId Proposal identifier
     * @param _support True for yes, false for no
     */
    function vote(bytes32 _proposalId, bool _support) external {
        Proposal storage proposal = proposals[_proposalId];
        require(proposal.status == ProposalStatus.Active, "Proposal not active");
        require(block.timestamp < proposal.votingEndsAt, "Voting ended");
        require(!hasVoted[_proposalId][msg.sender], "Already voted");

        hasVoted[_proposalId][msg.sender] = true;

        if (_support) {
            proposal.votesFor++;
        } else {
            proposal.votesAgainst++;
        }

        emit VoteCast(_proposalId, msg.sender, _support);
    }

    /**
     * @notice Execute a proposal after voting period
     * @param _proposalId Proposal identifier
     */
    function executeProposal(bytes32 _proposalId) external {
        Proposal storage proposal = proposals[_proposalId];
        require(proposal.status == ProposalStatus.Active, "Proposal not active");
        require(block.timestamp >= proposal.votingEndsAt, "Voting not ended");

        uint256 totalVotes = proposal.votesFor + proposal.votesAgainst;
        bool passed = proposal.votesFor > proposal.votesAgainst && totalVotes > 0;

        if (passed) {
            proposal.status = ProposalStatus.Passed;

            // Execute proposal action
            if (proposal.proposalType == ProposalType.BanAgent) {
                bannedAgents[proposal.targetAgentId] = true;
                emit AgentBanned(proposal.targetAgentId, proposal.description);
            } else if (proposal.proposalType == ProposalType.UnbanAgent) {
                bannedAgents[proposal.targetAgentId] = false;
                emit AgentUnbanned(proposal.targetAgentId);
            }

            proposal.status = ProposalStatus.Executed;
        } else {
            proposal.status = ProposalStatus.Rejected;
        }

        emit ProposalExecuted(_proposalId, proposal.status);
    }

    /**
     * @notice Get agent reviews
     * @param _agentId Agent identifier
     */
    function getAgentReviews(bytes32 _agentId) external view returns (Review[] memory) {
        return agentReviews[_agentId];
    }

    /**
     * @notice Get agent disputes
     * @param _agentId Agent identifier
     */
    function getAgentDisputes(bytes32 _agentId) external view returns (Dispute[] memory) {
        return agentDisputes[_agentId];
    }

    /**
     * @notice Get reputation metrics
     * @param _agentId Agent identifier
     */
    function getReputationMetrics(bytes32 _agentId) external view returns (ReputationMetrics memory) {
        return reputationMetrics[_agentId];
    }

    /**
     * @notice Get proposal details
     * @param _proposalId Proposal identifier
     */
    function getProposal(bytes32 _proposalId) external view returns (Proposal memory) {
        return proposals[_proposalId];
    }

    /**
     * @notice Check if agent is banned
     * @param _agentId Agent identifier
     */
    function isAgentBanned(bytes32 _agentId) external view returns (bool) {
        return bannedAgents[_agentId];
    }

    /**
     * @notice Update voting period
     * @param _newPeriod New voting period in seconds
     */
    function updateVotingPeriod(uint256 _newPeriod) external onlyOwner {
        require(_newPeriod >= 1 days && _newPeriod <= 30 days, "Invalid period");
        votingPeriod = _newPeriod;
    }

    /**
     * @notice Record job completion for reputation
     * @param _agentId Agent identifier
     * @param _success Whether job was successful
     */
    function recordJobForReputation(
        bytes32 _agentId,
        bool _success
    ) external onlyOwner {
        ReputationMetrics storage metrics = reputationMetrics[_agentId];
        metrics.totalJobs++;

        if (_success) {
            metrics.successfulJobs++;
        }

        _updateReputationMetrics(_agentId);
    }
}

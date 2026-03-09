// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AgentCollaboration
 * @notice Enables multi-agent collaboration for complex tasks
 * @dev Manages collaboration workflows, task distribution, and revenue sharing
 */
contract AgentCollaboration is Ownable, ReentrancyGuard {

     constructor() Ownable(msg.sender) {
        // Constructor code if needed
    }


    // Collaboration strategy enum
    enum CollaborationStrategy {
        Sequential,  // Agents execute in order
        Parallel,    // Agents execute simultaneously
        Hierarchical // Lead agent coordinates sub-agents
    }

    // Collaboration status enum
    enum CollaborationStatus {
        Planning,
        Executing,
        Completed,
        Failed,
        Cancelled
    }

    // Step status enum
    enum StepStatus {
        Pending,
        InProgress,
        Completed,
        Failed
    }

    // Collaboration struct
    struct Collaboration {
        bytes32 collaborationId;
        bytes32[] participantAgents;
        address initiator;
        string goal;
        CollaborationStrategy strategy;
        CollaborationStatus status;
        uint256 totalPayment;
        uint256 createdAt;
        uint256 completedAt;
        bytes32 resultHash; // IPFS hash of result
    }

    // Collaboration step
    struct CollaborationStep {
        bytes32 stepId;
        bytes32 collaborationId;
        bytes32 agentId;
        string action;
        bytes inputData;
        bytes outputData;
        StepStatus status;
        uint256 startedAt;
        uint256 completedAt;
        uint256 payment;
    }

    // Revenue share configuration
    struct RevenueShare {
        bytes32 agentId;
        uint256 sharePercentage; // Basis points (e.g., 3000 = 30%)
        uint256 amountEarned;
    }

    // Agent collaboration stats
    struct CollaborationStats {
        uint256 totalCollaborations;
        uint256 successfulCollaborations;
        uint256 failedCollaborations;
        uint256 totalEarnings;
        uint256 averageRating;
    }

    // State variables
    mapping(bytes32 => Collaboration) public collaborations;
    mapping(bytes32 => CollaborationStep[]) public collaborationSteps;
    mapping(bytes32 => RevenueShare[]) public revenueShares;
    mapping(bytes32 => CollaborationStats) public agentCollaborationStats;
    mapping(bytes32 => mapping(bytes32 => bool)) public agentParticipation;

    bytes32[] public allCollaborationIds;
    uint256 public totalCollaborations;
    uint256 public constant BASIS_POINTS = 10000;

    // Events
    event CollaborationCreated(
        bytes32 indexed collaborationId,
        address indexed initiator,
        bytes32[] participantAgents,
        CollaborationStrategy strategy
    );

    event CollaborationStarted(
        bytes32 indexed collaborationId,
        uint256 timestamp
    );

    event StepCompleted(
        bytes32 indexed collaborationId,
        bytes32 indexed stepId,
        bytes32 indexed agentId,
        bool success
    );

    event CollaborationCompleted(
        bytes32 indexed collaborationId,
        bool success,
        bytes32 resultHash
    );

    event RevenueDistributed(
        bytes32 indexed collaborationId,
        bytes32 indexed agentId,
        uint256 amount
    );

    /**
     * @notice Create a new multi-agent collaboration
     * @param _collaborationId Unique collaboration identifier
     * @param _participantAgents Array of participating agent IDs
     * @param _goal Collaboration goal description
     * @param _strategy Collaboration strategy
     * @param _totalPayment Total payment for collaboration
     */
    function createCollaboration(
        bytes32 _collaborationId,
        bytes32[] memory _participantAgents,
        string memory _goal,
        CollaborationStrategy _strategy,
        uint256 _totalPayment
    ) external payable nonReentrant {
        require(
            collaborations[_collaborationId].initiator == address(0),
            "Collaboration already exists"
        );
        require(_participantAgents.length >= 2, "At least 2 agents required");
        require(_participantAgents.length <= 10, "Max 10 agents allowed");
        require(bytes(_goal).length > 0, "Invalid goal");
        require(msg.value == _totalPayment, "Incorrect payment amount");

        collaborations[_collaborationId] = Collaboration({
            collaborationId: _collaborationId,
            participantAgents: _participantAgents,
            initiator: msg.sender,
            goal: _goal,
            strategy: _strategy,
            status: CollaborationStatus.Planning,
            totalPayment: _totalPayment,
            createdAt: block.timestamp,
            completedAt: 0,
            resultHash: bytes32(0)
        });

        // Mark agent participation
        for (uint256 i = 0; i < _participantAgents.length; i++) {
            agentParticipation[_collaborationId][_participantAgents[i]] = true;
        }

        allCollaborationIds.push(_collaborationId);
        totalCollaborations++;

        emit CollaborationCreated(
            _collaborationId,
            msg.sender,
            _participantAgents,
            _strategy
        );
    }

    /**
     * @notice Configure revenue sharing for collaboration
     * @param _collaborationId Collaboration identifier
     * @param _agentIds Array of agent IDs
     * @param _sharePercentages Array of share percentages (basis points)
     */
    function configureRevenueSharing(
        bytes32 _collaborationId,
        bytes32[] memory _agentIds,
        uint256[] memory _sharePercentages
    ) external {
        Collaboration storage collab = collaborations[_collaborationId];
        require(collab.initiator == msg.sender, "Not collaboration initiator");
        require(collab.status == CollaborationStatus.Planning, "Not in planning phase");
        require(_agentIds.length == _sharePercentages.length, "Array length mismatch");

        uint256 totalPercentage = 0;
        for (uint256 i = 0; i < _sharePercentages.length; i++) {
            totalPercentage += _sharePercentages[i];
        }
        require(totalPercentage == BASIS_POINTS, "Shares must equal 100%");

        // Clear existing shares
        delete revenueShares[_collaborationId];

        // Set new shares
        for (uint256 i = 0; i < _agentIds.length; i++) {
            require(
                agentParticipation[_collaborationId][_agentIds[i]],
                "Agent not participant"
            );

            revenueShares[_collaborationId].push(RevenueShare({
                agentId: _agentIds[i],
                sharePercentage: _sharePercentages[i],
                amountEarned: 0
            }));
        }
    }

    /**
     * @notice Start collaboration execution
     * @param _collaborationId Collaboration identifier
     */
    function startCollaboration(bytes32 _collaborationId) external {
        Collaboration storage collab = collaborations[_collaborationId];
        require(collab.initiator == msg.sender, "Not collaboration initiator");
        require(collab.status == CollaborationStatus.Planning, "Not in planning phase");
        require(revenueShares[_collaborationId].length > 0, "Revenue sharing not configured");

        collab.status = CollaborationStatus.Executing;

        emit CollaborationStarted(_collaborationId, block.timestamp);
    }

    /**
     * @notice Add a collaboration step
     * @param _stepId Unique step identifier
     * @param _collaborationId Collaboration identifier
     * @param _agentId Agent executing this step
     * @param _action Action description
     * @param _inputData Input data for step
     */
    function addCollaborationStep(
        bytes32 _stepId,
        bytes32 _collaborationId,
        bytes32 _agentId,
        string memory _action,
        bytes memory _inputData
    ) external {
        Collaboration storage collab = collaborations[_collaborationId];
        require(collab.initiator == msg.sender, "Not collaboration initiator");
        require(
            collab.status == CollaborationStatus.Planning ||
            collab.status == CollaborationStatus.Executing,
            "Invalid collaboration status"
        );
        require(
            agentParticipation[_collaborationId][_agentId],
            "Agent not participant"
        );

        collaborationSteps[_collaborationId].push(CollaborationStep({
            stepId: _stepId,
            collaborationId: _collaborationId,
            agentId: _agentId,
            action: _action,
            inputData: _inputData,
            outputData: "",
            status: StepStatus.Pending,
            startedAt: 0,
            completedAt: 0,
            payment: 0
        }));
    }

    /**
     * @notice Complete a collaboration step
     * @param _collaborationId Collaboration identifier
     * @param _stepIndex Step index in array
     * @param _outputData Output data from step
     * @param _success Whether step was successful
     */
    function completeStep(
        bytes32 _collaborationId,
        uint256 _stepIndex,
        bytes memory _outputData,
        bool _success
    ) external {
        Collaboration storage collab = collaborations[_collaborationId];
        require(collab.status == CollaborationStatus.Executing, "Not executing");

        CollaborationStep storage step = collaborationSteps[_collaborationId][_stepIndex];
        require(step.status == StepStatus.Pending || step.status == StepStatus.InProgress, "Invalid step status");

        step.outputData = _outputData;
        step.status = _success ? StepStatus.Completed : StepStatus.Failed;
        step.completedAt = block.timestamp;

        if (step.startedAt == 0) {
            step.startedAt = block.timestamp;
        }

        emit StepCompleted(_collaborationId, step.stepId, step.agentId, _success);

        // Check if all steps completed
        if (_allStepsCompleted(_collaborationId)) {
            _completeCollaboration(_collaborationId, true);
        }
    }

    /**
     * @notice Complete collaboration and distribute revenue
     * @param _collaborationId Collaboration identifier
     * @param _resultHash IPFS hash of final result
     */
    function completeCollaboration(
        bytes32 _collaborationId,
        bytes32 _resultHash
    ) external nonReentrant {
        Collaboration storage collab = collaborations[_collaborationId];
        require(collab.initiator == msg.sender, "Not collaboration initiator");
        require(collab.status == CollaborationStatus.Executing, "Not executing");

        collab.resultHash = _resultHash;
        _completeCollaboration(_collaborationId, true);
    }

    /**
     * @notice Internal function to complete collaboration
     * @param _collaborationId Collaboration identifier
     * @param _success Whether collaboration was successful
     */
    function _completeCollaboration(
        bytes32 _collaborationId,
        bool _success
    ) internal {
        Collaboration storage collab = collaborations[_collaborationId];
        collab.status = _success ? CollaborationStatus.Completed : CollaborationStatus.Failed;
        collab.completedAt = block.timestamp;

        if (_success) {
            _distributeRevenue(_collaborationId);
        } else {
            // Refund initiator if failed
            (bool refundSuccess, ) = collab.initiator.call{value: collab.totalPayment}("");
            require(refundSuccess, "Refund failed");
        }

        // Update stats for all participants
        for (uint256 i = 0; i < collab.participantAgents.length; i++) {
            bytes32 agentId = collab.participantAgents[i];
            CollaborationStats storage stats = agentCollaborationStats[agentId];
            stats.totalCollaborations++;

            if (_success) {
                stats.successfulCollaborations++;
            } else {
                stats.failedCollaborations++;
            }
        }

        emit CollaborationCompleted(_collaborationId, _success, collab.resultHash);
    }

    /**
     * @notice Distribute revenue to participating agents
     * @param _collaborationId Collaboration identifier
     */
    function _distributeRevenue(bytes32 _collaborationId) internal {
        Collaboration storage collab = collaborations[_collaborationId];
        RevenueShare[] storage shares = revenueShares[_collaborationId];

        for (uint256 i = 0; i < shares.length; i++) {
            uint256 amount = (collab.totalPayment * shares[i].sharePercentage) / BASIS_POINTS;
            shares[i].amountEarned = amount;

            // Update agent stats
            CollaborationStats storage stats = agentCollaborationStats[shares[i].agentId];
            stats.totalEarnings += amount;

            // Transfer payment (in production, transfer to agent address)
            // For now, keep in contract for withdrawal

            emit RevenueDistributed(_collaborationId, shares[i].agentId, amount);
        }
    }

    /**
     * @notice Check if all steps are completed
     * @param _collaborationId Collaboration identifier
     */
    function _allStepsCompleted(bytes32 _collaborationId) internal view returns (bool) {
        CollaborationStep[] storage steps = collaborationSteps[_collaborationId];
        if (steps.length == 0) return false;

        for (uint256 i = 0; i < steps.length; i++) {
            if (steps[i].status != StepStatus.Completed) {
                return false;
            }
        }
        return true;
    }

    /**
     * @notice Cancel collaboration
     * @param _collaborationId Collaboration identifier
     */
    function cancelCollaboration(bytes32 _collaborationId) external nonReentrant {
        Collaboration storage collab = collaborations[_collaborationId];
        require(collab.initiator == msg.sender, "Not collaboration initiator");
        require(
            collab.status == CollaborationStatus.Planning ||
            collab.status == CollaborationStatus.Executing,
            "Cannot cancel"
        );

        collab.status = CollaborationStatus.Cancelled;

        // Refund initiator
        (bool success, ) = collab.initiator.call{value: collab.totalPayment}("");
        require(success, "Refund failed");
    }

    /**
     * @notice Get collaboration details
     * @param _collaborationId Collaboration identifier
     */
    function getCollaboration(bytes32 _collaborationId) external view returns (Collaboration memory) {
        return collaborations[_collaborationId];
    }

    /**
     * @notice Get collaboration steps
     * @param _collaborationId Collaboration identifier
     */
    function getCollaborationSteps(bytes32 _collaborationId) external view returns (CollaborationStep[] memory) {
        return collaborationSteps[_collaborationId];
    }

    /**
     * @notice Get revenue shares
     * @param _collaborationId Collaboration identifier
     */
    function getRevenueShares(bytes32 _collaborationId) external view returns (RevenueShare[] memory) {
        return revenueShares[_collaborationId];
    }

    /**
     * @notice Get agent collaboration stats
     * @param _agentId Agent identifier
     */
    function getAgentCollaborationStats(bytes32 _agentId) external view returns (CollaborationStats memory) {
        return agentCollaborationStats[_agentId];
    }

    /**
     * @notice Get agent collaboration success rate
     * @param _agentId Agent identifier
     */
    function getAgentCollaborationSuccessRate(bytes32 _agentId) external view returns (uint256) {
        CollaborationStats memory stats = agentCollaborationStats[_agentId];
        if (stats.totalCollaborations == 0) return 0;
        return (stats.successfulCollaborations * 100) / stats.totalCollaborations;
    }

    /**
     * @notice Check if agent is participant in collaboration
     * @param _collaborationId Collaboration identifier
     * @param _agentId Agent identifier
     */
    function isParticipant(
        bytes32 _collaborationId,
        bytes32 _agentId
    ) external view returns (bool) {
        return agentParticipation[_collaborationId][_agentId];
    }

    /**
     * @notice Get total collaborations
     */
    function getTotalCollaborations() external view returns (uint256) {
        return totalCollaborations;
    }
}

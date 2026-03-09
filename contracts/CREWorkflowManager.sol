// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CREWorkflowManager
 * @notice Manages Chainlink CRE workflows for AI agents
 * @dev Stores workflow configurations and execution history
 */
contract CREWorkflowManager is Ownable, ReentrancyGuard {
    // Workflow status enum
    enum WorkflowStatus {
        Active,
        Paused,
        Completed,
        Failed
    }

    // Trigger type enum
    enum TriggerType {
        X402Payment,
        Webhook,
        Schedule,
        Event
    }

    // Action type enum
    enum ActionType {
        AIInference,
        DataFetch,
        X402Payment,
        IPFSStore,
        NotifyUser
    }

    // Workflow struct
    struct Workflow {
        bytes32 workflowId;
        bytes32 agentId;
        address creator;
        string name;
        string description;
        TriggerType[] triggers;
        ActionType[] actions;
        WorkflowStatus status;
        uint256 executionCount;
        uint256 successCount;
        uint256 failureCount;
        uint256 createdAt;
        uint256 lastExecutedAt;
        string metadataURI; // IPFS URI for detailed config
    }

    // Workflow execution record
    struct WorkflowExecution {
        bytes32 executionId;
        bytes32 workflowId;
        bytes32 agentId;
        address executor;
        uint256 timestamp;
        bool success;
        string result;
        uint256 gasUsed;
        bytes32 paymentId; // Associated x402 payment
    }

    // Workflow trigger configuration
    struct TriggerConfig {
        TriggerType triggerType;
        uint256 minPaymentAmount; // For X402Payment trigger
        string cronSchedule; // For Schedule trigger
        string webhookUrl; // For Webhook trigger
        string eventName; // For Event trigger
    }

    // State variables
    mapping(bytes32 => Workflow) public workflows;
    mapping(bytes32 => WorkflowExecution) public executions;
    mapping(bytes32 => TriggerConfig[]) public workflowTriggers;
    mapping(bytes32 => bytes32[]) public agentWorkflows;
    mapping(bytes32 => bytes32[]) public workflowExecutions;

    bytes32[] public allWorkflowIds;
    uint256 public totalWorkflows;
    uint256 public totalExecutions;

    constructor() Ownable(msg.sender) {}

    // Events
    event WorkflowCreated(
        bytes32 indexed workflowId,
        bytes32 indexed agentId,
        address indexed creator,
        string name
    );

    event WorkflowExecuted(
        bytes32 indexed executionId,
        bytes32 indexed workflowId,
        bytes32 indexed agentId,
        bool success
    );

    event WorkflowStatusChanged(
        bytes32 indexed workflowId,
        WorkflowStatus oldStatus,
        WorkflowStatus newStatus
    );

    event TriggerAdded(
        bytes32 indexed workflowId,
        TriggerType triggerType
    );

    /**
     * @notice Create a new CRE workflow
     * @param _workflowId Unique workflow identifier
     * @param _agentId Associated agent identifier
     * @param _name Workflow name
     * @param _description Workflow description
     * @param _triggers Array of trigger types
     * @param _actions Array of action types
     * @param _metadataURI IPFS URI for detailed configuration
     */
    function createWorkflow(
        bytes32 _workflowId,
        bytes32 _agentId,
        string memory _name,
        string memory _description,
        TriggerType[] memory _triggers,
        ActionType[] memory _actions,
        string memory _metadataURI
    ) external {
        require(workflows[_workflowId].creator == address(0), "Workflow already exists");
        require(_triggers.length > 0, "At least one trigger required");
        require(_actions.length > 0, "At least one action required");
        require(bytes(_name).length > 0, "Invalid name");

        workflows[_workflowId] = Workflow({
            workflowId: _workflowId,
            agentId: _agentId,
            creator: msg.sender,
            name: _name,
            description: _description,
            triggers: _triggers,
            actions: _actions,
            status: WorkflowStatus.Active,
            executionCount: 0,
            successCount: 0,
            failureCount: 0,
            createdAt: block.timestamp,
            lastExecutedAt: 0,
            metadataURI: _metadataURI
        });

        agentWorkflows[_agentId].push(_workflowId);
        allWorkflowIds.push(_workflowId);
        totalWorkflows++;

        emit WorkflowCreated(_workflowId, _agentId, msg.sender, _name);
    }

    /**
     * @notice Add trigger configuration to workflow
     * @param _workflowId Workflow identifier
     * @param _triggerType Type of trigger
     * @param _minPaymentAmount Minimum payment amount (for X402Payment)
     * @param _cronSchedule Cron schedule (for Schedule)
     * @param _webhookUrl Webhook URL (for Webhook)
     * @param _eventName Event name (for Event)
     */
    function addTriggerConfig(
        bytes32 _workflowId,
        TriggerType _triggerType,
        uint256 _minPaymentAmount,
        string memory _cronSchedule,
        string memory _webhookUrl,
        string memory _eventName
    ) external {
        Workflow storage workflow = workflows[_workflowId];
        require(workflow.creator == msg.sender, "Not workflow creator");

        workflowTriggers[_workflowId].push(TriggerConfig({
            triggerType: _triggerType,
            minPaymentAmount: _minPaymentAmount,
            cronSchedule: _cronSchedule,
            webhookUrl: _webhookUrl,
            eventName: _eventName
        }));

        emit TriggerAdded(_workflowId, _triggerType);
    }

    /**
     * @notice Execute a workflow
     * @param _executionId Unique execution identifier
     * @param _workflowId Workflow to execute
     * @param _paymentId Associated payment ID (if triggered by payment)
     * @param _result Execution result
     * @param _gasUsed Gas consumed
     */
    function executeWorkflow(
        bytes32 _executionId,
        bytes32 _workflowId,
        bytes32 _paymentId,
        string memory _result,
        uint256 _gasUsed
    ) external nonReentrant returns (bool) {
        Workflow storage workflow = workflows[_workflowId];
        require(workflow.status == WorkflowStatus.Active, "Workflow not active");
        require(executions[_executionId].executor == address(0), "Execution already exists");

        bool success = bytes(_result).length > 0;

        executions[_executionId] = WorkflowExecution({
            executionId: _executionId,
            workflowId: _workflowId,
            agentId: workflow.agentId,
            executor: msg.sender,
            timestamp: block.timestamp,
            success: success,
            result: _result,
            gasUsed: _gasUsed,
            paymentId: _paymentId
        });

        workflow.executionCount++;
        workflow.lastExecutedAt = block.timestamp;

        if (success) {
            workflow.successCount++;
        } else {
            workflow.failureCount++;
        }

        workflowExecutions[_workflowId].push(_executionId);
        totalExecutions++;

        emit WorkflowExecuted(_executionId, _workflowId, workflow.agentId, success);

        return success;
    }

    /**
     * @notice Pause a workflow
     * @param _workflowId Workflow identifier
     */
    function pauseWorkflow(bytes32 _workflowId) external {
        Workflow storage workflow = workflows[_workflowId];
        require(
            workflow.creator == msg.sender || msg.sender == owner(),
            "Unauthorized"
        );
        require(workflow.status == WorkflowStatus.Active, "Workflow not active");

        WorkflowStatus oldStatus = workflow.status;
        workflow.status = WorkflowStatus.Paused;

        emit WorkflowStatusChanged(_workflowId, oldStatus, WorkflowStatus.Paused);
    }

    /**
     * @notice Resume a paused workflow
     * @param _workflowId Workflow identifier
     */
    function resumeWorkflow(bytes32 _workflowId) external {
        Workflow storage workflow = workflows[_workflowId];
        require(workflow.creator == msg.sender, "Not workflow creator");
        require(workflow.status == WorkflowStatus.Paused, "Workflow not paused");

        WorkflowStatus oldStatus = workflow.status;
        workflow.status = WorkflowStatus.Active;

        emit WorkflowStatusChanged(_workflowId, oldStatus, WorkflowStatus.Active);
    }

    /**
     * @notice Complete a workflow
     * @param _workflowId Workflow identifier
     */
    function completeWorkflow(bytes32 _workflowId) external {
        Workflow storage workflow = workflows[_workflowId];
        require(
            workflow.creator == msg.sender || msg.sender == owner(),
            "Unauthorized"
        );

        WorkflowStatus oldStatus = workflow.status;
        workflow.status = WorkflowStatus.Completed;

        emit WorkflowStatusChanged(_workflowId, oldStatus, WorkflowStatus.Completed);
    }

    /**
     * @notice Get workflow details
     * @param _workflowId Workflow identifier
     */
    function getWorkflow(bytes32 _workflowId) external view returns (Workflow memory) {
        return workflows[_workflowId];
    }

    /**
     * @notice Get workflow execution details
     * @param _executionId Execution identifier
     */
    function getExecution(bytes32 _executionId) external view returns (WorkflowExecution memory) {
        return executions[_executionId];
    }

    /**
     * @notice Get all workflows for an agent
     * @param _agentId Agent identifier
     */
    function getAgentWorkflows(bytes32 _agentId) external view returns (bytes32[] memory) {
        return agentWorkflows[_agentId];
    }

    /**
     * @notice Get all executions for a workflow
     * @param _workflowId Workflow identifier
     */
    function getWorkflowExecutions(bytes32 _workflowId) external view returns (bytes32[] memory) {
        return workflowExecutions[_workflowId];
    }

    /**
     * @notice Get workflow success rate
     * @param _workflowId Workflow identifier
     */
    function getWorkflowSuccessRate(bytes32 _workflowId) external view returns (uint256) {
        Workflow memory workflow = workflows[_workflowId];
        if (workflow.executionCount == 0) return 0;
        return (workflow.successCount * 100) / workflow.executionCount;
    }

    /**
     * @notice Get trigger configurations for workflow
     * @param _workflowId Workflow identifier
     */
    function getTriggerConfigs(bytes32 _workflowId) external view returns (TriggerConfig[] memory) {
        return workflowTriggers[_workflowId];
    }

    /**
     * @notice Get total workflows
     */
    function getTotalWorkflows() external view returns (uint256) {
        return totalWorkflows;
    }

    /**
     * @notice Get total executions
     */
    function getTotalExecutions() external view returns (uint256) {
        return totalExecutions;
    }
}

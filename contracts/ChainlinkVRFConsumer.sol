// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@chainlink/contracts/src/v0.8/vrf/VRFConsumerBaseV2.sol";
import "@chainlink/contracts/src/v0.8/vrf/interfaces/VRFCoordinatorV2Interface.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ChainlinkVRFConsumer
 * @notice Provides verifiable randomness using Chainlink VRF
 * @dev Used for random agent selection, fair distribution, and lottery features
 */
contract ChainlinkVRFConsumer is VRFConsumerBaseV2, Ownable {
    VRFCoordinatorV2Interface public immutable COORDINATOR;

    // VRF configuration
    uint64 public subscriptionId;
    bytes32 public keyHash;
    uint32 public callbackGasLimit = 200000;
    uint16 public requestConfirmations = 3;
    uint32 public numWords = 1;

    // Request tracking
    mapping(uint256 => RequestStatus) public requests;
    mapping(uint256 => address) public requestIdToRequester;
    uint256[] public requestIds;
    uint256 public lastRequestId;

    struct RequestStatus {
        bool fulfilled;
        bool exists;
        uint256[] randomWords;
        uint256 timestamp;
        address requester;
    }

    // Events
    event RandomnessRequested(
        uint256 indexed requestId,
        address indexed requester,
        uint32 numWords
    );
    event RandomnessFulfilled(
        uint256 indexed requestId,
        uint256[] randomWords
    );
    event ConfigUpdated(
        uint32 callbackGasLimit,
        uint16 requestConfirmations,
        uint32 numWords
    );

    constructor(
        uint64 _subscriptionId,
        address _vrfCoordinator,
        bytes32 _keyHash
    ) VRFConsumerBaseV2(_vrfCoordinator) Ownable(msg.sender) {
        COORDINATOR = VRFCoordinatorV2Interface(_vrfCoordinator);
        subscriptionId = _subscriptionId;
        keyHash = _keyHash;
    }

    /**
     * @notice Request random words from Chainlink VRF
     * @param _numWords Number of random words to request
     * @return requestId The request ID
     */
    function requestRandomWords(uint32 _numWords)
        external
        returns (uint256 requestId)
    {
        requestId = COORDINATOR.requestRandomWords(
            keyHash,
            subscriptionId,
            requestConfirmations,
            callbackGasLimit,
            _numWords
        );

        requests[requestId] = RequestStatus({
            fulfilled: false,
            exists: true,
            randomWords: new uint256[](0),
            timestamp: block.timestamp,
            requester: msg.sender
        });

        requestIdToRequester[requestId] = msg.sender;
        requestIds.push(requestId);
        lastRequestId = requestId;

        emit RandomnessRequested(requestId, msg.sender, _numWords);

        return requestId;
    }

    /**
     * @notice Request a single random number
     * @return requestId The request ID
     */
    function requestRandomNumber() external returns (uint256 requestId) {
        return this.requestRandomWords(1);
    }

    /**
     * @notice Callback function used by VRF Coordinator
     * @param _requestId The request ID
     * @param _randomWords The random words
     */
    function fulfillRandomWords(
        uint256 _requestId,
        uint256[] memory _randomWords
    ) internal override {
        require(requests[_requestId].exists, "Request not found");

        requests[_requestId].fulfilled = true;
        requests[_requestId].randomWords = _randomWords;

        emit RandomnessFulfilled(_requestId, _randomWords);
    }

    /**
     * @notice Get random words for a request
     * @param _requestId The request ID
     * @return fulfilled Whether the request is fulfilled
     * @return randomWords The random words
     */
    function getRequestStatus(uint256 _requestId)
        external
        view
        returns (bool fulfilled, uint256[] memory randomWords)
    {
        require(requests[_requestId].exists, "Request not found");
        RequestStatus memory request = requests[_requestId];
        return (request.fulfilled, request.randomWords);
    }

    /**
     * @notice Get a random number in a range
     * @param _requestId The request ID
     * @param _max The maximum value (exclusive)
     * @return randomNumber The random number between 0 and _max-1
     */
    function getRandomNumberInRange(uint256 _requestId, uint256 _max)
        external
        view
        returns (uint256)
    {
        require(requests[_requestId].exists, "Request not found");
        require(requests[_requestId].fulfilled, "Request not fulfilled");
        require(_max > 0, "Max must be greater than 0");

        uint256 randomWord = requests[_requestId].randomWords[0];
        return randomWord % _max;
    }

    /**
     * @notice Select a random agent from a pool
     * @param _requestId The request ID
     * @param _totalAgents Total number of agents
     * @return agentId The randomly selected agent ID
     */
    function selectRandomAgent(uint256 _requestId, uint256 _totalAgents)
        external
        view
        returns (uint256)
    {
        require(requests[_requestId].exists, "Request not found");
        require(requests[_requestId].fulfilled, "Request not fulfilled");
        require(_totalAgents > 0, "No agents available");

        uint256 randomWord = requests[_requestId].randomWords[0];
        return randomWord % _totalAgents;
    }

    /**
     * @notice Select multiple random agents without replacement
     * @param _requestId The request ID
     * @param _totalAgents Total number of agents
     * @param _count Number of agents to select
     * @return agentIds Array of randomly selected agent IDs
     */
    function selectMultipleRandomAgents(
        uint256 _requestId,
        uint256 _totalAgents,
        uint256 _count
    ) external view returns (uint256[] memory) {
        require(requests[_requestId].exists, "Request not found");
        require(requests[_requestId].fulfilled, "Request not fulfilled");
        require(_totalAgents > 0, "No agents available");
        require(_count <= _totalAgents, "Count exceeds total agents");
        require(_count <= requests[_requestId].randomWords.length, "Not enough random words");

        uint256[] memory agentIds = new uint256[](_count);
        bool[] memory selected = new bool[](_totalAgents);

        for (uint256 i = 0; i < _count; i++) {
            uint256 randomWord = requests[_requestId].randomWords[i];
            uint256 agentId = randomWord % _totalAgents;

            // Ensure no duplicates
            while (selected[agentId]) {
                agentId = (agentId + 1) % _totalAgents;
            }

            agentIds[i] = agentId;
            selected[agentId] = true;
        }

        return agentIds;
    }

    /**
     * @notice Shuffle an array using Fisher-Yates algorithm
     * @param _requestId The request ID
     * @param _array The array to shuffle
     * @return shuffled The shuffled array
     */
    function shuffleArray(uint256 _requestId, uint256[] memory _array)
        external
        view
        returns (uint256[] memory)
    {
        require(requests[_requestId].exists, "Request not found");
        require(requests[_requestId].fulfilled, "Request not fulfilled");
        require(_array.length > 0, "Empty array");

        uint256[] memory shuffled = new uint256[](_array.length);
        for (uint256 i = 0; i < _array.length; i++) {
            shuffled[i] = _array[i];
        }

        uint256 randomWord = requests[_requestId].randomWords[0];

        for (uint256 i = _array.length - 1; i > 0; i--) {
            uint256 j = uint256(keccak256(abi.encode(randomWord, i))) % (i + 1);
            (shuffled[i], shuffled[j]) = (shuffled[j], shuffled[i]);
        }

        return shuffled;
    }

    /**
     * @notice Update VRF configuration
     * @param _callbackGasLimit New callback gas limit
     * @param _requestConfirmations New request confirmations
     * @param _numWords New number of words
     */
    function updateConfig(
        uint32 _callbackGasLimit,
        uint16 _requestConfirmations,
        uint32 _numWords
    ) external onlyOwner {
        callbackGasLimit = _callbackGasLimit;
        requestConfirmations = _requestConfirmations;
        numWords = _numWords;

        emit ConfigUpdated(_callbackGasLimit, _requestConfirmations, _numWords);
    }

    /**
     * @notice Update subscription ID
     * @param _subscriptionId New subscription ID
     */
    function updateSubscriptionId(uint64 _subscriptionId) external onlyOwner {
        subscriptionId = _subscriptionId;
    }

    /**
     * @notice Get all request IDs
     * @return Array of request IDs
     */
    function getAllRequestIds() external view returns (uint256[] memory) {
        return requestIds;
    }

    /**
     * @notice Get request details
     * @param _requestId The request ID
     * @return exists Whether the request exists
     * @return fulfilled Whether the request is fulfilled
     * @return timestamp When the request was made
     * @return requester Who made the request
     * @return randomWords The random words (if fulfilled)
     */
    function getRequestDetails(uint256 _requestId)
        external
        view
        returns (
            bool exists,
            bool fulfilled,
            uint256 timestamp,
            address requester,
            uint256[] memory randomWords
        )
    {
        RequestStatus memory request = requests[_requestId];
        return (
            request.exists,
            request.fulfilled,
            request.timestamp,
            request.requester,
            request.randomWords
        );
    }
}

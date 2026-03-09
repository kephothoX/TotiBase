// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title X402PaymentHub
 * @notice Central payment hub for x402 micropayments between agents, users, and resources
 * @dev Integrates with Chainlink CRE for automated payment workflows
 */
contract X402PaymentHub is Ownable, ReentrancyGuard {
    // Payment status enum
    enum PaymentStatus {
        Pending,
        Escrowed,
        Completed,
        Refunded,
        Disputed
    }

    // Payment struct
    struct Payment {
        bytes32 paymentId;
        address payer;
        address payee;
        uint256 amount;
        address token; // address(0) for native token
        PaymentStatus status;
        uint256 timestamp;
        bytes32 resourceId;
        bytes32 jobId;
        string metadata;
    }

    // Revenue split configuration
    struct RevenueSplit {
        uint256 platformFee; // basis points (e.g., 500 = 5%)
        uint256 creatorShare; // basis points
        uint256 operationsShare; // basis points
        address platformAddress;
        address creatorAddress;
        address operationsAddress;
    }

    // State variables
    mapping(bytes32 => Payment) public payments;
    mapping(address => uint256) public balances;
    mapping(bytes32 => RevenueSplit) public agentRevenueSplits;

    uint256 public constant BASIS_POINTS = 10000;
    uint256 public defaultPlatformFee = 500; // 5%
    address public platformTreasury;

    // Events
    event PaymentCreated(
        bytes32 indexed paymentId,
        address indexed payer,
        address indexed payee,
        uint256 amount,
        address token
    );

    event PaymentEscrowed(bytes32 indexed paymentId, uint256 amount);
    event PaymentCompleted(bytes32 indexed paymentId, uint256 amount);
    event PaymentRefunded(bytes32 indexed paymentId, uint256 amount);
    event PaymentDisputed(bytes32 indexed paymentId, string reason);

    event RevenueDistributed(
        bytes32 indexed agentId,
        uint256 platformAmount,
        uint256 creatorAmount,
        uint256 operationsAmount
    );

    constructor(address _platformTreasury) Ownable(msg.sender) {
        platformTreasury = _platformTreasury;
    }

    /**
     * @notice Create a new x402 payment
     * @param _paymentId Unique payment identifier
     * @param _payee Payment recipient
     * @param _amount Payment amount
     * @param _token Token address (address(0) for native)
     * @param _resourceId Associated resource ID
     * @param _metadata Additional payment metadata
     */
    function createPayment(
        bytes32 _paymentId,
        address _payee,
        uint256 _amount,
        address _token,
        bytes32 _resourceId,
        string memory _metadata
    ) external payable nonReentrant {
        require(payments[_paymentId].payer == address(0), "Payment already exists");
        require(_payee != address(0), "Invalid payee");
        require(_amount > 0, "Invalid amount");

        if (_token == address(0)) {
            require(msg.value == _amount, "Incorrect ETH amount");
        } else {
            require(
                IERC20(_token).transferFrom(msg.sender, address(this), _amount),
                "Token transfer failed"
            );
        }

        payments[_paymentId] = Payment({
            paymentId: _paymentId,
            payer: msg.sender,
            payee: _payee,
            amount: _amount,
            token: _token,
            status: PaymentStatus.Escrowed,
            timestamp: block.timestamp,
            resourceId: _resourceId,
            jobId: bytes32(0),
            metadata: _metadata
        });

        emit PaymentCreated(_paymentId, msg.sender, _payee, _amount, _token);
        emit PaymentEscrowed(_paymentId, _amount);
    }

    /**
     * @notice Complete payment and release funds to payee
     * @param _paymentId Payment identifier
     */
    function completePayment(bytes32 _paymentId) external nonReentrant {
        Payment storage payment = payments[_paymentId];
        require(payment.status == PaymentStatus.Escrowed, "Invalid payment status");
        require(
            msg.sender == payment.payer || msg.sender == owner(),
            "Unauthorized"
        );

        payment.status = PaymentStatus.Completed;

        if (payment.token == address(0)) {
            (bool success, ) = payment.payee.call{value: payment.amount}("");
            require(success, "ETH transfer failed");
        } else {
            require(
                IERC20(payment.token).transfer(payment.payee, payment.amount),
                "Token transfer failed"
            );
        }

        emit PaymentCompleted(_paymentId, payment.amount);
    }

    /**
     * @notice Complete payment with revenue split for agent earnings
     * @param _paymentId Payment identifier
     * @param _agentId Agent identifier for revenue split lookup
     */
    function completePaymentWithSplit(
        bytes32 _paymentId,
        bytes32 _agentId
    ) external nonReentrant {
        Payment storage payment = payments[_paymentId];
        require(payment.status == PaymentStatus.Escrowed, "Invalid payment status");
        require(
            msg.sender == payment.payer || msg.sender == owner(),
            "Unauthorized"
        );

        RevenueSplit memory split = agentRevenueSplits[_agentId];
        require(split.platformAddress != address(0), "Revenue split not configured");

        payment.status = PaymentStatus.Completed;

        // Calculate splits
        uint256 platformAmount = (payment.amount * split.platformFee) / BASIS_POINTS;
        uint256 creatorAmount = (payment.amount * split.creatorShare) / BASIS_POINTS;
        uint256 operationsAmount = (payment.amount * split.operationsShare) / BASIS_POINTS;

        // Distribute funds
        if (payment.token == address(0)) {
            (bool s1, ) = split.platformAddress.call{value: platformAmount}("");
            (bool s2, ) = split.creatorAddress.call{value: creatorAmount}("");
            (bool s3, ) = split.operationsAddress.call{value: operationsAmount}("");
            require(s1 && s2 && s3, "ETH transfer failed");
        } else {
            require(
                IERC20(payment.token).transfer(split.platformAddress, platformAmount),
                "Platform transfer failed"
            );
            require(
                IERC20(payment.token).transfer(split.creatorAddress, creatorAmount),
                "Creator transfer failed"
            );
            require(
                IERC20(payment.token).transfer(split.operationsAddress, operationsAmount),
                "Operations transfer failed"
            );
        }

        emit RevenueDistributed(_agentId, platformAmount, creatorAmount, operationsAmount);
        emit PaymentCompleted(_paymentId, payment.amount);
    }

    /**
     * @notice Refund escrowed payment
     * @param _paymentId Payment identifier
     */
    function refundPayment(bytes32 _paymentId) external nonReentrant {
        Payment storage payment = payments[_paymentId];
        require(payment.status == PaymentStatus.Escrowed, "Invalid payment status");
        require(
            msg.sender == payment.payee || msg.sender == owner(),
            "Unauthorized"
        );

        payment.status = PaymentStatus.Refunded;

        if (payment.token == address(0)) {
            (bool success, ) = payment.payer.call{value: payment.amount}("");
            require(success, "ETH refund failed");
        } else {
            require(
                IERC20(payment.token).transfer(payment.payer, payment.amount),
                "Token refund failed"
            );
        }

        emit PaymentRefunded(_paymentId, payment.amount);
    }

    /**
     * @notice Dispute a payment
     * @param _paymentId Payment identifier
     * @param _reason Dispute reason
     */
    function disputePayment(
        bytes32 _paymentId,
        string memory _reason
    ) external {
        Payment storage payment = payments[_paymentId];
        require(payment.status == PaymentStatus.Escrowed, "Invalid payment status");
        require(
            msg.sender == payment.payer || msg.sender == payment.payee,
            "Unauthorized"
        );

        payment.status = PaymentStatus.Disputed;
        emit PaymentDisputed(_paymentId, _reason);
    }

    /**
     * @notice Configure revenue split for an agent
     * @param _agentId Agent identifier
     * @param _platformFee Platform fee in basis points
     * @param _creatorShare Creator share in basis points
     * @param _operationsShare Operations share in basis points
     * @param _platformAddress Platform treasury address
     * @param _creatorAddress Creator wallet address
     * @param _operationsAddress Operations wallet address
     */
    function configureRevenueSplit(
        bytes32 _agentId,
        uint256 _platformFee,
        uint256 _creatorShare,
        uint256 _operationsShare,
        address _platformAddress,
        address _creatorAddress,
        address _operationsAddress
    ) external onlyOwner {
        require(
            _platformFee + _creatorShare + _operationsShare == BASIS_POINTS,
            "Splits must equal 100%"
        );
        require(
            _platformAddress != address(0) &&
            _creatorAddress != address(0) &&
            _operationsAddress != address(0),
            "Invalid addresses"
        );

        agentRevenueSplits[_agentId] = RevenueSplit({
            platformFee: _platformFee,
            creatorShare: _creatorShare,
            operationsShare: _operationsShare,
            platformAddress: _platformAddress,
            creatorAddress: _creatorAddress,
            operationsAddress: _operationsAddress
        });
    }

    /**
     * @notice Get payment details
     * @param _paymentId Payment identifier
     */
    function getPayment(bytes32 _paymentId) external view returns (Payment memory) {
        return payments[_paymentId];
    }

    /**
     * @notice Update platform treasury address
     * @param _newTreasury New treasury address
     */
    function updatePlatformTreasury(address _newTreasury) external onlyOwner {
        require(_newTreasury != address(0), "Invalid address");
        platformTreasury = _newTreasury;
    }

    /**
     * @notice Update default platform fee
     * @param _newFee New fee in basis points
     */
    function updateDefaultPlatformFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Fee too high"); // Max 10%
        defaultPlatformFee = _newFee;
    }

    /**
     * @notice Emergency withdraw (only owner)
     */
    function emergencyWithdraw(address _token, uint256 _amount) external onlyOwner {
        if (_token == address(0)) {
            (bool success, ) = owner().call{value: _amount}("");
            require(success, "ETH transfer failed");
        } else {
            require(
                IERC20(_token).transfer(owner(), _amount),
                "Token transfer failed"
            );
        }
    }
}

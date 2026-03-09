// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title AgentTradingPool
 * @notice Decentralized trading pool for AI agents to execute trades
 * @dev Integrates with Chainlink CRE for automated trading workflows
 */
contract AgentTradingPool is Ownable, ReentrancyGuard {
    // Trade struct
    struct Trade {
        bytes32 tradeId;
        bytes32 agentId;
        address trader;
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint256 amountOut;
        uint256 timestamp;
        TradeStatus status;
        string strategy;
    }

    // Trade status enum
    enum TradeStatus {
        Pending,
        Executed,
        Failed,
        Cancelled
    }

    // Agent trading stats
    struct AgentStats {
        uint256 totalTrades;
        uint256 successfulTrades;
        uint256 failedTrades;
        uint256 totalVolume;
        uint256 totalProfit;
        uint256 lastTradeTimestamp;
    }

    // Liquidity pool
    struct LiquidityPool {
        address token;
        uint256 balance;
        uint256 totalDeposits;
        uint256 totalWithdrawals;
    }

    // State variables
    mapping(bytes32 => Trade) public trades;
    mapping(bytes32 => AgentStats) public agentStats;
    mapping(address => LiquidityPool) public liquidityPools;
    mapping(bytes32 => bool) public authorizedAgents;
    mapping(address => uint256) public userBalances;

    bytes32[] public allTradeIds;
    uint256 public totalTrades;
    uint256 public totalVolume;

    constructor() Ownable(msg.sender) {}

    // Trading limits
    uint256 public maxTradeSize = 1000 ether;
    uint256 public minTradeSize = 0.001 ether;
    uint256 public tradingFee = 30; // 0.3% in basis points

    // Events
    event TradeExecuted(
        bytes32 indexed tradeId,
        bytes32 indexed agentId,
        address indexed trader,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut
    );

    event TradeFailed(
        bytes32 indexed tradeId,
        bytes32 indexed agentId,
        string reason
    );

    event LiquidityAdded(
        address indexed token,
        address indexed provider,
        uint256 amount
    );

    event LiquidityRemoved(
        address indexed token,
        address indexed provider,
        uint256 amount
    );

    event AgentAuthorized(bytes32 indexed agentId, address indexed agentAddress);
    event AgentDeauthorized(bytes32 indexed agentId);

    /**
     * @notice Authorize an agent to trade
     * @param _agentId Agent identifier
     * @param _agentAddress Agent wallet address
     */
    function authorizeAgent(
        bytes32 _agentId,
        address _agentAddress
    ) external onlyOwner {
        require(_agentAddress != address(0), "Invalid agent address");
        authorizedAgents[_agentId] = true;
        emit AgentAuthorized(_agentId, _agentAddress);
    }

    /**
     * @notice Deauthorize an agent
     * @param _agentId Agent identifier
     */
    function deauthorizeAgent(bytes32 _agentId) external onlyOwner {
        authorizedAgents[_agentId] = false;
        emit AgentDeauthorized(_agentId);
    }

    /**
     * @notice Execute a trade
     * @param _tradeId Unique trade identifier
     * @param _agentId Agent executing the trade
     * @param _tokenIn Input token address
     * @param _tokenOut Output token address
     * @param _amountIn Input amount
     * @param _minAmountOut Minimum output amount (slippage protection)
     * @param _strategy Trading strategy identifier
     */
    function executeTrade(
        bytes32 _tradeId,
        bytes32 _agentId,
        address _tokenIn,
        address _tokenOut,
        uint256 _amountIn,
        uint256 _minAmountOut,
        string memory _strategy
    ) external nonReentrant returns (uint256 amountOut) {
        require(authorizedAgents[_agentId], "Agent not authorized");
        require(trades[_tradeId].trader == address(0), "Trade already exists");
        require(_amountIn >= minTradeSize && _amountIn <= maxTradeSize, "Invalid trade size");
        require(_tokenIn != _tokenOut, "Same token");

        // Transfer tokens from trader
        require(
            IERC20(_tokenIn).transferFrom(msg.sender, address(this), _amountIn),
            "Token transfer failed"
        );

        // Calculate trading fee
        uint256 feeAmount = (_amountIn * tradingFee) / 10000;
        uint256 tradeAmount = _amountIn - feeAmount;

        // Simulate trade execution (in production, integrate with DEX)
        amountOut = _simulateTrade(_tokenIn, _tokenOut, tradeAmount);

        require(amountOut >= _minAmountOut, "Slippage too high");

        // Transfer output tokens to trader
        require(
            IERC20(_tokenOut).transfer(msg.sender, amountOut),
            "Output transfer failed"
        );

        // Record trade
        trades[_tradeId] = Trade({
            tradeId: _tradeId,
            agentId: _agentId,
            trader: msg.sender,
            tokenIn: _tokenIn,
            tokenOut: _tokenOut,
            amountIn: _amountIn,
            amountOut: amountOut,
            timestamp: block.timestamp,
            status: TradeStatus.Executed,
            strategy: _strategy
        });

        // Update stats
        AgentStats storage stats = agentStats[_agentId];
        stats.totalTrades++;
        stats.successfulTrades++;
        stats.totalVolume += _amountIn;
        stats.lastTradeTimestamp = block.timestamp;

        if (amountOut > _amountIn) {
            stats.totalProfit += (amountOut - _amountIn);
        }

        allTradeIds.push(_tradeId);
        totalTrades++;
        totalVolume += _amountIn;

        emit TradeExecuted(
            _tradeId,
            _agentId,
            msg.sender,
            _tokenIn,
            _tokenOut,
            _amountIn,
            amountOut
        );

        return amountOut;
    }

    /**
     * @notice Add liquidity to pool
     * @param _token Token address
     * @param _amount Amount to add
     */
    function addLiquidity(
        address _token,
        uint256 _amount
    ) external nonReentrant {
        require(_amount > 0, "Invalid amount");

        require(
            IERC20(_token).transferFrom(msg.sender, address(this), _amount),
            "Token transfer failed"
        );

        LiquidityPool storage pool = liquidityPools[_token];
        pool.token = _token;
        pool.balance += _amount;
        pool.totalDeposits += _amount;

        userBalances[msg.sender] += _amount;

        emit LiquidityAdded(_token, msg.sender, _amount);
    }

    /**
     * @notice Remove liquidity from pool
     * @param _token Token address
     * @param _amount Amount to remove
     */
    function removeLiquidity(
        address _token,
        uint256 _amount
    ) external nonReentrant {
        require(_amount > 0, "Invalid amount");
        require(userBalances[msg.sender] >= _amount, "Insufficient balance");

        LiquidityPool storage pool = liquidityPools[_token];
        require(pool.balance >= _amount, "Insufficient pool balance");

        pool.balance -= _amount;
        pool.totalWithdrawals += _amount;
        userBalances[msg.sender] -= _amount;

        require(
            IERC20(_token).transfer(msg.sender, _amount),
            "Token transfer failed"
        );

        emit LiquidityRemoved(_token, msg.sender, _amount);
    }

    /**
     * @notice Simulate trade execution (placeholder for DEX integration)
     * @param _tokenIn Input token
     * @param _tokenOut Output token
     * @param _amountIn Input amount
     */
    function _simulateTrade(
        address _tokenIn,
        address _tokenOut,
        uint256 _amountIn
    ) internal view returns (uint256) {
        // In production, integrate with Uniswap, Sushiswap, etc.
        // For now, simulate 1:1 exchange with 0.5% slippage
        return (_amountIn * 995) / 1000;
    }

    /**
     * @notice Get trade details
     * @param _tradeId Trade identifier
     */
    function getTrade(bytes32 _tradeId) external view returns (Trade memory) {
        return trades[_tradeId];
    }

    /**
     * @notice Get agent trading stats
     * @param _agentId Agent identifier
     */
    function getAgentStats(bytes32 _agentId) external view returns (AgentStats memory) {
        return agentStats[_agentId];
    }

    /**
     * @notice Get agent success rate
     * @param _agentId Agent identifier
     */
    function getAgentSuccessRate(bytes32 _agentId) external view returns (uint256) {
        AgentStats memory stats = agentStats[_agentId];
        if (stats.totalTrades == 0) return 0;
        return (stats.successfulTrades * 100) / stats.totalTrades;
    }

    /**
     * @notice Get liquidity pool info
     * @param _token Token address
     */
    function getLiquidityPool(address _token) external view returns (LiquidityPool memory) {
        return liquidityPools[_token];
    }

    /**
     * @notice Update trading limits
     * @param _maxTradeSize Maximum trade size
     * @param _minTradeSize Minimum trade size
     */
    function updateTradingLimits(
        uint256 _maxTradeSize,
        uint256 _minTradeSize
    ) external onlyOwner {
        require(_maxTradeSize > _minTradeSize, "Invalid limits");
        maxTradeSize = _maxTradeSize;
        minTradeSize = _minTradeSize;
    }

    /**
     * @notice Update trading fee
     * @param _newFee New fee in basis points
     */
    function updateTradingFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 100, "Fee too high"); // Max 1%
        tradingFee = _newFee;
    }

    /**
     * @notice Emergency withdraw (only owner)
     */
    function emergencyWithdraw(
        address _token,
        uint256 _amount
    ) external onlyOwner {
        require(
            IERC20(_token).transfer(owner(), _amount),
            "Token transfer failed"
        );
    }
}

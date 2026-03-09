// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ChainlinkPriceFeed
 * @notice Provides real-time price data using Chainlink Data Feeds
 * @dev Integrates with Chainlink oracles for ETH/USD, MATIC/USD, AVAX/USD pricing
 */
contract ChainlinkPriceFeed is Ownable {
    // Price feed interfaces
    mapping(string => AggregatorV3Interface) public priceFeeds;

    // Supported price pairs
    string[] public supportedPairs;

    // Events
    event PriceFeedAdded(string indexed pair, address indexed feedAddress);
    event PriceFeedUpdated(string indexed pair, address indexed feedAddress);
    event PriceRequested(string indexed pair, int256 price, uint256 timestamp);

    constructor() Ownable(msg.sender) {
        // Initialize with common price feeds for Tenderly networks
        // These addresses are for Optimism Sepolia - update per network
    }

    /**
     * @notice Add a new price feed
     * @param pair The trading pair (e.g., "ETH/USD")
     * @param feedAddress The Chainlink aggregator address
     */
    function addPriceFeed(string memory pair, address feedAddress) external onlyOwner {
        require(feedAddress != address(0), "Invalid feed address");
        require(address(priceFeeds[pair]) == address(0), "Price feed already exists");

        priceFeeds[pair] = AggregatorV3Interface(feedAddress);
        supportedPairs.push(pair);

        emit PriceFeedAdded(pair, feedAddress);
    }

    /**
     * @notice Update an existing price feed
     * @param pair The trading pair
     * @param feedAddress The new Chainlink aggregator address
     */
    function updatePriceFeed(string memory pair, address feedAddress) external onlyOwner {
        require(feedAddress != address(0), "Invalid feed address");
        require(address(priceFeeds[pair]) != address(0), "Price feed does not exist");

        priceFeeds[pair] = AggregatorV3Interface(feedAddress);

        emit PriceFeedUpdated(pair, feedAddress);
    }

    /**
     * @notice Get the latest price for a trading pair
     * @param pair The trading pair (e.g., "ETH/USD")
     * @return price The latest price
     */
    function getLatestPrice(string memory pair) public view returns (int256) {
        AggregatorV3Interface priceFeed = priceFeeds[pair];
        require(address(priceFeed) != address(0), "Price feed not found");

        (
            /* uint80 roundID */,
            int256 price,
            /* uint256 startedAt */,
            /* uint256 timeStamp */,
            /* uint80 answeredInRound */
        ) = priceFeed.latestRoundData();

        require(price > 0, "Invalid price");

        return price;
    }

    /**
     * @notice Get the latest price with decimals
     * @param pair The trading pair
     * @return price The latest price
     * @return decimals The number of decimals
     */
    function getLatestPriceWithDecimals(string memory pair)
        external
        view
        returns (int256 price, uint8 decimals)
    {
        price = getLatestPrice(pair);
        decimals = priceFeeds[pair].decimals();
    }

    /**
     * @notice Get price feed description
     * @param pair The trading pair
     * @return description The price feed description
     */
    function getPriceFeedDescription(string memory pair)
        external
        view
        returns (string memory)
    {
        AggregatorV3Interface priceFeed = priceFeeds[pair];
        require(address(priceFeed) != address(0), "Price feed not found");

        return priceFeed.description();
    }

    /**
     * @notice Convert amount from native token to USD
     * @param pair The trading pair (e.g., "ETH/USD")
     * @param amount The amount in native token (wei)
     * @return usdAmount The amount in USD (with 8 decimals)
     */
    function convertToUSD(string memory pair, uint256 amount)
        external
        view
        returns (uint256)
    {
        int256 price = getLatestPrice(pair);
        require(price > 0, "Invalid price");

        // Price has 8 decimals, amount has 18 decimals
        // Result should have 8 decimals
        return (amount * uint256(price)) / 1e18;
    }

    /**
     * @notice Convert amount from USD to native token
     * @param pair The trading pair (e.g., "ETH/USD")
     * @param usdAmount The amount in USD (with 8 decimals)
     * @return amount The amount in native token (wei)
     */
    function convertFromUSD(string memory pair, uint256 usdAmount)
        external
        view
        returns (uint256)
    {
        int256 price = getLatestPrice(pair);
        require(price > 0, "Invalid price");

        // USD has 8 decimals, price has 8 decimals
        // Result should have 18 decimals
        return (usdAmount * 1e18) / uint256(price);
    }

    /**
     * @notice Get all supported trading pairs
     * @return pairs Array of supported pairs
     */
    function getSupportedPairs() external view returns (string[] memory) {
        return supportedPairs;
    }

    /**
     * @notice Check if a price feed exists
     * @param pair The trading pair
     * @return exists True if the price feed exists
     */
    function priceFeedExists(string memory pair) external view returns (bool) {
        return address(priceFeeds[pair]) != address(0);
    }

    /**
     * @notice Get historical price data
     * @param pair The trading pair
     * @param roundId The round ID
     * @return roundId The round ID
     * @return price The price at that round
     * @return startedAt When the round started
     * @return updatedAt When the round was updated
     * @return answeredInRound The round in which the answer was computed
     */
    function getHistoricalPrice(string memory pair, uint80 roundId)
        external
        view
        returns (
            uint80,
            int256 price,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        AggregatorV3Interface priceFeed = priceFeeds[pair];
        require(address(priceFeed) != address(0), "Price feed not found");

        return priceFeed.getRoundData(roundId);
    }
}

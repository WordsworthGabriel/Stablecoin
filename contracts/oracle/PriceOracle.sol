// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";
import "../interfaces/IPriceOracle.sol";

/**
 * @title PriceOracle
 * @dev Price oracle contract using Chainlink price feeds
 * @author Stablecoin Protocol Team
 */
contract PriceOracle is IPriceOracle, Ownable, Pausable {
    // Price feed information
    struct PriceFeed {
        AggregatorV3Interface aggregator;
        bool isSupported;
        uint256 maxStaleness;
        uint256 lastUpdateTime;
    }
    
    // State variables
    mapping(address => PriceFeed) public priceFeeds;
    mapping(address => uint256) public fallbackPrices;
    uint256 public globalMaxStaleness = 3600; // 1 hour default
    
    // Events
    event PriceFeedAdded(address indexed token, address indexed aggregator, uint256 maxStaleness);
    event PriceFeedRemoved(address indexed token);
    event FallbackPriceSet(address indexed token, uint256 price);
    event GlobalMaxStalenessUpdated(uint256 newStaleness);
    
    // Modifiers
    modifier onlySupportedToken(address token) {
        require(priceFeeds[token].isSupported, "PriceOracle: Token not supported");
        _;
    }
    
    /**
     * @dev Get the latest price of a token in USD
     * @param token Token address
     * @return price Price in USD (18 decimals)
     * @return timestamp Timestamp of the price update
     */
    function getPrice(address token) 
        external 
        view 
        override 
        onlySupportedToken(token) 
        returns (uint256 price, uint256 timestamp) 
    {
        PriceFeed memory feed = priceFeeds[token];
        
        try feed.aggregator.latestRoundData() returns (
            uint80,
            int256 answer,
            uint256,
            uint256 updatedAt,
            uint80
        ) {
            require(answer > 0, "PriceOracle: Invalid price");
            require(updatedAt > 0, "PriceOracle: Invalid timestamp");
            
            // Convert to 18 decimals if needed
            uint256 decimals = feed.aggregator.decimals();
            if (decimals < 18) {
                price = uint256(answer) * (10**(18 - decimals));
            } else if (decimals > 18) {
                price = uint256(answer) / (10**(decimals - 18));
            } else {
                price = uint256(answer);
            }
            
            timestamp = updatedAt;
        } catch {
            // Fallback to stored price if Chainlink fails
            price = fallbackPrices[token];
            timestamp = feed.lastUpdateTime;
            require(price > 0, "PriceOracle: No price available");
        }
    }
    
    /**
     * @dev Get the latest price of a token in USD with staleness check
     * @param token Token address
     * @param maxStaleness Maximum allowed staleness in seconds
     * @return price Price in USD (18 decimals)
     */
    function getPriceWithStalenessCheck(address token, uint256 maxStaleness) 
        external 
        view 
        override 
        onlySupportedToken(token) 
        returns (uint256 price) 
    {
        (uint256 tokenPrice, uint256 timestamp) = this.getPrice(token);
        
        require(
            block.timestamp - timestamp <= maxStaleness,
            "PriceOracle: Price too stale"
        );
        
        return tokenPrice;
    }
    
    /**
     * @dev Update price for a token (fallback mechanism)
     * @param token Token address
     * @param price New price in USD (18 decimals)
     */
    function updatePrice(address token, uint256 price) 
        external 
        override 
        onlyOwner 
        onlySupportedToken(token) 
    {
        require(price > 0, "PriceOracle: Invalid price");
        fallbackPrices[token] = price;
        priceFeeds[token].lastUpdateTime = block.timestamp;
    }
    
    /**
     * @dev Check if a token is supported
     * @param token Token address
     * @return supported True if token is supported
     */
    function isTokenSupported(address token) external view override returns (bool supported) {
        return priceFeeds[token].isSupported;
    }
    
    /**
     * @dev Add a new token to the oracle
     * @param token Token address
     * @param aggregator Chainlink aggregator address
     * @param maxStaleness Maximum staleness in seconds
     */
    function addToken(address token, address aggregator, uint256 maxStaleness) external onlyOwner {
        require(token != address(0), "PriceOracle: Invalid token address");
        require(aggregator != address(0), "PriceOracle: Invalid aggregator address");
        require(maxStaleness > 0, "PriceOracle: Invalid staleness");
        
        priceFeeds[token] = PriceFeed({
            aggregator: AggregatorV3Interface(aggregator),
            isSupported: true,
            maxStaleness: maxStaleness,
            lastUpdateTime: block.timestamp
        });
        
        emit PriceFeedAdded(token, aggregator, maxStaleness);
    }
    
    /**
     * @dev Add a new token with initial price
     * @param token Token address
     * @param price Initial price in USD (18 decimals)
     */
    function addToken(address token, uint256 price) external override onlyOwner {
        require(token != address(0), "PriceOracle: Invalid token address");
        require(price > 0, "PriceOracle: Invalid price");
        
        priceFeeds[token] = PriceFeed({
            aggregator: AggregatorV3Interface(address(0)),
            isSupported: true,
            maxStaleness: globalMaxStaleness,
            lastUpdateTime: block.timestamp
        });
        
        fallbackPrices[token] = price;
        
        emit PriceFeedAdded(token, address(0), globalMaxStaleness);
        emit FallbackPriceSet(token, price);
    }
    
    /**
     * @dev Remove a token from the oracle
     * @param token Token address
     */
    function removeToken(address token) external override onlyOwner {
        require(priceFeeds[token].isSupported, "PriceOracle: Token not supported");
        priceFeeds[token].isSupported = false;
        emit PriceFeedRemoved(token);
    }
    
    /**
     * @dev Get the maximum staleness for price updates
     * @return staleness Maximum staleness in seconds
     */
    function getMaxStaleness() external view override returns (uint256 staleness) {
        return globalMaxStaleness;
    }
    
    /**
     * @dev Set the maximum staleness for price updates
     * @param staleness Maximum staleness in seconds
     */
    function setMaxStaleness(uint256 staleness) external override onlyOwner {
        require(staleness > 0, "PriceOracle: Invalid staleness");
        globalMaxStaleness = staleness;
        emit GlobalMaxStalenessUpdated(staleness);
    }
    
    /**
     * @dev Set fallback price for a token
     * @param token Token address
     * @param price Fallback price in USD (18 decimals)
     */
    function setFallbackPrice(address token, uint256 price) external onlyOwner {
        require(priceFeeds[token].isSupported, "PriceOracle: Token not supported");
        require(price > 0, "PriceOracle: Invalid price");
        
        fallbackPrices[token] = price;
        priceFeeds[token].lastUpdateTime = block.timestamp;
        
        emit FallbackPriceSet(token, price);
    }
    
    /**
     * @dev Update token staleness threshold
     * @param token Token address
     * @param maxStaleness New maximum staleness in seconds
     */
    function updateTokenStaleness(address token, uint256 maxStaleness) external onlyOwner {
        require(priceFeeds[token].isSupported, "PriceOracle: Token not supported");
        require(maxStaleness > 0, "PriceOracle: Invalid staleness");
        
        priceFeeds[token].maxStaleness = maxStaleness;
    }
    
    /**
     * @dev Pause contract in emergency
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpause contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Get price feed information for a token
     * @param token Token address
     * @return aggregator Aggregator address
     * @return isSupported Whether token is supported
     * @return maxStaleness Maximum staleness in seconds
     * @return lastUpdateTime Last update timestamp
     */
    function getPriceFeedInfo(address token) 
        external 
        view 
        returns (
            address aggregator,
            bool isSupported,
            uint256 maxStaleness,
            uint256 lastUpdateTime
        ) 
    {
        PriceFeed memory feed = priceFeeds[token];
        return (
            address(feed.aggregator),
            feed.isSupported,
            feed.maxStaleness,
            feed.lastUpdateTime
        );
    }
}

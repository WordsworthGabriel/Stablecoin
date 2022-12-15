// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IPriceOracle
 * @dev Interface for price oracle functionality
 * @author Stablecoin Protocol Team
 */
interface IPriceOracle {
    /**
     * @dev Get the latest price of a token in USD
     * @param token Token address
     * @return price Price in USD (18 decimals)
     * @return timestamp Timestamp of the price update
     */
    function getPrice(address token) external view returns (uint256 price, uint256 timestamp);
    
    /**
     * @dev Get the latest price of a token in USD with staleness check
     * @param token Token address
     * @param maxStaleness Maximum allowed staleness in seconds
     * @return price Price in USD (18 decimals)
     */
    function getPriceWithStalenessCheck(address token, uint256 maxStaleness) 
        external 
        view 
        returns (uint256 price);
    
    /**
     * @dev Update price for a token
     * @param token Token address
     * @param price New price in USD (18 decimals)
     */
    function updatePrice(address token, uint256 price) external;
    
    /**
     * @dev Check if a token is supported
     * @param token Token address
     * @return supported True if token is supported
     */
    function isTokenSupported(address token) external view returns (bool supported);
    
    /**
     * @dev Add a new token to the oracle
     * @param token Token address
     * @param price Initial price in USD (18 decimals)
     */
    function addToken(address token, uint256 price) external;
    
    /**
     * @dev Remove a token from the oracle
     * @param token Token address
     */
    function removeToken(address token) external;
    
    /**
     * @dev Get the maximum staleness for price updates
     * @return staleness Maximum staleness in seconds
     */
    function getMaxStaleness() external view returns (uint256 staleness);
    
    /**
     * @dev Set the maximum staleness for price updates
     * @param staleness Maximum staleness in seconds
     */
    function setMaxStaleness(uint256 staleness) external;
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IPriceOracle
 * @dev Interface for price oracle contracts
 */
interface IPriceOracle {
    /**
     * @dev Returns the latest price of a token
     * @param token The token address
     * @return The price in USD (scaled by 1e8)
     */
    function getPrice(address token) external view returns (uint256);

    /**
     * @dev Returns the latest price with timestamp
     * @param token The token address
     * @return price The price in USD (scaled by 1e8)
     * @return timestamp The timestamp of the price
     */
    function getPriceWithTimestamp(address token) external view returns (uint256 price, uint256 timestamp);

    /**
     * @dev Updates the price of a token
     * @param token The token address
     * @param price The new price in USD (scaled by 1e8)
     */
    function updatePrice(address token, uint256 price) external;

    /**
     * @dev Returns the decimals of the price feed
     * @return The number of decimals
     */
    function decimals() external view returns (uint8);

    /**
     * @dev Checks if a token is supported
     * @param token The token address
     * @return True if supported
     */
    function isTokenSupported(address token) external view returns (bool);

    /**
     * @dev Adds a new token to the oracle
     * @param token The token address
     * @param priceFeed The price feed address
     */
    function addToken(address token, address priceFeed) external;

    /**
     * @dev Removes a token from the oracle
     * @param token The token address
     */
    function removeToken(address token) external;
}

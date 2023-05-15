// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../contracts/interfaces/ICollateralManager.sol";
import "../contracts/interfaces/IPriceOracle.sol";

/**
 * @title MockCollateralManager
 * @dev Mock implementation for testing
 */
contract MockCollateralManager is ICollateralManager {
    mapping(address => uint256) public userDebt;
    mapping(address => uint256) public userCollateral;
    
    function addCollateral(address user, address collateralToken, uint256 amount) external override {
        userCollateral[user] += amount;
    }
    
    function removeCollateral(address user, address collateralToken, uint256 amount) external override {
        userCollateral[user] -= amount;
    }
    
    function getTotalCollateralValue(address user) external view override returns (uint256) {
        return userCollateral[user] * 2000; // Mock ETH price
    }
    
    function getTotalDebt(address user) external view override returns (uint256) {
        return userDebt[user];
    }
    
    function getCollateralizationRatio(address user) external view override returns (uint256) {
        uint256 collateral = userCollateral[user] * 2000;
        uint256 debt = userDebt[user];
        if (debt == 0) return type(uint256).max;
        return (collateral * 10000) / debt;
    }
    
    function canMint(address user, uint256 amount) external view override returns (bool) {
        uint256 collateral = userCollateral[user] * 2000;
        uint256 newDebt = userDebt[user] + amount;
        return (collateral * 10000) / newDebt >= 15000;
    }
    
    function isLiquidatable(address user) external view override returns (bool) {
        uint256 ratio = this.getCollateralizationRatio(user);
        return ratio < 12000 && ratio > 0;
    }
    
    function liquidate(address user, address collateralToken, uint256 amount) external override {
        // Mock liquidation
    }
    
    function setUserDebt(address user, uint256 debt) external {
        userDebt[user] = debt;
    }
    
    function setUserCollateral(address user, uint256 collateral) external {
        userCollateral[user] = collateral;
    }
}

/**
 * @title MockPriceOracle
 * @dev Mock implementation for testing
 */
contract MockPriceOracle is IPriceOracle {
    mapping(address => uint256) public prices;
    mapping(address => uint256) public timestamps;
    
    function getPrice(address token) external view override returns (uint256 price, uint256 timestamp) {
        price = prices[token] > 0 ? prices[token] : 2000 * 10**18; // Default ETH price
        timestamp = timestamps[token] > 0 ? timestamps[token] : block.timestamp;
    }
    
    function getPriceWithStalenessCheck(address token, uint256 maxStaleness) 
        external 
        view 
        override 
        returns (uint256 price) 
    {
        (price, uint256 timestamp) = this.getPrice(token);
        require(block.timestamp - timestamp <= maxStaleness, "Price too stale");
    }
    
    function updatePrice(address token, uint256 price) external override {
        prices[token] = price;
        timestamps[token] = block.timestamp;
    }
    
    function isTokenSupported(address token) external view override returns (bool) {
        return true;
    }
    
    function addToken(address token, uint256 price) external override {
        prices[token] = price;
        timestamps[token] = block.timestamp;
    }
    
    function removeToken(address token) external override {
        prices[token] = 0;
    }
    
    function getMaxStaleness() external view override returns (uint256) {
        return 3600; // 1 hour
    }
    
    function setMaxStaleness(uint256 staleness) external override {
        // Mock implementation
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../utils/MathUtils.sol";

/**
 * @title ValidationHelper
 * @dev Helper contract for validation functions
 * @author Stablecoin Protocol Team
 */
library ValidationHelper {
    using MathUtils for uint256;
    
    // Constants
    uint256 public constant MIN_COLLATERAL_RATIO = 10000; // 100%
    uint256 public constant MAX_COLLATERAL_RATIO = 100000; // 1000%
    uint256 public constant MIN_COLLATERAL_FACTOR = 1000; // 10%
    uint256 public constant MAX_COLLATERAL_FACTOR = 10000; // 100%
    uint256 public constant MIN_LIQUIDATION_PENALTY = 100; // 1%
    uint256 public constant MAX_LIQUIDATION_PENALTY = 2000; // 20%
    
    /**
     * @dev Validate collateral ratio
     * @param ratio Collateral ratio in basis points
     * @return valid True if ratio is valid
     */
    function isValidCollateralRatio(uint256 ratio) internal pure returns (bool valid) {
        return ratio >= MIN_COLLATERAL_RATIO && ratio <= MAX_COLLATERAL_RATIO;
    }
    
    /**
     * @dev Validate collateral factor
     * @param factor Collateral factor in basis points
     * @return valid True if factor is valid
     */
    function isValidCollateralFactor(uint256 factor) internal pure returns (bool valid) {
        return factor >= MIN_COLLATERAL_FACTOR && factor <= MAX_COLLATERAL_FACTOR;
    }
    
    /**
     * @dev Validate liquidation penalty
     * @param penalty Liquidation penalty in basis points
     * @return valid True if penalty is valid
     */
    function isValidLiquidationPenalty(uint256 penalty) internal pure returns (bool valid) {
        return penalty >= MIN_LIQUIDATION_PENALTY && penalty <= MAX_LIQUIDATION_PENALTY;
    }
    
    /**
     * @dev Validate liquidation threshold
     * @param threshold Liquidation threshold in basis points
     * @param collateralFactor Collateral factor in basis points
     * @return valid True if threshold is valid
     */
    function isValidLiquidationThreshold(uint256 threshold, uint256 collateralFactor) 
        internal 
        pure 
        returns (bool valid) 
    {
        return threshold >= MIN_COLLATERAL_FACTOR && 
               threshold <= collateralFactor && 
               threshold <= MAX_COLLATERAL_FACTOR;
    }
    
    /**
     * @dev Validate fee percentage
     * @param fee Fee in basis points
     * @param maxFee Maximum allowed fee in basis points
     * @return valid True if fee is valid
     */
    function isValidFee(uint256 fee, uint256 maxFee) internal pure returns (bool valid) {
        return fee <= maxFee;
    }
    
    /**
     * @dev Validate price staleness
     * @param timestamp Price timestamp
     * @param maxStaleness Maximum allowed staleness in seconds
     * @return valid True if price is not stale
     */
    function isPriceNotStale(uint256 timestamp, uint256 maxStaleness) 
        internal 
        view 
        returns (bool valid) 
    {
        return block.timestamp - timestamp <= maxStaleness;
    }
    
    /**
     * @dev Validate address is not zero
     * @param addr Address to validate
     * @return valid True if address is not zero
     */
    function isNotZeroAddress(address addr) internal pure returns (bool valid) {
        return addr != address(0);
    }
    
    /**
     * @dev Validate amount is positive
     * @param amount Amount to validate
     * @return valid True if amount is positive
     */
    function isPositiveAmount(uint256 amount) internal pure returns (bool valid) {
        return amount > 0;
    }
    
    /**
     * @dev Validate array lengths match
     * @param array1 First array length
     * @param array2 Second array length
     * @return valid True if lengths match
     */
    function arrayLengthsMatch(uint256 array1, uint256 array2) internal pure returns (bool valid) {
        return array1 == array2;
    }
    
    /**
     * @dev Validate collateralization ratio is safe
     * @param collateralValue Total collateral value
     * @param debt Total debt
     * @param minRatio Minimum required ratio
     * @return safe True if ratio is safe
     */
    function isCollateralizationSafe(
        uint256 collateralValue,
        uint256 debt,
        uint256 minRatio
    ) internal pure returns (bool safe) {
        if (debt == 0) return true;
        uint256 ratio = (collateralValue * 10000) / debt;
        return ratio >= minRatio;
    }
    
    /**
     * @dev Validate position is liquidatable
     * @param collateralValue Total collateral value
     * @param debt Total debt
     * @param liquidationThreshold Liquidation threshold
     * @return liquidatable True if position can be liquidated
     */
    function isPositionLiquidatable(
        uint256 collateralValue,
        uint256 debt,
        uint256 liquidationThreshold
    ) internal pure returns (bool liquidatable) {
        if (debt == 0) return false;
        uint256 ratio = (collateralValue * 10000) / debt;
        return ratio < liquidationThreshold;
    }
    
    /**
     * @dev Validate price is within reasonable bounds
     * @param price Price to validate
     * @param minPrice Minimum expected price
     * @param maxPrice Maximum expected price
     * @return valid True if price is within bounds
     */
    function isPriceWithinBounds(
        uint256 price,
        uint256 minPrice,
        uint256 maxPrice
    ) internal pure returns (bool valid) {
        return price >= minPrice && price <= maxPrice;
    }
    
    /**
     * @dev Validate time window
     * @param startTime Start time
     * @param endTime End time
     * @param minDuration Minimum duration in seconds
     * @return valid True if time window is valid
     */
    function isValidTimeWindow(
        uint256 startTime,
        uint256 endTime,
        uint256 minDuration
    ) internal pure returns (bool valid) {
        return endTime > startTime && (endTime - startTime) >= minDuration;
    }
    
    /**
     * @dev Validate percentage is within bounds
     * @param percentage Percentage in basis points
     * @param maxPercentage Maximum percentage in basis points
     * @return valid True if percentage is valid
     */
    function isValidPercentage(uint256 percentage, uint256 maxPercentage) 
        internal 
        pure 
        returns (bool valid) 
    {
        return percentage <= maxPercentage;
    }
    
    /**
     * @dev Validate array is not empty
     * @param length Array length
     * @return valid True if array is not empty
     */
    function isNotEmptyArray(uint256 length) internal pure returns (bool valid) {
        return length > 0;
    }
    
    /**
     * @dev Validate string is not empty
     * @param str String to validate
     * @return valid True if string is not empty
     */
    function isNotEmptyString(string memory str) internal pure returns (bool valid) {
        return bytes(str).length > 0;
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title MathUtils
 * @dev Mathematical utility functions for safe arithmetic operations
 * @author Stablecoin Protocol Team
 */
library MathUtils {
    /**
     * @dev Multiply two numbers and divide by a third number with precision
     * @param a First number
     * @param b Second number
     * @param c Divisor
     * @return result Result of (a * b) / c
     */
    function mulDiv(uint256 a, uint256 b, uint256 c) internal pure returns (uint256 result) {
        require(c > 0, "MathUtils: Division by zero");
        
        // Handle overflow by using assembly for 256-bit multiplication
        assembly {
            let z := mul(a, b)
            result := div(z, c)
        }
    }
    
    /**
     * @dev Calculate percentage of a number
     * @param amount Base amount
     * @param percentage Percentage (in basis points, e.g., 1500 = 15%)
     * @return result Percentage of the amount
     */
    function calculatePercentage(uint256 amount, uint256 percentage) internal pure returns (uint256 result) {
        require(percentage <= 10000, "MathUtils: Percentage too high");
        return mulDiv(amount, percentage, 10000);
    }
    
    /**
     * @dev Calculate compound interest
     * @param principal Principal amount
     * @param rate Interest rate (in basis points per period)
     * @param periods Number of periods
     * @return result Final amount after compound interest
     */
    function compoundInterest(uint256 principal, uint256 rate, uint256 periods) 
        internal 
        pure 
        returns (uint256 result) 
    {
        require(rate <= 10000, "MathUtils: Rate too high");
        
        if (periods == 0) {
            return principal;
        }
        
        result = principal;
        for (uint256 i = 0; i < periods; i++) {
            result = result + calculatePercentage(result, rate);
        }
    }
    
    /**
     * @dev Calculate square root using Babylonian method
     * @param x Number to calculate square root of
     * @return result Square root of x
     */
    function sqrt(uint256 x) internal pure returns (uint256 result) {
        if (x == 0) {
            return 0;
        }
        
        uint256 z = (x + 1) / 2;
        uint256 y = x;
        
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
        
        return y;
    }
    
    /**
     * @dev Calculate minimum of two numbers
     * @param a First number
     * @param b Second number
     * @return result Minimum of a and b
     */
    function min(uint256 a, uint256 b) internal pure returns (uint256 result) {
        return a < b ? a : b;
    }
    
    /**
     * @dev Calculate maximum of two numbers
     * @param a First number
     * @param b Second number
     * @return result Maximum of a and b
     */
    function max(uint256 a, uint256 b) internal pure returns (uint256 result) {
        return a > b ? a : b;
    }
    
    /**
     * @dev Calculate absolute difference between two numbers
     * @param a First number
     * @param b Second number
     * @return result Absolute difference |a - b|
     */
    function absDiff(uint256 a, uint256 b) internal pure returns (uint256 result) {
        return a > b ? a - b : b - a;
    }
    
    /**
     * @dev Check if a number is within a range
     * @param value Value to check
     * @param minValue Minimum value (inclusive)
     * @param maxValue Maximum value (inclusive)
     * @return result True if value is within range
     */
    function isWithinRange(uint256 value, uint256 minValue, uint256 maxValue) 
        internal 
        pure 
        returns (bool result) 
    {
        return value >= minValue && value <= maxValue;
    }
    
    /**
     * @dev Calculate weighted average
     * @param values Array of values
     * @param weights Array of weights (must sum to 10000)
     * @return result Weighted average
     */
    function weightedAverage(uint256[] memory values, uint256[] memory weights) 
        internal 
        pure 
        returns (uint256 result) 
    {
        require(values.length == weights.length, "MathUtils: Array length mismatch");
        require(values.length > 0, "MathUtils: Empty arrays");
        
        uint256 totalWeight = 0;
        uint256 weightedSum = 0;
        
        for (uint256 i = 0; i < values.length; i++) {
            totalWeight += weights[i];
            weightedSum += mulDiv(values[i], weights[i], 10000);
        }
        
        require(totalWeight == 10000, "MathUtils: Weights must sum to 10000");
        return weightedSum;
    }
}

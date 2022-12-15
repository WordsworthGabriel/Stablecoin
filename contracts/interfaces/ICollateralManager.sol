// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ICollateralManager
 * @dev Interface for collateral management functionality
 * @author Stablecoin Protocol Team
 */
interface ICollateralManager {
    /**
     * @dev Add collateral for a user
     * @param user User address
     * @param collateralToken Collateral token address
     * @param amount Amount of collateral to add
     */
    function addCollateral(address user, address collateralToken, uint256 amount) external;
    
    /**
     * @dev Remove collateral for a user
     * @param user User address
     * @param collateralToken Collateral token address
     * @param amount Amount of collateral to remove
     */
    function removeCollateral(address user, address collateralToken, uint256 amount) external;
    
    /**
     * @dev Get total collateral value for a user in USD
     * @param user User address
     * @return value Total collateral value in USD (18 decimals)
     */
    function getTotalCollateralValue(address user) external view returns (uint256 value);
    
    /**
     * @dev Get total debt for a user in USD
     * @param user User address
     * @return debt Total debt in USD (18 decimals)
     */
    function getTotalDebt(address user) external view returns (uint256 debt);
    
    /**
     * @dev Get collateralization ratio for a user
     * @param user User address
     * @return ratio Collateralization ratio (in basis points)
     */
    function getCollateralizationRatio(address user) external view returns (uint256 ratio);
    
    /**
     * @dev Check if user can mint additional tokens
     * @param user User address
     * @param amount Amount to mint
     * @return canMint True if user can mint
     */
    function canMint(address user, uint256 amount) external view returns (bool canMint);
    
    /**
     * @dev Check if user's position is liquidatable
     * @param user User address
     * @return liquidatable True if position can be liquidated
     */
    function isLiquidatable(address user) external view returns (bool liquidatable);
    
    /**
     * @dev Liquidate a user's position
     * @param user User address
     * @param collateralToken Collateral token to liquidate
     * @param amount Amount of collateral to liquidate
     */
    function liquidate(address user, address collateralToken, uint256 amount) external;
}

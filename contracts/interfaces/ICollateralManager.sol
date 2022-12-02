// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ICollateralManager
 * @dev Interface for managing collateral assets
 */
interface ICollateralManager {
    /**
     * @dev Adds collateral to a position
     * @param user The user address
     * @param collateralToken The collateral token address
     * @param amount The amount to add
     */
    function addCollateral(address user, address collateralToken, uint256 amount) external;

    /**
     * @dev Removes collateral from a position
     * @param user The user address
     * @param collateralToken The collateral token address
     * @param amount The amount to remove
     */
    function removeCollateral(address user, address collateralToken, uint256 amount) external;

    /**
     * @dev Returns the collateral balance of a user
     * @param user The user address
     * @param collateralToken The collateral token address
     * @return The collateral balance
     */
    function getCollateralBalance(address user, address collateralToken) external view returns (uint256);

    /**
     * @dev Returns the total collateral value of a user
     * @param user The user address
     * @return The total collateral value in USD
     */
    function getTotalCollateralValue(address user) external view returns (uint256);

    /**
     * @dev Returns the collateralization ratio of a user
     * @param user The user address
     * @return The collateralization ratio (in basis points)
     */
    function getCollateralizationRatio(address user) external view returns (uint256);

    /**
     * @dev Checks if a position is liquidatable
     * @param user The user address
     * @return True if liquidatable
     */
    function isLiquidatable(address user) external view returns (bool);

    /**
     * @dev Liquidates a position
     * @param user The user address
     * @param collateralToken The collateral token to liquidate
     * @param amount The amount to liquidate
     */
    function liquidate(address user, address collateralToken, uint256 amount) external;

    /**
     * @dev Returns the minimum collateralization ratio
     * @return The minimum ratio (in basis points)
     */
    function getMinCollateralizationRatio() external view returns (uint256);

    /**
     * @dev Sets the minimum collateralization ratio
     * @param ratio The new minimum ratio (in basis points)
     */
    function setMinCollateralizationRatio(uint256 ratio) external;
}

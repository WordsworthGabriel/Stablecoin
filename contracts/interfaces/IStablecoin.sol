// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IStablecoin
 * @dev Interface for the main stablecoin contract
 * @author Stablecoin Protocol Team
 */
interface IStablecoin {
    /**
     * @dev Mint stablecoins to a user
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) external;
    
    /**
     * @dev Burn stablecoins from a user
     * @param from Address to burn tokens from
     * @param amount Amount of tokens to burn
     */
    function burn(address from, uint256 amount) external;
    
    /**
     * @dev Get current collateralization ratio for a user
     * @param user User address
     * @return ratio Current collateralization ratio (in basis points)
     */
    function getCollateralizationRatio(address user) external view returns (uint256 ratio);
    
    /**
     * @dev Check if user can mint additional tokens
     * @param user User address
     * @param amount Amount to mint
     * @return canMint True if user can mint
     */
    function canMint(address user, uint256 amount) external view returns (bool canMint);
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IStablecoin
 * @dev Interface for the stablecoin contract
 */
interface IStablecoin {
    /**
     * @dev Mints stablecoins to a user
     * @param to The address to mint to
     * @param amount The amount to mint
     */
    function mint(address to, uint256 amount) external;

    /**
     * @dev Burns stablecoins from a user
     * @param from The address to burn from
     * @param amount The amount to burn
     */
    function burn(address from, uint256 amount) external;

    /**
     * @dev Returns the total supply of stablecoins
     * @return The total supply
     */
    function totalSupply() external view returns (uint256);

    /**
     * @dev Returns the balance of a user
     * @param account The user address
     * @return The balance
     */
    function balanceOf(address account) external view returns (uint256);

    /**
     * @dev Transfers stablecoins between users
     * @param to The recipient address
     * @param amount The amount to transfer
     * @return Success status
     */
    function transfer(address to, uint256 amount) external returns (bool);

    /**
     * @dev Approves a spender to spend stablecoins
     * @param spender The spender address
     * @param amount The amount to approve
     * @return Success status
     */
    function approve(address spender, uint256 amount) external returns (bool);

    /**
     * @dev Returns the allowance of a spender
     * @param owner The owner address
     * @param spender The spender address
     * @return The allowance
     */
    function allowance(address owner, address spender) external view returns (uint256);

    /**
     * @dev Transfers stablecoins on behalf of another user
     * @param from The sender address
     * @param to The recipient address
     * @param amount The amount to transfer
     * @return Success status
     */
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

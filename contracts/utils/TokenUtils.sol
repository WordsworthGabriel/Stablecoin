// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/Address.sol";

/**
 * @title TokenUtils
 * @dev Utility functions for token operations
 * @author Stablecoin Protocol Team
 */
library TokenUtils {
    using SafeERC20 for IERC20;
    using Address for address;
    
    /**
     * @dev Safely transfer tokens from one address to another
     * @param token Token contract address
     * @param from Source address
     * @param to Destination address
     * @param amount Amount to transfer
     */
    function safeTransferFrom(
        address token,
        address from,
        address to,
        uint256 amount
    ) internal {
        IERC20(token).safeTransferFrom(from, to, amount);
    }
    
    /**
     * @dev Safely transfer tokens to an address
     * @param token Token contract address
     * @param to Destination address
     * @param amount Amount to transfer
     */
    function safeTransfer(address token, address to, uint256 amount) internal {
        IERC20(token).safeTransfer(to, amount);
    }
    
    /**
     * @dev Get token balance of an address
     * @param token Token contract address
     * @param account Account address
     * @return balance Token balance
     */
    function getBalance(address token, address account) internal view returns (uint256 balance) {
        return IERC20(token).balanceOf(account);
    }
    
    /**
     * @dev Get token allowance
     * @param token Token contract address
     * @param owner Owner address
     * @param spender Spender address
     * @return allowance Token allowance
     */
    function getAllowance(address token, address owner, address spender) 
        internal 
        view 
        returns (uint256 allowance) 
    {
        return IERC20(token).allowance(owner, spender);
    }
    
    /**
     * @dev Check if token is a contract
     * @param token Token address
     * @return isContract True if token is a contract
     */
    function isContract(address token) internal view returns (bool isContract) {
        return token.isContract();
    }
    
    /**
     * @dev Get token decimals
     * @param token Token contract address
     * @return decimals Token decimals
     */
    function getDecimals(address token) internal view returns (uint8 decimals) {
        try IERC20(token).decimals() returns (uint8 dec) {
            return dec;
        } catch {
            return 18; // Default to 18 decimals
        }
    }
    
    /**
     * @dev Get token symbol
     * @param token Token contract address
     * @return symbol Token symbol
     */
    function getSymbol(address token) internal view returns (string memory symbol) {
        try IERC20(token).symbol() returns (string memory sym) {
            return sym;
        } catch {
            return "UNKNOWN";
        }
    }
    
    /**
     * @dev Get token name
     * @param token Token contract address
     * @return name Token name
     */
    function getName(address token) internal view returns (string memory name) {
        try IERC20(token).name() returns (string memory n) {
            return n;
        } catch {
            return "Unknown Token";
        }
    }
    
    /**
     * @dev Check if token supports the ERC20 interface
     * @param token Token contract address
     * @return supported True if token supports ERC20
     */
    function supportsERC20(address token) internal view returns (bool supported) {
        try IERC20(token).totalSupply() returns (uint256) {
            return true;
        } catch {
            return false;
        }
    }
    
    /**
     * @dev Calculate token amount with decimals
     * @param amount Amount in token units
     * @param decimals Token decimals
     * @return scaledAmount Amount scaled by decimals
     */
    function scaleAmount(uint256 amount, uint8 decimals) internal pure returns (uint256 scaledAmount) {
        if (decimals >= 18) {
            return amount * (10**(decimals - 18));
        } else {
            return amount / (10**(18 - decimals));
        }
    }
    
    /**
     * @dev Normalize token amount to 18 decimals
     * @param amount Amount in token units
     * @param decimals Token decimals
     * @return normalizedAmount Amount normalized to 18 decimals
     */
    function normalizeAmount(uint256 amount, uint8 decimals) internal pure returns (uint256 normalizedAmount) {
        if (decimals >= 18) {
            return amount / (10**(decimals - 18));
        } else {
            return amount * (10**(18 - decimals));
        }
    }
    
    /**
     * @dev Check if two tokens are the same
     * @param token1 First token address
     * @param token2 Second token address
     * @return same True if tokens are the same
     */
    function isSameToken(address token1, address token2) internal pure returns (bool same) {
        return token1 == token2;
    }
    
    /**
     * @dev Check if token balance is sufficient
     * @param token Token contract address
     * @param account Account address
     * @param requiredAmount Required amount
     * @return sufficient True if balance is sufficient
     */
    function hasSufficientBalance(
        address token,
        address account,
        uint256 requiredAmount
    ) internal view returns (bool sufficient) {
        return getBalance(token, account) >= requiredAmount;
    }
    
    /**
     * @dev Check if allowance is sufficient
     * @param token Token contract address
     * @param owner Owner address
     * @param spender Spender address
     * @param requiredAmount Required amount
     * @return sufficient True if allowance is sufficient
     */
    function hasSufficientAllowance(
        address token,
        address owner,
        address spender,
        uint256 requiredAmount
    ) internal view returns (bool sufficient) {
        return getAllowance(token, owner, spender) >= requiredAmount;
    }
    
    /**
     * @dev Get token info
     * @param token Token contract address
     * @return name Token name
     * @return symbol Token symbol
     * @return decimals Token decimals
     * @return totalSupply Total supply
     */
    function getTokenInfo(address token) 
        internal 
        view 
        returns (
            string memory name,
            string memory symbol,
            uint8 decimals,
            uint256 totalSupply
        ) 
    {
        name = getName(token);
        symbol = getSymbol(token);
        decimals = getDecimals(token);
        
        try IERC20(token).totalSupply() returns (uint256 supply) {
            totalSupply = supply;
        } catch {
            totalSupply = 0;
        }
    }
}

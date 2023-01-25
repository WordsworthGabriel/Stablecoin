// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title GovernanceToken
 * @dev Governance token for the stablecoin protocol
 * @author Stablecoin Protocol Team
 */
contract GovernanceToken is ERC20, ERC20Votes, Ownable, Pausable {
    // Maximum supply
    uint256 public constant MAX_SUPPLY = 100_000_000 * 10**18; // 100 million tokens
    
    // Minting cap per period
    uint256 public mintingCap = 1_000_000 * 10**18; // 1 million tokens per period
    uint256 public mintingPeriod = 30 days;
    uint256 public lastMintingTime;
    uint256 public mintedThisPeriod;
    
    // Events
    event TokensMinted(address indexed to, uint256 amount);
    event MintingCapUpdated(uint256 newCap);
    event MintingPeriodUpdated(uint256 newPeriod);
    
    // Modifiers
    modifier onlyWhenNotPaused() {
        require(!paused(), "GovernanceToken: Contract is paused");
        _;
    }
    
    constructor(
        string memory name,
        string memory symbol,
        address initialOwner
    ) ERC20(name, symbol) ERC20Permit(name) {
        _transferOwnership(initialOwner);
        
        // Mint initial supply to owner
        _mint(initialOwner, 10_000_000 * 10**18); // 10% of max supply
        lastMintingTime = block.timestamp;
    }
    
    /**
     * @dev Mint governance tokens (only owner)
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) external onlyOwner onlyWhenNotPaused {
        require(to != address(0), "GovernanceToken: Invalid address");
        require(amount > 0, "GovernanceToken: Amount must be greater than zero");
        require(totalSupply() + amount <= MAX_SUPPLY, "GovernanceToken: Exceeds max supply");
        
        // Check minting cap
        if (block.timestamp >= lastMintingTime + mintingPeriod) {
            mintedThisPeriod = 0;
            lastMintingTime = block.timestamp;
        }
        
        require(mintedThisPeriod + amount <= mintingCap, "GovernanceToken: Exceeds minting cap");
        
        mintedThisPeriod += amount;
        _mint(to, amount);
        
        emit TokensMinted(to, amount);
    }
    
    /**
     * @dev Update minting cap
     * @param newCap New minting cap per period
     */
    function updateMintingCap(uint256 newCap) external onlyOwner {
        require(newCap > 0, "GovernanceToken: Invalid cap");
        mintingCap = newCap;
        emit MintingCapUpdated(newCap);
    }
    
    /**
     * @dev Update minting period
     * @param newPeriod New minting period in seconds
     */
    function updateMintingPeriod(uint256 newPeriod) external onlyOwner {
        require(newPeriod > 0, "GovernanceToken: Invalid period");
        mintingPeriod = newPeriod;
        emit MintingPeriodUpdated(newPeriod);
    }
    
    /**
     * @dev Pause contract
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpause contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Get remaining mintable tokens for current period
     * @return remaining Remaining tokens that can be minted
     */
    function getRemainingMintable() external view returns (uint256 remaining) {
        if (block.timestamp >= lastMintingTime + mintingPeriod) {
            return mintingCap;
        }
        return mintingCap - mintedThisPeriod;
    }
    
    // Override required functions for ERC20Votes
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Votes) {
        super._beforeTokenTransfer(from, to, amount);
    }
    
    function _afterTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Votes) {
        super._afterTokenTransfer(from, to, amount);
    }
}

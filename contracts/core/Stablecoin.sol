// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "../interfaces/IStablecoin.sol";
import "../interfaces/ICollateralManager.sol";
import "../interfaces/IPriceOracle.sol";

/**
 * @title Stablecoin
 * @dev Main stablecoin contract implementing ERC20 with mint/burn functionality
 * @author Stablecoin Protocol Team
 */
contract Stablecoin is ERC20, Ownable, Pausable, ReentrancyGuard, IStablecoin {
    // Maximum supply cap for safety
    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 10**18; // 1 billion tokens
    
    // Collateral manager contract
    ICollateralManager public collateralManager;
    
    // Price oracle contract
    IPriceOracle public priceOracle;
    
    // Minimum collateralization ratio (e.g., 150% = 15000)
    uint256 public minCollateralRatio = 15000; // 150%
    
    // Minting fee (basis points, e.g., 50 = 0.5%)
    uint256 public mintingFee = 50;
    
    // Burning fee (basis points, e.g., 30 = 0.3%)
    uint256 public burningFee = 30;
    
    // Fee recipient address
    address public feeRecipient;
    
    // Events
    event Mint(address indexed user, uint256 amount, uint256 fee);
    event Burn(address indexed user, uint256 amount, uint256 fee);
    event CollateralManagerUpdated(address indexed newManager);
    event PriceOracleUpdated(address indexed newOracle);
    event MinCollateralRatioUpdated(uint256 newRatio);
    event FeesUpdated(uint256 mintingFee, uint256 burningFee);
    event FeeRecipientUpdated(address indexed newRecipient);
    
    // Modifiers
    modifier onlyCollateralManager() {
        require(msg.sender == address(collateralManager), "Stablecoin: Only collateral manager");
        _;
    }
    
    modifier validAmount(uint256 amount) {
        require(amount > 0, "Stablecoin: Amount must be greater than zero");
        _;
    }
    
    constructor(
        string memory name,
        string memory symbol,
        address _collateralManager,
        address _priceOracle,
        address _feeRecipient
    ) ERC20(name, symbol) {
        require(_collateralManager != address(0), "Stablecoin: Invalid collateral manager");
        require(_priceOracle != address(0), "Stablecoin: Invalid price oracle");
        require(_feeRecipient != address(0), "Stablecoin: Invalid fee recipient");
        
        collateralManager = ICollateralManager(_collateralManager);
        priceOracle = IPriceOracle(_priceOracle);
        feeRecipient = _feeRecipient;
    }
    
    /**
     * @dev Mint stablecoins to a user (only callable by collateral manager)
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) 
        external 
        override 
        onlyCollateralManager 
        whenNotPaused 
        nonReentrant 
        validAmount(amount) 
    {
        require(totalSupply() + amount <= MAX_SUPPLY, "Stablecoin: Exceeds max supply");
        
        uint256 fee = (amount * mintingFee) / 10000;
        uint256 netAmount = amount - fee;
        
        _mint(to, netAmount);
        if (fee > 0) {
            _mint(feeRecipient, fee);
        }
        
        emit Mint(to, netAmount, fee);
    }
    
    /**
     * @dev Burn stablecoins from a user (only callable by collateral manager)
     * @param from Address to burn tokens from
     * @param amount Amount of tokens to burn
     */
    function burn(address from, uint256 amount) 
        external 
        override 
        onlyCollateralManager 
        whenNotPaused 
        nonReentrant 
        validAmount(amount) 
    {
        require(balanceOf(from) >= amount, "Stablecoin: Insufficient balance");
        
        uint256 fee = (amount * burningFee) / 10000;
        uint256 netAmount = amount - fee;
        
        _burn(from, netAmount);
        if (fee > 0) {
            _burn(from, fee);
            _mint(feeRecipient, fee);
        }
        
        emit Burn(from, netAmount, fee);
    }
    
    /**
     * @dev Update collateral manager address
     * @param newManager New collateral manager address
     */
    function updateCollateralManager(address newManager) external onlyOwner {
        require(newManager != address(0), "Stablecoin: Invalid address");
        collateralManager = ICollateralManager(newManager);
        emit CollateralManagerUpdated(newManager);
    }
    
    /**
     * @dev Update price oracle address
     * @param newOracle New price oracle address
     */
    function updatePriceOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "Stablecoin: Invalid address");
        priceOracle = IPriceOracle(newOracle);
        emit PriceOracleUpdated(newOracle);
    }
    
    /**
     * @dev Update minimum collateralization ratio
     * @param newRatio New minimum collateralization ratio (in basis points)
     */
    function updateMinCollateralRatio(uint256 newRatio) external onlyOwner {
        require(newRatio >= 10000, "Stablecoin: Ratio must be at least 100%");
        minCollateralRatio = newRatio;
        emit MinCollateralRatioUpdated(newRatio);
    }
    
    /**
     * @dev Update minting and burning fees
     * @param newMintingFee New minting fee (basis points)
     * @param newBurningFee New burning fee (basis points)
     */
    function updateFees(uint256 newMintingFee, uint256 newBurningFee) external onlyOwner {
        require(newMintingFee <= 1000, "Stablecoin: Minting fee too high"); // Max 10%
        require(newBurningFee <= 1000, "Stablecoin: Burning fee too high"); // Max 10%
        
        mintingFee = newMintingFee;
        burningFee = newBurningFee;
        
        emit FeesUpdated(newMintingFee, newBurningFee);
    }
    
    /**
     * @dev Update fee recipient address
     * @param newRecipient New fee recipient address
     */
    function updateFeeRecipient(address newRecipient) external onlyOwner {
        require(newRecipient != address(0), "Stablecoin: Invalid address");
        feeRecipient = newRecipient;
        emit FeeRecipientUpdated(newRecipient);
    }
    
    /**
     * @dev Pause contract in emergency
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
     * @dev Get current collateralization ratio for a user
     * @param user User address
     * @return ratio Current collateralization ratio (in basis points)
     */
    function getCollateralizationRatio(address user) external view returns (uint256 ratio) {
        return collateralManager.getCollateralizationRatio(user);
    }
    
    /**
     * @dev Check if user can mint additional tokens
     * @param user User address
     * @param amount Amount to mint
     * @return canMint True if user can mint
     */
    function canMint(address user, uint256 amount) external view returns (bool canMint) {
        return collateralManager.canMint(user, amount);
    }
}

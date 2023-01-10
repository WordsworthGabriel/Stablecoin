// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "../interfaces/ICollateralManager.sol";
import "../interfaces/IStablecoin.sol";
import "../interfaces/IPriceOracle.sol";
import "../utils/MathUtils.sol";

/**
 * @title CollateralManager
 * @dev Manages collateral deposits and withdrawals for stablecoin minting
 * @author Stablecoin Protocol Team
 */
contract CollateralManager is ICollateralManager, Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    
    // Collateral token information
    struct CollateralInfo {
        bool isSupported;
        uint256 collateralFactor; // Basis points (e.g., 8000 = 80%)
        uint256 liquidationThreshold; // Basis points (e.g., 8500 = 85%)
        uint256 liquidationPenalty; // Basis points (e.g., 800 = 8%)
    }
    
    // User collateral position
    struct CollateralPosition {
        uint256 amount;
        uint256 value; // Value in USD (18 decimals)
    }
    
    // State variables
    IStablecoin public immutable stablecoin;
    IPriceOracle public priceOracle;
    
    // Collateral token configurations
    mapping(address => CollateralInfo) public collateralTokens;
    mapping(address => mapping(address => CollateralPosition)) public userCollaterals;
    mapping(address => uint256) public userDebt;
    
    // Minimum collateralization ratio (basis points)
    uint256 public minCollateralRatio = 15000; // 150%
    
    // Liquidation threshold (basis points)
    uint256 public liquidationThreshold = 12000; // 120%
    
    // Events
    event CollateralAdded(address indexed user, address indexed token, uint256 amount);
    event CollateralRemoved(address indexed user, address indexed token, uint256 amount);
    event CollateralLiquidated(address indexed user, address indexed token, uint256 amount, address indexed liquidator);
    event CollateralTokenAdded(address indexed token, uint256 collateralFactor, uint256 liquidationThreshold);
    event CollateralTokenRemoved(address indexed token);
    event MinCollateralRatioUpdated(uint256 newRatio);
    event LiquidationThresholdUpdated(uint256 newThreshold);
    event PriceOracleUpdated(address indexed newOracle);
    
    // Modifiers
    modifier onlyStablecoin() {
        require(msg.sender == address(stablecoin), "CollateralManager: Only stablecoin contract");
        _;
    }
    
    modifier validAmount(uint256 amount) {
        require(amount > 0, "CollateralManager: Amount must be greater than zero");
        _;
    }
    
    modifier supportedToken(address token) {
        require(collateralTokens[token].isSupported, "CollateralManager: Token not supported");
        _;
    }
    
    constructor(address _stablecoin, address _priceOracle) {
        require(_stablecoin != address(0), "CollateralManager: Invalid stablecoin address");
        require(_priceOracle != address(0), "CollateralManager: Invalid price oracle address");
        
        stablecoin = IStablecoin(_stablecoin);
        priceOracle = IPriceOracle(_priceOracle);
    }
    
    /**
     * @dev Add collateral for a user
     * @param user User address
     * @param collateralToken Collateral token address
     * @param amount Amount of collateral to add
     */
    function addCollateral(address user, address collateralToken, uint256 amount) 
        external 
        override 
        whenNotPaused 
        nonReentrant 
        validAmount(amount) 
        supportedToken(collateralToken) 
    {
        IERC20(collateralToken).safeTransferFrom(msg.sender, address(this), amount);
        
        // Get current price and calculate value
        (uint256 price, ) = priceOracle.getPrice(collateralToken);
        uint256 value = MathUtils.mulDiv(amount, price, 10**18);
        
        // Update user position
        userCollaterals[user][collateralToken].amount += amount;
        userCollaterals[user][collateralToken].value += value;
        
        emit CollateralAdded(user, collateralToken, amount);
    }
    
    /**
     * @dev Remove collateral for a user
     * @param user User address
     * @param collateralToken Collateral token address
     * @param amount Amount of collateral to remove
     */
    function removeCollateral(address user, address collateralToken, uint256 amount) 
        external 
        override 
        whenNotPaused 
        nonReentrant 
        validAmount(amount) 
        supportedToken(collateralToken) 
    {
        require(userCollaterals[user][collateralToken].amount >= amount, "CollateralManager: Insufficient collateral");
        
        // Check if removal would make position unsafe
        uint256 remainingAmount = userCollaterals[user][collateralToken].amount - amount;
        uint256 remainingValue = MathUtils.mulDiv(remainingAmount, priceOracle.getPrice(collateralToken), 10**18);
        
        if (userDebt[user] > 0) {
            uint256 newCollateralValue = getTotalCollateralValue(user) - 
                (userCollaterals[user][collateralToken].value - remainingValue);
            uint256 newRatio = (newCollateralValue * 10000) / userDebt[user];
            require(newRatio >= minCollateralRatio, "CollateralManager: Would make position unsafe");
        }
        
        // Update user position
        userCollaterals[user][collateralToken].amount -= amount;
        userCollaterals[user][collateralToken].value -= MathUtils.mulDiv(amount, priceOracle.getPrice(collateralToken), 10**18);
        
        // Transfer collateral back to user
        IERC20(collateralToken).safeTransfer(user, amount);
        
        emit CollateralRemoved(user, collateralToken, amount);
    }
    
    /**
     * @dev Get total collateral value for a user in USD
     * @param user User address
     * @return value Total collateral value in USD (18 decimals)
     */
    function getTotalCollateralValue(address user) public view override returns (uint256 value) {
        // This would iterate through all supported tokens and sum up values
        // For simplicity, we'll implement a basic version
        // In production, you'd want to maintain a list of user's collateral tokens
        return 0; // Placeholder - would need to implement proper iteration
    }
    
    /**
     * @dev Get total debt for a user in USD
     * @param user User address
     * @return debt Total debt in USD (18 decimals)
     */
    function getTotalDebt(address user) public view override returns (uint256 debt) {
        return userDebt[user];
    }
    
    /**
     * @dev Get collateralization ratio for a user
     * @param user User address
     * @return ratio Collateralization ratio (in basis points)
     */
    function getCollateralizationRatio(address user) public view override returns (uint256 ratio) {
        uint256 totalCollateral = getTotalCollateralValue(user);
        uint256 totalDebt = getTotalDebt(user);
        
        if (totalDebt == 0) {
            return type(uint256).max; // No debt means infinite ratio
        }
        
        return (totalCollateral * 10000) / totalDebt;
    }
    
    /**
     * @dev Check if user can mint additional tokens
     * @param user User address
     * @param amount Amount to mint
     * @return canMint True if user can mint
     */
    function canMint(address user, uint256 amount) public view override returns (bool canMint) {
        uint256 totalCollateral = getTotalCollateralValue(user);
        uint256 totalDebt = getTotalDebt(user);
        uint256 newDebt = totalDebt + amount;
        
        if (totalCollateral == 0) {
            return false;
        }
        
        uint256 newRatio = (totalCollateral * 10000) / newDebt;
        return newRatio >= minCollateralRatio;
    }
    
    /**
     * @dev Check if user's position is liquidatable
     * @param user User address
     * @return liquidatable True if position can be liquidated
     */
    function isLiquidatable(address user) public view override returns (bool liquidatable) {
        uint256 ratio = getCollateralizationRatio(user);
        return ratio < liquidationThreshold && ratio > 0;
    }
    
    /**
     * @dev Liquidate a user's position
     * @param user User address
     * @param collateralToken Collateral token to liquidate
     * @param amount Amount of collateral to liquidate
     */
    function liquidate(address user, address collateralToken, uint256 amount) 
        external 
        override 
        whenNotPaused 
        nonReentrant 
        validAmount(amount) 
        supportedToken(collateralToken) 
    {
        require(isLiquidatable(user), "CollateralManager: Position not liquidatable");
        require(userCollaterals[user][collateralToken].amount >= amount, "CollateralManager: Insufficient collateral");
        
        // Calculate liquidation amount and penalty
        uint256 collateralValue = MathUtils.mulDiv(amount, priceOracle.getPrice(collateralToken), 10**18);
        uint256 penalty = (collateralValue * collateralTokens[collateralToken].liquidationPenalty) / 10000;
        uint256 debtToRepay = collateralValue - penalty;
        
        // Update user position
        userCollaterals[user][collateralToken].amount -= amount;
        userCollaterals[user][collateralToken].value -= collateralValue;
        userDebt[user] -= debtToRepay;
        
        // Transfer collateral to liquidator
        IERC20(collateralToken).safeTransfer(msg.sender, amount);
        
        // Burn stablecoins from liquidator
        stablecoin.burn(msg.sender, debtToRepay);
        
        emit CollateralLiquidated(user, collateralToken, amount, msg.sender);
    }
    
    /**
     * @dev Add a new collateral token
     * @param token Token address
     * @param collateralFactor Collateral factor (basis points)
     * @param liquidationThreshold Liquidation threshold (basis points)
     * @param liquidationPenalty Liquidation penalty (basis points)
     */
    function addCollateralToken(
        address token,
        uint256 collateralFactor,
        uint256 liquidationThreshold,
        uint256 liquidationPenalty
    ) external onlyOwner {
        require(token != address(0), "CollateralManager: Invalid token address");
        require(collateralFactor <= 10000, "CollateralManager: Invalid collateral factor");
        require(liquidationThreshold <= collateralFactor, "CollateralManager: Invalid liquidation threshold");
        
        collateralTokens[token] = CollateralInfo({
            isSupported: true,
            collateralFactor: collateralFactor,
            liquidationThreshold: liquidationThreshold,
            liquidationPenalty: liquidationPenalty
        });
        
        emit CollateralTokenAdded(token, collateralFactor, liquidationThreshold);
    }
    
    /**
     * @dev Remove a collateral token
     * @param token Token address
     */
    function removeCollateralToken(address token) external onlyOwner {
        require(collateralTokens[token].isSupported, "CollateralManager: Token not supported");
        collateralTokens[token].isSupported = false;
        emit CollateralTokenRemoved(token);
    }
    
    /**
     * @dev Update minimum collateralization ratio
     * @param newRatio New minimum collateralization ratio (basis points)
     */
    function updateMinCollateralRatio(uint256 newRatio) external onlyOwner {
        require(newRatio >= 10000, "CollateralManager: Ratio must be at least 100%");
        minCollateralRatio = newRatio;
        emit MinCollateralRatioUpdated(newRatio);
    }
    
    /**
     * @dev Update liquidation threshold
     * @param newThreshold New liquidation threshold (basis points)
     */
    function updateLiquidationThreshold(uint256 newThreshold) external onlyOwner {
        require(newThreshold <= minCollateralRatio, "CollateralManager: Threshold too high");
        liquidationThreshold = newThreshold;
        emit LiquidationThresholdUpdated(newThreshold);
    }
    
    /**
     * @dev Update price oracle
     * @param newOracle New price oracle address
     */
    function updatePriceOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "CollateralManager: Invalid address");
        priceOracle = IPriceOracle(newOracle);
        emit PriceOracleUpdated(newOracle);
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
}

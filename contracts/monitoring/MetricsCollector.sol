// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title MetricsCollector
 * @dev Collects and stores protocol metrics for monitoring and analytics
 */
contract MetricsCollector is Ownable, Pausable, ReentrancyGuard {
    // Struct to store daily metrics
    struct DailyMetrics {
        uint256 totalMinted;
        uint256 totalBurned;
        uint256 totalLiquidations;
        uint256 totalFeesCollected;
        uint256 activeUsers;
        uint256 totalCollateralValue;
        uint256 averageCollateralizationRatio;
        uint256 timestamp;
    }

    // Struct to store user metrics
    struct UserMetrics {
        uint256 totalMinted;
        uint256 totalBurned;
        uint256 totalFeesPaid;
        uint256 lastActivity;
        uint256 activeDays;
    }

    // Mapping to store daily metrics by date
    mapping(uint256 => DailyMetrics) public dailyMetrics;
    
    // Mapping to store user metrics
    mapping(address => UserMetrics) public userMetrics;
    
    // Array to store all daily metric dates
    uint256[] public metricDates;
    
    // Current day's metrics
    DailyMetrics public currentDayMetrics;
    
    // Protocol addresses
    address public stablecoin;
    address public collateralManager;
    address public priceOracle;
    
    // Events
    event MetricsUpdated(
        uint256 indexed date,
        uint256 totalMinted,
        uint256 totalBurned,
        uint256 totalLiquidations
    );
    
    event UserMetricsUpdated(
        address indexed user,
        uint256 totalMinted,
        uint256 totalBurned
    );

    constructor() {
        // Initialize current day metrics
        currentDayMetrics.timestamp = block.timestamp;
    }

    /**
     * @dev Set protocol addresses
     * @param _stablecoin Address of the stablecoin contract
     * @param _collateralManager Address of the collateral manager contract
     * @param _priceOracle Address of the price oracle contract
     */
    function setProtocolAddresses(
        address _stablecoin,
        address _collateralManager,
        address _priceOracle
    ) external onlyOwner {
        stablecoin = _stablecoin;
        collateralManager = _collateralManager;
        priceOracle = _priceOracle;
    }

    /**
     * @dev Record minting event
     * @param user Address of the user
     * @param amount Amount minted
     */
    function recordMint(address user, uint256 amount) external {
        require(msg.sender == stablecoin, "MetricsCollector: Only stablecoin");
        
        _updateCurrentDayMetrics();
        currentDayMetrics.totalMinted += amount;
        
        _updateUserMetrics(user);
        userMetrics[user].totalMinted += amount;
        userMetrics[user].lastActivity = block.timestamp;
        
        emit UserMetricsUpdated(user, userMetrics[user].totalMinted, userMetrics[user].totalBurned);
    }

    /**
     * @dev Record burning event
     * @param user Address of the user
     * @param amount Amount burned
     */
    function recordBurn(address user, uint256 amount) external {
        require(msg.sender == stablecoin, "MetricsCollector: Only stablecoin");
        
        _updateCurrentDayMetrics();
        currentDayMetrics.totalBurned += amount;
        
        _updateUserMetrics(user);
        userMetrics[user].totalBurned += amount;
        userMetrics[user].lastActivity = block.timestamp;
        
        emit UserMetricsUpdated(user, userMetrics[user].totalMinted, userMetrics[user].totalBurned);
    }

    /**
     * @dev Record liquidation event
     * @param user Address of the liquidated user
     * @param collateralAmount Amount of collateral liquidated
     * @param stablecoinAmount Amount of stablecoin debt cleared
     */
    function recordLiquidation(
        address user,
        uint256 collateralAmount,
        uint256 stablecoinAmount
    ) external {
        require(msg.sender == collateralManager, "MetricsCollector: Only collateral manager");
        
        _updateCurrentDayMetrics();
        currentDayMetrics.totalLiquidations += 1;
        
        _updateUserMetrics(user);
        userMetrics[user].lastActivity = block.timestamp;
    }

    /**
     * @dev Record fee collection
     * @param amount Amount of fees collected
     */
    function recordFeeCollection(uint256 amount) external {
        require(msg.sender == stablecoin, "MetricsCollector: Only stablecoin");
        
        _updateCurrentDayMetrics();
        currentDayMetrics.totalFeesCollected += amount;
    }

    /**
     * @dev Update collateral value metrics
     * @param totalValue Total collateral value in USD
     * @param averageRatio Average collateralization ratio
     */
    function updateCollateralMetrics(
        uint256 totalValue,
        uint256 averageRatio
    ) external {
        require(msg.sender == collateralManager, "MetricsCollector: Only collateral manager");
        
        _updateCurrentDayMetrics();
        currentDayMetrics.totalCollateralValue = totalValue;
        currentDayMetrics.averageCollateralizationRatio = averageRatio;
    }

    /**
     * @dev Update active users count
     * @param count Number of active users
     */
    function updateActiveUsers(uint256 count) external {
        require(msg.sender == collateralManager, "MetricsCollector: Only collateral manager");
        
        _updateCurrentDayMetrics();
        currentDayMetrics.activeUsers = count;
    }

    /**
     * @dev Get daily metrics for a specific date
     * @param date Date in YYYYMMDD format
     * @return metrics Daily metrics struct
     */
    function getDailyMetrics(uint256 date) external view returns (DailyMetrics memory) {
        return dailyMetrics[date];
    }

    /**
     * @dev Get user metrics
     * @param user Address of the user
     * @return metrics User metrics struct
     */
    function getUserMetrics(address user) external view returns (UserMetrics memory) {
        return userMetrics[user];
    }

    /**
     * @dev Get all metric dates
     * @return dates Array of all metric dates
     */
    function getAllMetricDates() external view returns (uint256[] memory) {
        return metricDates;
    }

    /**
     * @dev Get metrics for a date range
     * @param startDate Start date in YYYYMMDD format
     * @param endDate End date in YYYYMMDD format
     * @return metrics Array of daily metrics
     */
    function getMetricsRange(
        uint256 startDate,
        uint256 endDate
    ) external view returns (DailyMetrics[] memory) {
        require(startDate <= endDate, "MetricsCollector: Invalid date range");
        
        uint256 count = 0;
        for (uint256 i = 0; i < metricDates.length; i++) {
            if (metricDates[i] >= startDate && metricDates[i] <= endDate) {
                count++;
            }
        }
        
        DailyMetrics[] memory metrics = new DailyMetrics[](count);
        uint256 index = 0;
        
        for (uint256 i = 0; i < metricDates.length; i++) {
            if (metricDates[i] >= startDate && metricDates[i] <= endDate) {
                metrics[index] = dailyMetrics[metricDates[i]];
                index++;
            }
        }
        
        return metrics;
    }

    /**
     * @dev Get protocol summary
     * @return totalMinted Total amount minted
     * @return totalBurned Total amount burned
     * @return totalLiquidations Total number of liquidations
     * @return totalFeesCollected Total fees collected
     * @return activeUsers Current active users
     */
    function getProtocolSummary() external view returns (
        uint256 totalMinted,
        uint256 totalBurned,
        uint256 totalLiquidations,
        uint256 totalFeesCollected,
        uint256 activeUsers
    ) {
        totalMinted = currentDayMetrics.totalMinted;
        totalBurned = currentDayMetrics.totalBurned;
        totalLiquidations = currentDayMetrics.totalLiquidations;
        totalFeesCollected = currentDayMetrics.totalFeesCollected;
        activeUsers = currentDayMetrics.activeUsers;
    }

    /**
     * @dev Update current day metrics
     */
    function _updateCurrentDayMetrics() internal {
        uint256 currentDate = _getCurrentDate();
        
        if (currentDayMetrics.timestamp < currentDate) {
            // Save previous day's metrics
            uint256 previousDate = currentDayMetrics.timestamp;
            dailyMetrics[previousDate] = currentDayMetrics;
            metricDates.push(previousDate);
            
            // Reset current day metrics
            currentDayMetrics = DailyMetrics({
                totalMinted: 0,
                totalBurned: 0,
                totalLiquidations: 0,
                totalFeesCollected: 0,
                activeUsers: 0,
                totalCollateralValue: 0,
                averageCollateralizationRatio: 0,
                timestamp: currentDate
            });
        }
    }

    /**
     * @dev Update user metrics
     * @param user Address of the user
     */
    function _updateUserMetrics(address user) internal {
        if (userMetrics[user].lastActivity == 0) {
            userMetrics[user].activeDays = 1;
        } else {
            uint256 lastActivityDate = _getDateFromTimestamp(userMetrics[user].lastActivity);
            uint256 currentDate = _getCurrentDate();
            
            if (lastActivityDate < currentDate) {
                userMetrics[user].activeDays += 1;
            }
        }
    }

    /**
     * @dev Get current date in YYYYMMDD format
     * @return date Current date
     */
    function _getCurrentDate() internal view returns (uint256) {
        return _getDateFromTimestamp(block.timestamp);
    }

    /**
     * @dev Get date from timestamp in YYYYMMDD format
     * @param timestamp Timestamp to convert
     * @return date Date in YYYYMMDD format
     */
    function _getDateFromTimestamp(uint256 timestamp) internal pure returns (uint256) {
        // This is a simplified implementation
        // In production, you would use a proper date library
        return timestamp / 86400; // Days since epoch
    }

    /**
     * @dev Pause the contract
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }
}
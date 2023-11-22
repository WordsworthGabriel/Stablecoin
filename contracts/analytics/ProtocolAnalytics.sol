// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ProtocolAnalytics
 * @dev Analytics and metrics collection for the stablecoin protocol
 */
contract ProtocolAnalytics {
    struct TransactionMetrics {
        uint256 totalTransactions;
        uint256 totalVolume;
        uint256 averageTransactionSize;
        uint256 peakTransactionSize;
        uint256 lastUpdated;
    }

    struct UserMetrics {
        uint256 totalUsers;
        uint256 activeUsers;
        uint256 newUsers;
        uint256 lastUpdated;
    }

    struct CollateralMetrics {
        uint256 totalCollateralValue;
        uint256 totalDebt;
        uint256 collateralizationRatio;
        uint256 lastUpdated;
    }

    mapping(address => uint256) public userTransactionCount;
    mapping(address => uint256) public userVolume;
    mapping(address => uint256) public lastUserActivity;
    
    TransactionMetrics public transactionMetrics;
    UserMetrics public userMetrics;
    CollateralMetrics public collateralMetrics;
    
    address[] public allUsers;
    mapping(address => bool) public isUserRegistered;
    
    event TransactionRecorded(address indexed user, uint256 amount, uint256 timestamp);
    event UserRegistered(address indexed user, uint256 timestamp);
    event MetricsUpdated(uint256 timestamp);

    function recordTransaction(address user, uint256 amount) external {
        if (!isUserRegistered[user]) {
            registerUser(user);
        }
        
        userTransactionCount[user]++;
        userVolume[user] += amount;
        lastUserActivity[user] = block.timestamp;
        
        transactionMetrics.totalTransactions++;
        transactionMetrics.totalVolume += amount;
        transactionMetrics.averageTransactionSize = transactionMetrics.totalVolume / transactionMetrics.totalTransactions;
        
        if (amount > transactionMetrics.peakTransactionSize) {
            transactionMetrics.peakTransactionSize = amount;
        }
        
        transactionMetrics.lastUpdated = block.timestamp;
        
        emit TransactionRecorded(user, amount, block.timestamp);
    }

    function registerUser(address user) internal {
        if (!isUserRegistered[user]) {
            allUsers.push(user);
            isUserRegistered[user] = true;
            userMetrics.totalUsers++;
            userMetrics.newUsers++;
            userMetrics.lastUpdated = block.timestamp;
            
            emit UserRegistered(user, block.timestamp);
        }
    }

    function updateCollateralMetrics(
        uint256 totalValue,
        uint256 totalDebt
    ) external {
        collateralMetrics.totalCollateralValue = totalValue;
        collateralMetrics.totalDebt = totalDebt;
        collateralMetrics.collateralizationRatio = totalDebt > 0 ? (totalValue * 100) / totalDebt : 0;
        collateralMetrics.lastUpdated = block.timestamp;
        
        emit MetricsUpdated(block.timestamp);
    }

    function updateActiveUsers() external {
        uint256 activeCount = 0;
        uint256 oneDayAgo = block.timestamp - 1 days;
        
        for (uint256 i = 0; i < allUsers.length; i++) {
            if (lastUserActivity[allUsers[i]] > oneDayAgo) {
                activeCount++;
            }
        }
        
        userMetrics.activeUsers = activeCount;
        userMetrics.lastUpdated = block.timestamp;
    }

    function getUserStats(address user) external view returns (
        uint256 transactionCount,
        uint256 volume,
        uint256 lastActivity
    ) {
        return (
            userTransactionCount[user],
            userVolume[user],
            lastUserActivity[user]
        );
    }

    function getTotalUsers() external view returns (uint256) {
        return allUsers.length;
    }

    function getAllUsers() external view returns (address[] memory) {
        return allUsers;
    }

    function getTransactionMetrics() external view returns (
        uint256 totalTransactions,
        uint256 totalVolume,
        uint256 averageTransactionSize,
        uint256 peakTransactionSize
    ) {
        return (
            transactionMetrics.totalTransactions,
            transactionMetrics.totalVolume,
            transactionMetrics.averageTransactionSize,
            transactionMetrics.peakTransactionSize
        );
    }

    function getCollateralMetrics() external view returns (
        uint256 totalCollateralValue,
        uint256 totalDebt,
        uint256 collateralizationRatio
    ) {
        return (
            collateralMetrics.totalCollateralValue,
            collateralMetrics.totalDebt,
            collateralMetrics.collateralizationRatio
        );
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title RevenueTracker
 * @dev Track protocol revenue and fee collection
 */
contract RevenueTracker {
    struct RevenueMetrics {
        uint256 totalRevenue;
        uint256 dailyRevenue;
        uint256 weeklyRevenue;
        uint256 monthlyRevenue;
        uint256 lastUpdated;
    }

    struct FeeBreakdown {
        uint256 mintingFees;
        uint256 redemptionFees;
        uint256 liquidationFees;
        uint256 governanceFees;
        uint256 lastUpdated;
    }

    mapping(address => uint256) public userFeesPaid;
    mapping(address => uint256) public userRevenueShare;
    mapping(uint256 => uint256) public dailyRevenue;
    mapping(uint256 => uint256) public weeklyRevenue;
    mapping(uint256 => uint256) public monthlyRevenue;
    
    RevenueMetrics public revenueMetrics;
    FeeBreakdown public feeBreakdown;
    
    uint256 public constant REVENUE_SHARE_PERCENTAGE = 10; // 10% revenue share
    uint256 public constant FEE_PERCENTAGE = 1; // 1% fee on transactions
    
    event RevenueGenerated(uint256 amount, string source, uint256 timestamp);
    event FeeCollected(address indexed user, uint256 amount, string feeType);
    event RevenueShareDistributed(address indexed user, uint256 amount);

    function recordRevenue(uint256 amount, string memory source) external {
        revenueMetrics.totalRevenue += amount;
        revenueMetrics.dailyRevenue += amount;
        revenueMetrics.weeklyRevenue += amount;
        revenueMetrics.monthlyRevenue += amount;
        revenueMetrics.lastUpdated = block.timestamp;
        
        // Update daily, weekly, monthly tracking
        uint256 currentDay = block.timestamp / 1 days;
        uint256 currentWeek = block.timestamp / 1 weeks;
        uint256 currentMonth = block.timestamp / 30 days;
        
        dailyRevenue[currentDay] += amount;
        weeklyRevenue[currentWeek] += amount;
        monthlyRevenue[currentMonth] += amount;
        
        emit RevenueGenerated(amount, source, block.timestamp);
    }

    function collectFee(address user, uint256 amount, string memory feeType) external {
        uint256 feeAmount = (amount * FEE_PERCENTAGE) / 100;
        userFeesPaid[user] += feeAmount;
        
        // Update fee breakdown
        if (keccak256(bytes(feeType)) == keccak256(bytes("minting"))) {
            feeBreakdown.mintingFees += feeAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("redemption"))) {
            feeBreakdown.redemptionFees += feeAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("liquidation"))) {
            feeBreakdown.liquidationFees += feeAmount;
        } else if (keccak256(bytes(feeType)) == keccak256(bytes("governance"))) {
            feeBreakdown.governanceFees += feeAmount;
        }
        
        feeBreakdown.lastUpdated = block.timestamp;
        
        emit FeeCollected(user, feeAmount, feeType);
    }

    function distributeRevenueShare(address user) external {
        uint256 userShare = (revenueMetrics.totalRevenue * REVENUE_SHARE_PERCENTAGE) / 100;
        userRevenueShare[user] += userShare;
        
        emit RevenueShareDistributed(user, userShare);
    }

    function getRevenueMetrics() external view returns (
        uint256 totalRevenue,
        uint256 dailyRevenue,
        uint256 weeklyRevenue,
        uint256 monthlyRevenue
    ) {
        return (
            revenueMetrics.totalRevenue,
            revenueMetrics.dailyRevenue,
            revenueMetrics.weeklyRevenue,
            revenueMetrics.monthlyRevenue
        );
    }

    function getFeeBreakdown() external view returns (
        uint256 mintingFees,
        uint256 redemptionFees,
        uint256 liquidationFees,
        uint256 governanceFees
    ) {
        return (
            feeBreakdown.mintingFees,
            feeBreakdown.redemptionFees,
            feeBreakdown.liquidationFees,
            feeBreakdown.governanceFees
        );
    }

    function getUserFees(address user) external view returns (uint256) {
        return userFeesPaid[user];
    }

    function getUserRevenueShare(address user) external view returns (uint256) {
        return userRevenueShare[user];
    }

    function getDailyRevenue(uint256 day) external view returns (uint256) {
        return dailyRevenue[day];
    }

    function getWeeklyRevenue(uint256 week) external view returns (uint256) {
        return weeklyRevenue[week];
    }

    function getMonthlyRevenue(uint256 month) external view returns (uint256) {
        return monthlyRevenue[month];
    }

    function resetDailyRevenue() external {
        revenueMetrics.dailyRevenue = 0;
        revenueMetrics.lastUpdated = block.timestamp;
    }

    function resetWeeklyRevenue() external {
        revenueMetrics.weeklyRevenue = 0;
        revenueMetrics.lastUpdated = block.timestamp;
    }

    function resetMonthlyRevenue() external {
        revenueMetrics.monthlyRevenue = 0;
        revenueMetrics.lastUpdated = block.timestamp;
    }
}

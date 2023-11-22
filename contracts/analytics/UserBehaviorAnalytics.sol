// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title UserBehaviorAnalytics
 * @dev Track and analyze user behavior patterns
 */
contract UserBehaviorAnalytics {
    struct UserProfile {
        uint256 firstInteraction;
        uint256 lastInteraction;
        uint256 totalInteractions;
        uint256 averageSessionDuration;
        uint256 preferredTransactionSize;
        uint256 riskScore;
        bool isActive;
    }

    struct BehaviorPattern {
        uint256 totalSessions;
        uint256 averageSessionLength;
        uint256 peakActivityHour;
        uint256 weekendActivity;
        uint256 weekdayActivity;
        uint256 lastUpdated;
    }

    mapping(address => UserProfile) public userProfiles;
    mapping(address => BehaviorPattern) public behaviorPatterns;
    mapping(address => uint256[]) public userTransactionHistory;
    mapping(address => uint256) public userSessionCount;
    mapping(address => uint256) public userLastSessionStart;
    
    uint256 public totalUsers;
    uint256 public activeUsers;
    uint256 public totalSessions;
    
    event UserProfileCreated(address indexed user, uint256 timestamp);
    event UserBehaviorUpdated(address indexed user, uint256 timestamp);
    event SessionStarted(address indexed user, uint256 timestamp);
    event SessionEnded(address indexed user, uint256 duration);

    function createUserProfile(address user) external {
        require(userProfiles[user].firstInteraction == 0, "User profile already exists");
        
        userProfiles[user] = UserProfile({
            firstInteraction: block.timestamp,
            lastInteraction: block.timestamp,
            totalInteractions: 0,
            averageSessionDuration: 0,
            preferredTransactionSize: 0,
            riskScore: 50, // Default risk score
            isActive: true
        });
        
        totalUsers++;
        activeUsers++;
        
        emit UserProfileCreated(user, block.timestamp);
    }

    function updateUserBehavior(
        address user,
        uint256 transactionSize,
        uint256 sessionDuration
    ) external {
        require(userProfiles[user].firstInteraction > 0, "User profile does not exist");
        
        UserProfile storage profile = userProfiles[user];
        BehaviorPattern storage pattern = behaviorPatterns[user];
        
        // Update basic profile
        profile.lastInteraction = block.timestamp;
        profile.totalInteractions++;
        profile.isActive = true;
        
        // Update transaction history
        userTransactionHistory[user].push(transactionSize);
        
        // Update preferred transaction size (moving average)
        if (profile.preferredTransactionSize == 0) {
            profile.preferredTransactionSize = transactionSize;
        } else {
            profile.preferredTransactionSize = (profile.preferredTransactionSize + transactionSize) / 2;
        }
        
        // Update session metrics
        if (userLastSessionStart[user] == 0) {
            startSession(user);
        }
        
        // Update session duration
        if (sessionDuration > 0) {
            profile.averageSessionDuration = (profile.averageSessionDuration + sessionDuration) / 2;
        }
        
        // Update behavior pattern
        pattern.totalSessions = userSessionCount[user];
        pattern.averageSessionLength = profile.averageSessionDuration;
        pattern.lastUpdated = block.timestamp;
        
        // Calculate risk score based on behavior
        profile.riskScore = calculateRiskScore(user);
        
        emit UserBehaviorUpdated(user, block.timestamp);
    }

    function startSession(address user) public {
        userLastSessionStart[user] = block.timestamp;
        userSessionCount[user]++;
        totalSessions++;
        
        emit SessionStarted(user, block.timestamp);
    }

    function endSession(address user) external {
        require(userLastSessionStart[user] > 0, "No active session");
        
        uint256 sessionDuration = block.timestamp - userLastSessionStart[user];
        userLastSessionStart[user] = 0;
        
        // Update average session duration
        UserProfile storage profile = userProfiles[user];
        if (profile.averageSessionDuration == 0) {
            profile.averageSessionDuration = sessionDuration;
        } else {
            profile.averageSessionDuration = (profile.averageSessionDuration + sessionDuration) / 2;
        }
        
        emit SessionEnded(user, sessionDuration);
    }

    function calculateRiskScore(address user) internal view returns (uint256) {
        UserProfile memory profile = userProfiles[user];
        BehaviorPattern memory pattern = behaviorPatterns[user];
        
        uint256 riskScore = 50; // Base score
        
        // Adjust based on transaction frequency
        if (profile.totalInteractions > 100) {
            riskScore -= 10;
        } else if (profile.totalInteractions < 5) {
            riskScore += 20;
        }
        
        // Adjust based on session duration
        if (pattern.averageSessionLength > 3600) { // More than 1 hour
            riskScore -= 5;
        } else if (pattern.averageSessionLength < 300) { // Less than 5 minutes
            riskScore += 10;
        }
        
        // Adjust based on activity recency
        uint256 timeSinceLastActivity = block.timestamp - profile.lastInteraction;
        if (timeSinceLastActivity > 7 days) {
            riskScore += 15;
        } else if (timeSinceLastActivity < 1 hours) {
            riskScore -= 5;
        }
        
        return riskScore > 100 ? 100 : riskScore;
    }

    function getUserProfile(address user) external view returns (
        uint256 firstInteraction,
        uint256 lastInteraction,
        uint256 totalInteractions,
        uint256 averageSessionDuration,
        uint256 preferredTransactionSize,
        uint256 riskScore,
        bool isActive
    ) {
        UserProfile memory profile = userProfiles[user];
        return (
            profile.firstInteraction,
            profile.lastInteraction,
            profile.totalInteractions,
            profile.averageSessionDuration,
            profile.preferredTransactionSize,
            profile.riskScore,
            profile.isActive
        );
    }

    function getBehaviorPattern(address user) external view returns (
        uint256 totalSessions,
        uint256 averageSessionLength,
        uint256 peakActivityHour,
        uint256 weekendActivity,
        uint256 weekdayActivity
    ) {
        BehaviorPattern memory pattern = behaviorPatterns[user];
        return (
            pattern.totalSessions,
            pattern.averageSessionLength,
            pattern.peakActivityHour,
            pattern.weekendActivity,
            pattern.weekdayActivity
        );
    }

    function getTransactionHistory(address user) external view returns (uint256[] memory) {
        return userTransactionHistory[user];
    }

    function getGlobalStats() external view returns (
        uint256 totalUsers,
        uint256 activeUsers,
        uint256 totalSessions
    ) {
        return (totalUsers, activeUsers, totalSessions);
    }

    function deactivateUser(address user) external {
        userProfiles[user].isActive = false;
        activeUsers--;
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title ProtocolMonitor
 * @dev Monitors protocol health and performance metrics
 */
contract ProtocolMonitor is Ownable, Pausable, ReentrancyGuard {
    // Struct to store health status
    struct HealthStatus {
        bool isHealthy;
        uint256 lastCheck;
        string reason;
        uint256 errorCount;
    }

    // Struct to store performance metrics
    struct PerformanceMetrics {
        uint256 totalTransactions;
        uint256 averageGasUsed;
        uint256 totalGasUsed;
        uint256 lastUpdate;
    }

    // Struct to store alert configuration
    struct AlertConfig {
        uint256 gasThreshold;
        uint256 errorThreshold;
        uint256 checkInterval;
        bool enabled;
    }

    // Health status
    HealthStatus public healthStatus;
    
    // Performance metrics
    PerformanceMetrics public performanceMetrics;
    
    // Alert configuration
    AlertConfig public alertConfig;
    
    // Protocol addresses
    address public stablecoin;
    address public collateralManager;
    address public priceOracle;
    address public securityManager;
    
    // Events
    event HealthStatusUpdated(bool isHealthy, string reason);
    event PerformanceMetricsUpdated(uint256 totalTransactions, uint256 averageGasUsed);
    event AlertTriggered(string alertType, string message);
    event AlertConfigUpdated(uint256 gasThreshold, uint256 errorThreshold);

    constructor() {
        // Initialize health status
        healthStatus = HealthStatus({
            isHealthy: true,
            lastCheck: block.timestamp,
            reason: "Initialized",
            errorCount: 0
        });

        // Initialize performance metrics
        performanceMetrics = PerformanceMetrics({
            totalTransactions: 0,
            averageGasUsed: 0,
            totalGasUsed: 0,
            lastUpdate: block.timestamp
        });

        // Initialize alert configuration
        alertConfig = AlertConfig({
            gasThreshold: 500000, // 500k gas
            errorThreshold: 10,   // 10 errors
            checkInterval: 300,   // 5 minutes
            enabled: true
        });
    }

    /**
     * @dev Set protocol addresses
     * @param _stablecoin Address of the stablecoin contract
     * @param _collateralManager Address of the collateral manager contract
     * @param _priceOracle Address of the price oracle contract
     * @param _securityManager Address of the security manager contract
     */
    function setProtocolAddresses(
        address _stablecoin,
        address _collateralManager,
        address _priceOracle,
        address _securityManager
    ) external onlyOwner {
        stablecoin = _stablecoin;
        collateralManager = _collateralManager;
        priceOracle = _priceOracle;
        securityManager = _securityManager;
    }

    /**
     * @dev Update health status
     * @param isHealthy Whether the protocol is healthy
     * @param reason Reason for the health status
     */
    function updateHealthStatus(bool isHealthy, string memory reason) external onlyOwner {
        healthStatus.isHealthy = isHealthy;
        healthStatus.lastCheck = block.timestamp;
        healthStatus.reason = reason;
        
        if (!isHealthy) {
            healthStatus.errorCount += 1;
        }

        emit HealthStatusUpdated(isHealthy, reason);
    }

    /**
     * @dev Update performance metrics
     * @param gasUsed Gas used in the transaction
     */
    function updatePerformanceMetrics(uint256 gasUsed) external {
        require(msg.sender == stablecoin || msg.sender == collateralManager, "ProtocolMonitor: Unauthorized");
        
        performanceMetrics.totalTransactions += 1;
        performanceMetrics.totalGasUsed += gasUsed;
        performanceMetrics.averageGasUsed = performanceMetrics.totalGasUsed / performanceMetrics.totalTransactions;
        performanceMetrics.lastUpdate = block.timestamp;

        emit PerformanceMetricsUpdated(performanceMetrics.totalTransactions, performanceMetrics.averageGasUsed);

        // Check for alerts
        _checkAlerts();
    }

    /**
     * @dev Update alert configuration
     * @param gasThreshold Gas threshold for alerts
     * @param errorThreshold Error threshold for alerts
     * @param checkInterval Check interval in seconds
     * @param enabled Whether alerts are enabled
     */
    function updateAlertConfig(
        uint256 gasThreshold,
        uint256 errorThreshold,
        uint256 checkInterval,
        bool enabled
    ) external onlyOwner {
        alertConfig.gasThreshold = gasThreshold;
        alertConfig.errorThreshold = errorThreshold;
        alertConfig.checkInterval = checkInterval;
        alertConfig.enabled = enabled;

        emit AlertConfigUpdated(gasThreshold, errorThreshold);
    }

    /**
     * @dev Check for alerts
     */
    function _checkAlerts() internal {
        if (!alertConfig.enabled) return;

        // Check gas usage alert
        if (performanceMetrics.averageGasUsed > alertConfig.gasThreshold) {
            emit AlertTriggered("HIGH_GAS_USAGE", "Average gas usage exceeds threshold");
        }

        // Check error count alert
        if (healthStatus.errorCount > alertConfig.errorThreshold) {
            emit AlertTriggered("HIGH_ERROR_COUNT", "Error count exceeds threshold");
        }

        // Check health status alert
        if (!healthStatus.isHealthy) {
            emit AlertTriggered("UNHEALTHY_STATUS", "Protocol is not healthy");
        }
    }

    /**
     * @dev Get current health status
     * @return isHealthy Whether the protocol is healthy
     * @return lastCheck Last check timestamp
     * @return reason Reason for current status
     * @return errorCount Total error count
     */
    function getHealthStatus() external view returns (
        bool isHealthy,
        uint256 lastCheck,
        string memory reason,
        uint256 errorCount
    ) {
        return (
            healthStatus.isHealthy,
            healthStatus.lastCheck,
            healthStatus.reason,
            healthStatus.errorCount
        );
    }

    /**
     * @dev Get current performance metrics
     * @return totalTransactions Total number of transactions
     * @return averageGasUsed Average gas used per transaction
     * @return totalGasUsed Total gas used
     * @return lastUpdate Last update timestamp
     */
    function getPerformanceMetrics() external view returns (
        uint256 totalTransactions,
        uint256 averageGasUsed,
        uint256 totalGasUsed,
        uint256 lastUpdate
    ) {
        return (
            performanceMetrics.totalTransactions,
            performanceMetrics.averageGasUsed,
            performanceMetrics.totalGasUsed,
            performanceMetrics.lastUpdate
        );
    }

    /**
     * @dev Get alert configuration
     * @return gasThreshold Gas threshold for alerts
     * @return errorThreshold Error threshold for alerts
     * @return checkInterval Check interval in seconds
     * @return enabled Whether alerts are enabled
     */
    function getAlertConfig() external view returns (
        uint256 gasThreshold,
        uint256 errorThreshold,
        uint256 checkInterval,
        bool enabled
    ) {
        return (
            alertConfig.gasThreshold,
            alertConfig.errorThreshold,
            alertConfig.checkInterval,
            alertConfig.enabled
        );
    }

    /**
     * @dev Reset error count
     */
    function resetErrorCount() external onlyOwner {
        healthStatus.errorCount = 0;
    }

    /**
     * @dev Reset performance metrics
     */
    function resetPerformanceMetrics() external onlyOwner {
        performanceMetrics.totalTransactions = 0;
        performanceMetrics.averageGasUsed = 0;
        performanceMetrics.totalGasUsed = 0;
        performanceMetrics.lastUpdate = block.timestamp;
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

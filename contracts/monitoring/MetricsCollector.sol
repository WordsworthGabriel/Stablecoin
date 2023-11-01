// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title MetricsCollector
 * @dev Contract for collecting and storing protocol metrics
 * @author Stablecoin Protocol Team
 */
contract MetricsCollector is Ownable, Pausable {
    // Metric types
    enum MetricType {
        TOTAL_SUPPLY,
        TOTAL_COLLATERAL,
        COLLATERAL_RATIO,
        ACTIVE_USERS,
        TRANSACTION_COUNT,
        LIQUIDATION_COUNT,
        FEE_COLLECTED,
        PRICE_STABILITY
    }
    
    // Metric data structure
    struct MetricData {
        uint256 value;
        uint256 timestamp;
        string description;
    }
    
    // State variables
    mapping(MetricType => MetricData[]) public metrics;
    mapping(MetricType => uint256) public latestValues;
    mapping(MetricType => uint256) public totalValues;
    
    // Events
    event MetricRecorded(MetricType indexed metricType, uint256 value, uint256 timestamp);
    event MetricBatchRecorded(MetricType[] metricTypes, uint256[] values, uint256 timestamp);
    event MetricTypeAdded(MetricType metricType, string description);
    event MetricTypeRemoved(MetricType metricType);
    
    // Modifiers
    modifier onlyAuthorized() {
        require(msg.sender == owner() || isAuthorized(msg.sender), "MetricsCollector: Not authorized");
        _;
    }
    
    // Authorization mapping
    mapping(address => bool) public authorized;
    
    constructor() {
        // Initialize with default metrics
        _addDefaultMetrics();
    }
    
    /**
     * @dev Record a single metric
     * @param metricType Type of metric
     * @param value Metric value
     * @param description Optional description
     */
    function recordMetric(
        MetricType metricType,
        uint256 value,
        string memory description
    ) external onlyAuthorized whenNotPaused {
        _recordMetric(metricType, value, description);
    }
    
    /**
     * @dev Record multiple metrics in a batch
     * @param metricTypes Array of metric types
     * @param values Array of values
     * @param descriptions Array of descriptions
     */
    function recordBatchMetrics(
        MetricType[] memory metricTypes,
        uint256[] memory values,
        string[] memory descriptions
    ) external onlyAuthorized whenNotPaused {
        require(metricTypes.length == values.length, "MetricsCollector: Array length mismatch");
        require(metricTypes.length == descriptions.length, "MetricsCollector: Array length mismatch");
        
        uint256 timestamp = block.timestamp;
        
        for (uint256 i = 0; i < metricTypes.length; i++) {
            _recordMetric(metricTypes[i], values[i], descriptions[i]);
        }
        
        emit MetricBatchRecorded(metricTypes, values, timestamp);
    }
    
    /**
     * @dev Get latest value for a metric type
     * @param metricType Type of metric
     * @return value Latest value
     */
    function getLatestValue(MetricType metricType) external view returns (uint256 value) {
        return latestValues[metricType];
    }
    
    /**
     * @dev Get total value for a metric type
     * @param metricType Type of metric
     * @return value Total value
     */
    function getTotalValue(MetricType metricType) external view returns (uint256 value) {
        return totalValues[metricType];
    }
    
    /**
     * @dev Get metric history
     * @param metricType Type of metric
     * @param limit Maximum number of records to return
     * @return data Array of metric data
     */
    function getMetricHistory(MetricType metricType, uint256 limit) 
        external 
        view 
        returns (MetricData[] memory data) 
    {
        MetricData[] memory allData = metrics[metricType];
        uint256 dataLength = allData.length;
        
        if (limit == 0 || limit >= dataLength) {
            return allData;
        }
        
        data = new MetricData[](limit);
        uint256 startIndex = dataLength - limit;
        
        for (uint256 i = 0; i < limit; i++) {
            data[i] = allData[startIndex + i];
        }
        
        return data;
    }
    
    /**
     * @dev Get metric statistics
     * @param metricType Type of metric
     * @return minValue Minimum value
     * @return maxValue Maximum value
     * @return avgValue Average value
     * @return count Number of records
     */
    function getMetricStatistics(MetricType metricType) 
        external 
        view 
        returns (
            uint256 minValue,
            uint256 maxValue,
            uint256 avgValue,
            uint256 count
        ) 
    {
        MetricData[] memory data = metrics[metricType];
        count = data.length;
        
        if (count == 0) {
            return (0, 0, 0, 0);
        }
        
        minValue = data[0].value;
        maxValue = data[0].value;
        uint256 sum = 0;
        
        for (uint256 i = 0; i < count; i++) {
            uint256 value = data[i].value;
            if (value < minValue) minValue = value;
            if (value > maxValue) maxValue = value;
            sum += value;
        }
        
        avgValue = sum / count;
        
        return (minValue, maxValue, avgValue, count);
    }
    
    /**
     * @dev Add authorized address
     * @param account Address to authorize
     */
    function addAuthorized(address account) external onlyOwner {
        require(account != address(0), "MetricsCollector: Invalid address");
        authorized[account] = true;
    }
    
    /**
     * @dev Remove authorized address
     * @param account Address to remove authorization
     */
    function removeAuthorized(address account) external onlyOwner {
        authorized[account] = false;
    }
    
    /**
     * @dev Check if address is authorized
     * @param account Address to check
     * @return isAuthorized True if authorized
     */
    function isAuthorized(address account) public view returns (bool) {
        return authorized[account];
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
     * @dev Internal function to record a metric
     * @param metricType Type of metric
     * @param value Metric value
     * @param description Description
     */
    function _recordMetric(
        MetricType metricType,
        uint256 value,
        string memory description
    ) internal {
        uint256 timestamp = block.timestamp;
        
        MetricData memory data = MetricData({
            value: value,
            timestamp: timestamp,
            description: description
        });
        
        metrics[metricType].push(data);
        latestValues[metricType] = value;
        totalValues[metricType] += value;
        
        emit MetricRecorded(metricType, value, timestamp);
    }
    
    /**
     * @dev Add default metrics
     */
    function _addDefaultMetrics() internal {
        // Initialize default metrics with zero values
        for (uint256 i = 0; i < uint256(MetricType.PRICE_STABILITY) + 1; i++) {
            MetricType metricType = MetricType(i);
            latestValues[metricType] = 0;
            totalValues[metricType] = 0;
        }
    }
}

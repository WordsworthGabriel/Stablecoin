// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PerformanceTracker
 * @dev Track and analyze protocol performance metrics
 */
contract PerformanceTracker {
    struct GasMetrics {
        uint256 totalGasUsed;
        uint256 averageGasPerTransaction;
        uint256 peakGasUsage;
        uint256 lastUpdated;
    }

    struct EfficiencyMetrics {
        uint256 totalOperations;
        uint256 successfulOperations;
        uint256 failedOperations;
        uint256 lastUpdated;
    }

    struct LatencyMetrics {
        uint256 totalLatency;
        uint256 averageLatency;
        uint256 peakLatency;
        uint256 lastUpdated;
    }

    mapping(bytes32 => uint256) public operationGasUsage;
    mapping(bytes32 => uint256) public operationSuccessCount;
    mapping(bytes32 => uint256) public operationFailureCount;
    
    GasMetrics public gasMetrics;
    EfficiencyMetrics public efficiencyMetrics;
    LatencyMetrics public latencyMetrics;
    
    event OperationRecorded(bytes32 indexed operationId, uint256 gasUsed, bool success, uint256 latency);
    event MetricsUpdated(uint256 timestamp);

    function recordOperation(
        bytes32 operationId,
        uint256 gasUsed,
        bool success,
        uint256 latency
    ) external {
        operationGasUsage[operationId] = gasUsed;
        
        if (success) {
            operationSuccessCount[operationId]++;
            efficiencyMetrics.successfulOperations++;
        } else {
            operationFailureCount[operationId]++;
            efficiencyMetrics.failedOperations++;
        }
        
        efficiencyMetrics.totalOperations++;
        efficiencyMetrics.lastUpdated = block.timestamp;
        
        // Update gas metrics
        gasMetrics.totalGasUsed += gasUsed;
        gasMetrics.averageGasPerTransaction = gasMetrics.totalGasUsed / efficiencyMetrics.totalOperations;
        
        if (gasUsed > gasMetrics.peakGasUsage) {
            gasMetrics.peakGasUsage = gasUsed;
        }
        gasMetrics.lastUpdated = block.timestamp;
        
        // Update latency metrics
        latencyMetrics.totalLatency += latency;
        latencyMetrics.averageLatency = latencyMetrics.totalLatency / efficiencyMetrics.totalOperations;
        
        if (latency > latencyMetrics.peakLatency) {
            latencyMetrics.peakLatency = latency;
        }
        latencyMetrics.lastUpdated = block.timestamp;
        
        emit OperationRecorded(operationId, gasUsed, success, latency);
    }

    function getOperationStats(bytes32 operationId) external view returns (
        uint256 gasUsed,
        uint256 successCount,
        uint256 failureCount,
        uint256 successRate
    ) {
        uint256 total = operationSuccessCount[operationId] + operationFailureCount[operationId];
        uint256 rate = total > 0 ? (operationSuccessCount[operationId] * 100) / total : 0;
        
        return (
            operationGasUsage[operationId],
            operationSuccessCount[operationId],
            operationFailureCount[operationId],
            rate
        );
    }

    function getGasMetrics() external view returns (
        uint256 totalGasUsed,
        uint256 averageGasPerTransaction,
        uint256 peakGasUsage
    ) {
        return (
            gasMetrics.totalGasUsed,
            gasMetrics.averageGasPerTransaction,
            gasMetrics.peakGasUsage
        );
    }

    function getEfficiencyMetrics() external view returns (
        uint256 totalOperations,
        uint256 successfulOperations,
        uint256 failedOperations,
        uint256 successRate
    ) {
        uint256 rate = efficiencyMetrics.totalOperations > 0 ? 
            (efficiencyMetrics.successfulOperations * 100) / efficiencyMetrics.totalOperations : 0;
        
        return (
            efficiencyMetrics.totalOperations,
            efficiencyMetrics.successfulOperations,
            efficiencyMetrics.failedOperations,
            rate
        );
    }

    function getLatencyMetrics() external view returns (
        uint256 totalLatency,
        uint256 averageLatency,
        uint256 peakLatency
    ) {
        return (
            latencyMetrics.totalLatency,
            latencyMetrics.averageLatency,
            latencyMetrics.peakLatency
        );
    }

    function resetMetrics() external {
        gasMetrics = GasMetrics(0, 0, 0, block.timestamp);
        efficiencyMetrics = EfficiencyMetrics(0, 0, 0, block.timestamp);
        latencyMetrics = LatencyMetrics(0, 0, 0, block.timestamp);
        
        emit MetricsUpdated(block.timestamp);
    }
}

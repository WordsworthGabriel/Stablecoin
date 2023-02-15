// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

/**
 * @title SecurityManager
 * @dev Security management contract for the stablecoin protocol
 * @author Stablecoin Protocol Team
 */
contract SecurityManager is Ownable, Pausable, ReentrancyGuard {
    using SafeMath for uint256;
    
    // Security events
    event SecurityAlert(string alert, address indexed account, uint256 timestamp);
    event EmergencyPause(string reason);
    event EmergencyUnpause(string reason);
    event AccessGranted(address indexed account, string role);
    event AccessRevoked(address indexed account, string role);
    
    // Role management
    mapping(address => bool) public isAdmin;
    mapping(address => bool) public isOperator;
    mapping(address => bool) public isEmergencyResponder;
    
    // Security parameters
    uint256 public maxDailyVolume = 10_000_000 * 10**18; // 10M tokens per day
    uint256 public maxSingleTransaction = 1_000_000 * 10**18; // 1M tokens per transaction
    uint256 public dailyVolume;
    uint256 public lastVolumeReset;
    
    // Circuit breakers
    bool public circuitBreakerActive;
    uint256 public circuitBreakerThreshold = 5_000_000 * 10**18; // 5M tokens
    uint256 public circuitBreakerTimeWindow = 1 hours;
    uint256 public circuitBreakerStartTime;
    
    // Emergency procedures
    bool public emergencyMode;
    string public emergencyReason;
    
    // Modifiers
    modifier onlyAdmin() {
        require(isAdmin[msg.sender], "SecurityManager: Only admin");
        _;
    }
    
    modifier onlyOperator() {
        require(isOperator[msg.sender] || isAdmin[msg.sender], "SecurityManager: Only operator");
        _;
    }
    
    modifier onlyEmergencyResponder() {
        require(
            isEmergencyResponder[msg.sender] || isAdmin[msg.sender],
            "SecurityManager: Only emergency responder"
        );
        _;
    }
    
    modifier notInEmergency() {
        require(!emergencyMode, "SecurityManager: System in emergency mode");
        _;
    }
    
    modifier checkVolumeLimit(uint256 amount) {
        require(amount <= maxSingleTransaction, "SecurityManager: Transaction too large");
        
        // Reset daily volume if needed
        if (block.timestamp >= lastVolumeReset + 1 days) {
            dailyVolume = 0;
            lastVolumeReset = block.timestamp;
        }
        
        require(
            dailyVolume.add(amount) <= maxDailyVolume,
            "SecurityManager: Daily volume limit exceeded"
        );
        
        dailyVolume = dailyVolume.add(amount);
        _;
    }
    
    constructor() {
        isAdmin[msg.sender] = true;
        lastVolumeReset = block.timestamp;
    }
    
    /**
     * @dev Grant admin access
     * @param account Account to grant access to
     */
    function grantAdminAccess(address account) external onlyAdmin {
        require(account != address(0), "SecurityManager: Invalid address");
        isAdmin[account] = true;
        emit AccessGranted(account, "admin");
    }
    
    /**
     * @dev Revoke admin access
     * @param account Account to revoke access from
     */
    function revokeAdminAccess(address account) external onlyAdmin {
        require(account != msg.sender, "SecurityManager: Cannot revoke own access");
        isAdmin[account] = false;
        emit AccessRevoked(account, "admin");
    }
    
    /**
     * @dev Grant operator access
     * @param account Account to grant access to
     */
    function grantOperatorAccess(address account) external onlyAdmin {
        require(account != address(0), "SecurityManager: Invalid address");
        isOperator[account] = true;
        emit AccessGranted(account, "operator");
    }
    
    /**
     * @dev Revoke operator access
     * @param account Account to revoke access from
     */
    function revokeOperatorAccess(address account) external onlyAdmin {
        isOperator[account] = false;
        emit AccessRevoked(account, "operator");
    }
    
    /**
     * @dev Grant emergency responder access
     * @param account Account to grant access to
     */
    function grantEmergencyResponderAccess(address account) external onlyAdmin {
        require(account != address(0), "SecurityManager: Invalid address");
        isEmergencyResponder[account] = true;
        emit AccessGranted(account, "emergency_responder");
    }
    
    /**
     * @dev Revoke emergency responder access
     * @param account Account to revoke access from
     */
    function revokeEmergencyResponderAccess(address account) external onlyAdmin {
        isEmergencyResponder[account] = false;
        emit AccessRevoked(account, "emergency_responder");
    }
    
    /**
     * @dev Update volume limits
     * @param newMaxDailyVolume New maximum daily volume
     * @param newMaxSingleTransaction New maximum single transaction
     */
    function updateVolumeLimits(
        uint256 newMaxDailyVolume,
        uint256 newMaxSingleTransaction
    ) external onlyAdmin {
        require(newMaxDailyVolume > 0, "SecurityManager: Invalid daily volume");
        require(newMaxSingleTransaction > 0, "SecurityManager: Invalid single transaction");
        require(
            newMaxSingleTransaction <= newMaxDailyVolume,
            "SecurityManager: Single transaction too large"
        );
        
        maxDailyVolume = newMaxDailyVolume;
        maxSingleTransaction = newMaxSingleTransaction;
    }
    
    /**
     * @dev Update circuit breaker parameters
     * @param newThreshold New circuit breaker threshold
     * @param newTimeWindow New time window for circuit breaker
     */
    function updateCircuitBreaker(
        uint256 newThreshold,
        uint256 newTimeWindow
    ) external onlyAdmin {
        require(newThreshold > 0, "SecurityManager: Invalid threshold");
        require(newTimeWindow > 0, "SecurityManager: Invalid time window");
        
        circuitBreakerThreshold = newThreshold;
        circuitBreakerTimeWindow = newTimeWindow;
    }
    
    /**
     * @dev Activate circuit breaker
     */
    function activateCircuitBreaker() external onlyOperator {
        require(!circuitBreakerActive, "SecurityManager: Circuit breaker already active");
        
        circuitBreakerActive = true;
        circuitBreakerStartTime = block.timestamp;
        
        emit SecurityAlert("Circuit breaker activated", msg.sender, block.timestamp);
    }
    
    /**
     * @dev Deactivate circuit breaker
     */
    function deactivateCircuitBreaker() external onlyOperator {
        require(circuitBreakerActive, "SecurityManager: Circuit breaker not active");
        require(
            block.timestamp >= circuitBreakerStartTime + circuitBreakerTimeWindow,
            "SecurityManager: Circuit breaker time window not elapsed"
        );
        
        circuitBreakerActive = false;
        
        emit SecurityAlert("Circuit breaker deactivated", msg.sender, block.timestamp);
    }
    
    /**
     * @dev Enter emergency mode
     * @param reason Reason for emergency mode
     */
    function enterEmergencyMode(string memory reason) external onlyEmergencyResponder {
        require(!emergencyMode, "SecurityManager: Already in emergency mode");
        
        emergencyMode = true;
        emergencyReason = reason;
        
        _pause();
        
        emit EmergencyPause(reason);
        emit SecurityAlert("Emergency mode activated", msg.sender, block.timestamp);
    }
    
    /**
     * @dev Exit emergency mode
     * @param reason Reason for exiting emergency mode
     */
    function exitEmergencyMode(string memory reason) external onlyEmergencyResponder {
        require(emergencyMode, "SecurityManager: Not in emergency mode");
        
        emergencyMode = false;
        emergencyReason = "";
        
        _unpause();
        
        emit EmergencyUnpause(reason);
        emit SecurityAlert("Emergency mode deactivated", msg.sender, block.timestamp);
    }
    
    /**
     * @dev Pause system
     * @param reason Reason for pause
     */
    function pauseSystem(string memory reason) external onlyOperator {
        _pause();
        emit EmergencyPause(reason);
    }
    
    /**
     * @dev Unpause system
     * @param reason Reason for unpause
     */
    function unpauseSystem(string memory reason) external onlyOperator {
        _unpause();
        emit EmergencyUnpause(reason);
    }
    
    /**
     * @dev Check if transaction is allowed
     * @param amount Transaction amount
     * @return allowed True if transaction is allowed
     */
    function isTransactionAllowed(uint256 amount) external view returns (bool allowed) {
        if (emergencyMode || circuitBreakerActive) {
            return false;
        }
        
        if (amount > maxSingleTransaction) {
            return false;
        }
        
        // Check daily volume
        uint256 currentDailyVolume = dailyVolume;
        if (block.timestamp >= lastVolumeReset + 1 days) {
            currentDailyVolume = 0;
        }
        
        return currentDailyVolume.add(amount) <= maxDailyVolume;
    }
    
    /**
     * @dev Get security status
     * @return isEmergency True if in emergency mode
     * @return isCircuitBreakerActive True if circuit breaker is active
     * @return currentDailyVolume Current daily volume
     * @return timeUntilVolumeReset Time until volume resets
     */
    function getSecurityStatus() 
        external 
        view 
        returns (
            bool isEmergency,
            bool isCircuitBreakerActive,
            uint256 currentDailyVolume,
            uint256 timeUntilVolumeReset
        ) 
    {
        isEmergency = emergencyMode;
        isCircuitBreakerActive = circuitBreakerActive;
        
        if (block.timestamp >= lastVolumeReset + 1 days) {
            currentDailyVolume = 0;
            timeUntilVolumeReset = 0;
        } else {
            currentDailyVolume = dailyVolume;
            timeUntilVolumeReset = (lastVolumeReset + 1 days) - block.timestamp;
        }
    }
}

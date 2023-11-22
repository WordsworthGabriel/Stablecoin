// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title EmergencyStop
 * @dev Emergency stop mechanism for the stablecoin protocol
 */
contract EmergencyStop is Pausable, AccessControl {
    bytes32 public constant EMERGENCY_ROLE = keccak256("EMERGENCY_ROLE");
    
    bool public emergencyMode = false;
    uint256 public emergencyActivatedAt;
    address public emergencyActivator;
    
    mapping(address => bool) public emergencyWhitelist;
    mapping(address => uint256) public emergencyWithdrawalLimit;
    
    event EmergencyActivated(address indexed activator, uint256 timestamp);
    event EmergencyDeactivated(address indexed deactivator, uint256 timestamp);
    event EmergencyWithdrawal(address indexed account, uint256 amount);
    event WhitelistUpdated(address indexed account, bool whitelisted);
    event WithdrawalLimitUpdated(address indexed account, uint256 limit);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(EMERGENCY_ROLE, msg.sender);
    }

    modifier onlyInEmergency() {
        require(emergencyMode, "Emergency mode not active");
        _;
    }

    modifier onlyWhitelisted() {
        require(emergencyWhitelist[msg.sender] || hasRole(EMERGENCY_ROLE, msg.sender), "Not whitelisted for emergency operations");
        _;
    }

    function activateEmergency() external onlyRole(EMERGENCY_ROLE) {
        require(!emergencyMode, "Emergency mode already active");
        emergencyMode = true;
        emergencyActivatedAt = block.timestamp;
        emergencyActivator = msg.sender;
        _pause();
        emit EmergencyActivated(msg.sender, block.timestamp);
    }

    function deactivateEmergency() external onlyRole(EMERGENCY_ROLE) {
        require(emergencyMode, "Emergency mode not active");
        emergencyMode = false;
        _unpause();
        emit EmergencyDeactivated(msg.sender, block.timestamp);
    }

    function addToWhitelist(address account) external onlyRole(EMERGENCY_ROLE) {
        emergencyWhitelist[account] = true;
        emit WhitelistUpdated(account, true);
    }

    function removeFromWhitelist(address account) external onlyRole(EMERGENCY_ROLE) {
        emergencyWhitelist[account] = false;
        emit WhitelistUpdated(account, false);
    }

    function setWithdrawalLimit(address account, uint256 limit) external onlyRole(EMERGENCY_ROLE) {
        emergencyWithdrawalLimit[account] = limit;
        emit WithdrawalLimitUpdated(account, limit);
    }

    function emergencyWithdraw(uint256 amount) external onlyInEmergency onlyWhitelisted {
        require(amount <= emergencyWithdrawalLimit[msg.sender], "Withdrawal amount exceeds limit");
        emit EmergencyWithdrawal(msg.sender, amount);
    }

    function isEmergencyActive() external view returns (bool) {
        return emergencyMode;
    }

    function getEmergencyDuration() external view returns (uint256) {
        if (!emergencyMode) return 0;
        return block.timestamp - emergencyActivatedAt;
    }
}

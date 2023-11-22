// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title AccessControl
 * @dev Enhanced access control system for the stablecoin protocol
 */
contract ProtocolAccessControl is AccessControl, Pausable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");
    bytes32 public constant LIQUIDATOR_ROLE = keccak256("LIQUIDATOR_ROLE");
    bytes32 public constant GOVERNANCE_ROLE = keccak256("GOVERNANCE_ROLE");

    mapping(address => bool) public blacklistedAddresses;
    mapping(address => uint256) public lastActivity;
    mapping(address => uint256) public activityCount;

    uint256 public constant MAX_ACTIVITY_PER_DAY = 1000;
    uint256 public constant COOLDOWN_PERIOD = 1 hours;

    event AddressBlacklisted(address indexed account, bool blacklisted);
    event ActivityLimitExceeded(address indexed account, uint256 count);
    event RoleGranted(bytes32 indexed role, address indexed account, address indexed sender);
    event RoleRevoked(bytes32 indexed role, address indexed account, address indexed sender);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    modifier onlyActive() {
        require(!blacklistedAddresses[msg.sender], "Address is blacklisted");
        require(block.timestamp - lastActivity[msg.sender] >= COOLDOWN_PERIOD, "Cooldown period active");
        _;
    }

    modifier rateLimited() {
        require(activityCount[msg.sender] < MAX_ACTIVITY_PER_DAY, "Daily activity limit exceeded");
        activityCount[msg.sender]++;
        lastActivity[msg.sender] = block.timestamp;
        _;
    }

    function blacklistAddress(address account, bool blacklisted) external onlyRole(ADMIN_ROLE) {
        blacklistedAddresses[account] = blacklisted;
        emit AddressBlacklisted(account, blacklisted);
    }

    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }

    function grantRole(bytes32 role, address account) public override onlyRole(getRoleAdmin(role)) {
        _grantRole(role, account);
        emit RoleGranted(role, account, msg.sender);
    }

    function revokeRole(bytes32 role, address account) public override onlyRole(getRoleAdmin(role)) {
        _revokeRole(role, account);
        emit RoleRevoked(role, account, msg.sender);
    }

    function isBlacklisted(address account) external view returns (bool) {
        return blacklistedAddresses[account];
    }

    function getActivityCount(address account) external view returns (uint256) {
        return activityCount[account];
    }

    function resetActivityCount(address account) external onlyRole(ADMIN_ROLE) {
        activityCount[account] = 0;
    }
}

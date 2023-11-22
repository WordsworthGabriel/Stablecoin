// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/proxy/transparent/ProxyAdmin.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title ProxyAdmin
 * @dev Enhanced proxy admin with access control for upgradeable contracts
 */
contract EnhancedProxyAdmin is ProxyAdmin, AccessControl {
    bytes32 public constant UPGRADER_ROLE = keccak256("UPGRADER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    
    mapping(address => bool) public upgradeableContracts;
    mapping(address => uint256) public lastUpgradeTime;
    mapping(address => uint256) public upgradeCount;
    
    uint256 public constant UPGRADE_COOLDOWN = 24 hours;
    uint256 public constant MAX_UPGRADES_PER_DAY = 3;
    
    event ContractRegistered(address indexed contractAddress, bool registered);
    event UpgradeScheduled(address indexed contractAddress, address indexed newImplementation, uint256 scheduledTime);
    event UpgradeExecuted(address indexed contractAddress, address indexed oldImplementation, address indexed newImplementation);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(UPGRADER_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    modifier onlyUpgrader() {
        require(hasRole(UPGRADER_ROLE, msg.sender), "Must have upgrader role");
        _;
    }

    modifier onlyRegisteredContract(address contractAddress) {
        require(upgradeableContracts[contractAddress], "Contract not registered for upgrades");
        _;
    }

    modifier upgradeCooldownPassed(address contractAddress) {
        require(
            block.timestamp - lastUpgradeTime[contractAddress] >= UPGRADE_COOLDOWN,
            "Upgrade cooldown not passed"
        );
        _;
    }

    modifier withinUpgradeLimit(address contractAddress) {
        require(
            upgradeCount[contractAddress] < MAX_UPGRADES_PER_DAY,
            "Daily upgrade limit exceeded"
        );
        _;
    }

    function registerContract(address contractAddress) external onlyRole(DEFAULT_ADMIN_ROLE) {
        upgradeableContracts[contractAddress] = true;
        emit ContractRegistered(contractAddress, true);
    }

    function unregisterContract(address contractAddress) external onlyRole(DEFAULT_ADMIN_ROLE) {
        upgradeableContracts[contractAddress] = false;
        emit ContractRegistered(contractAddress, false);
    }

    function upgrade(
        address proxy,
        address newImplementation
    ) public override onlyUpgrader onlyRegisteredContract(proxy) upgradeCooldownPassed(proxy) withinUpgradeLimit(proxy) {
        address oldImplementation = _getImplementation(proxy);
        
        super.upgrade(proxy, newImplementation);
        
        lastUpgradeTime[proxy] = block.timestamp;
        upgradeCount[proxy]++;
        
        emit UpgradeExecuted(proxy, oldImplementation, newImplementation);
    }

    function upgradeAndCall(
        address proxy,
        address newImplementation,
        bytes calldata data
    ) public payable override onlyUpgrader onlyRegisteredContract(proxy) upgradeCooldownPassed(proxy) withinUpgradeLimit(proxy) {
        address oldImplementation = _getImplementation(proxy);
        
        super.upgradeAndCall(proxy, newImplementation, data);
        
        lastUpgradeTime[proxy] = block.timestamp;
        upgradeCount[proxy]++;
        
        emit UpgradeExecuted(proxy, oldImplementation, newImplementation);
    }

    function changeProxyAdmin(
        address proxy,
        address newAdmin
    ) public override onlyRole(DEFAULT_ADMIN_ROLE) {
        super.changeProxyAdmin(proxy, newAdmin);
    }

    function getImplementation(address proxy) public view returns (address) {
        return _getImplementation(proxy);
    }

    function getUpgradeInfo(address proxy) external view returns (
        bool isRegistered,
        uint256 lastUpgrade,
        uint256 upgradeCount,
        bool canUpgrade
    ) {
        return (
            upgradeableContracts[proxy],
            lastUpgradeTime[proxy],
            upgradeCount[proxy],
            block.timestamp - lastUpgradeTime[proxy] >= UPGRADE_COOLDOWN &&
            upgradeCount[proxy] < MAX_UPGRADES_PER_DAY
        );
    }

    function resetUpgradeCount(address proxy) external onlyRole(DEFAULT_ADMIN_ROLE) {
        upgradeCount[proxy] = 0;
    }

    function pauseUpgrades() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpauseUpgrades() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
}

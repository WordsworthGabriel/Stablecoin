// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ReentrancyGuard
 * @dev Enhanced reentrancy guard with additional security features
 */
abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;

    uint256 private _status;
    mapping(address => bool) private _lockedAccounts;
    mapping(address => uint256) private _lockTime;

    event AccountLocked(address indexed account, uint256 lockTime);
    event AccountUnlocked(address indexed account);

    constructor() {
        _status = _NOT_ENTERED;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }

    modifier nonReentrantWithLock(address account) {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        require(!_lockedAccounts[account], "Account is locked");
        _status = _ENTERED;
        _lockedAccounts[account] = true;
        _lockTime[account] = block.timestamp;
        _;
        _status = _NOT_ENTERED;
        _lockedAccounts[account] = false;
    }

    function lockAccount(address account) internal {
        _lockedAccounts[account] = true;
        _lockTime[account] = block.timestamp;
        emit AccountLocked(account, block.timestamp);
    }

    function unlockAccount(address account) internal {
        _lockedAccounts[account] = false;
        emit AccountUnlocked(account);
    }

    function isAccountLocked(address account) public view returns (bool) {
        return _lockedAccounts[account];
    }

    function getLockTime(address account) public view returns (uint256) {
        return _lockTime[account];
    }

    function getStatus() public view returns (uint256) {
        return _status;
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./ReentrancyGuard.sol";

/**
 * @title FlashLoanProtection
 * @dev Protection against flash loan attacks and MEV
 */
contract FlashLoanProtection is ReentrancyGuard {
    mapping(address => uint256) private _lastTransactionBlock;
    mapping(address => uint256) private _transactionCount;
    mapping(address => bool) private _whitelistedContracts;
    
    uint256 public constant MAX_TRANSACTIONS_PER_BLOCK = 3;
    uint256 public constant COOLDOWN_BLOCKS = 1;
    
    event FlashLoanDetected(address indexed account, uint256 blockNumber);
    event WhitelistUpdated(address indexed contract, bool whitelisted);
    event TransactionBlocked(address indexed account, string reason);

    modifier flashLoanProtected() {
        require(
            _lastTransactionBlock[msg.sender] != block.number || 
            _transactionCount[msg.sender] < MAX_TRANSACTIONS_PER_BLOCK,
            "Flash loan protection: too many transactions in same block"
        );
        
        require(
            block.number - _lastTransactionBlock[msg.sender] >= COOLDOWN_BLOCKS,
            "Flash loan protection: cooldown period active"
        );
        
        _lastTransactionBlock[msg.sender] = block.number;
        _transactionCount[msg.sender]++;
        
        _;
    }

    modifier onlyWhitelistedContracts() {
        require(
            _whitelistedContracts[msg.sender] || 
            msg.sender == tx.origin,
            "Only whitelisted contracts or EOA allowed"
        );
        _;
    }

    function addToWhitelist(address contractAddress) external {
        _whitelistedContracts[contractAddress] = true;
        emit WhitelistUpdated(contractAddress, true);
    }

    function removeFromWhitelist(address contractAddress) external {
        _whitelistedContracts[contractAddress] = false;
        emit WhitelistUpdated(contractAddress, false);
    }

    function isWhitelisted(address contractAddress) external view returns (bool) {
        return _whitelistedContracts[contractAddress];
    }

    function getTransactionCount(address account) external view returns (uint256) {
        return _transactionCount[account];
    }

    function getLastTransactionBlock(address account) external view returns (uint256) {
        return _lastTransactionBlock[account];
    }

    function resetTransactionCount(address account) external {
        _transactionCount[account] = 0;
    }

    function detectFlashLoan(address account) internal {
        if (_transactionCount[account] > MAX_TRANSACTIONS_PER_BLOCK) {
            emit FlashLoanDetected(account, block.number);
            emit TransactionBlocked(account, "Flash loan detected");
        }
    }
}

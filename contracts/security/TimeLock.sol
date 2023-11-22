// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title TimeLock
 * @dev Time lock mechanism for critical operations
 */
contract TimeLock is AccessControl {
    bytes32 public constant TIMELOCK_ADMIN_ROLE = keccak256("TIMELOCK_ADMIN_ROLE");
    bytes32 public constant PROPOSER_ROLE = keccak256("PROPOSER_ROLE");
    bytes32 public constant EXECUTOR_ROLE = keccak256("EXECUTOR_ROLE");
    
    struct Operation {
        bytes32 id;
        address target;
        uint256 value;
        bytes data;
        uint256 timestamp;
        uint256 delay;
        bool executed;
        bool cancelled;
    }
    
    mapping(bytes32 => Operation) public operations;
    mapping(bytes32 => uint256) public delays;
    
    uint256 public constant MIN_DELAY = 1 days;
    uint256 public constant MAX_DELAY = 30 days;
    uint256 public constant GRACE_PERIOD = 14 days;
    
    event OperationScheduled(bytes32 indexed id, uint256 indexed index, address target, uint256 value, bytes data, uint256 timestamp, uint256 delay);
    event OperationExecuted(bytes32 indexed id, uint256 indexed index, address target, uint256 value, bytes data);
    event OperationCancelled(bytes32 indexed id, uint256 indexed index);
    event DelayChanged(bytes32 indexed id, uint256 oldDelay, uint256 newDelay);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(TIMELOCK_ADMIN_ROLE, msg.sender);
        _grantRole(PROPOSER_ROLE, msg.sender);
        _grantRole(EXECUTOR_ROLE, msg.sender);
    }

    modifier onlyRoleOrOpenRole(bytes32 role) {
        if (role == DEFAULT_ADMIN_ROLE) {
            require(hasRole(DEFAULT_ADMIN_ROLE, msg.sender), "Must have admin role");
        } else {
            require(hasRole(role, msg.sender), "Must have required role");
        }
        _;
    }

    function schedule(
        address target,
        uint256 value,
        bytes calldata data,
        bytes32 predecessor,
        bytes32 salt,
        uint256 delay
    ) public onlyRole(PROPOSER_ROLE) {
        require(delay >= MIN_DELAY, "Delay too short");
        require(delay <= MAX_DELAY, "Delay too long");
        
        bytes32 id = hashOperation(target, value, data, predecessor, salt);
        require(operations[id].timestamp == 0, "Operation already scheduled");
        
        operations[id] = Operation({
            id: id,
            target: target,
            value: value,
            data: data,
            timestamp: block.timestamp,
            delay: delay,
            executed: false,
            cancelled: false
        });
        
        delays[id] = delay;
        
        emit OperationScheduled(id, 0, target, value, data, block.timestamp, delay);
    }

    function execute(
        address target,
        uint256 value,
        bytes calldata data,
        bytes32 predecessor,
        bytes32 salt
    ) public payable onlyRole(EXECUTOR_ROLE) {
        bytes32 id = hashOperation(target, value, data, predecessor, salt);
        Operation storage operation = operations[id];
        
        require(operation.timestamp > 0, "Operation not found");
        require(!operation.executed, "Operation already executed");
        require(!operation.cancelled, "Operation cancelled");
        require(block.timestamp >= operation.timestamp + operation.delay, "Operation not ready");
        require(block.timestamp <= operation.timestamp + operation.delay + GRACE_PERIOD, "Operation expired");
        
        operation.executed = true;
        
        (bool success, ) = target.call{value: value}(data);
        require(success, "Operation execution failed");
        
        emit OperationExecuted(id, 0, target, value, data);
    }

    function cancel(bytes32 id) public onlyRole(PROPOSER_ROLE) {
        Operation storage operation = operations[id];
        require(operation.timestamp > 0, "Operation not found");
        require(!operation.executed, "Operation already executed");
        require(!operation.cancelled, "Operation already cancelled");
        
        operation.cancelled = true;
        emit OperationCancelled(id, 0);
    }

    function hashOperation(
        address target,
        uint256 value,
        bytes calldata data,
        bytes32 predecessor,
        bytes32 salt
    ) public pure returns (bytes32) {
        return keccak256(abi.encode(target, value, data, predecessor, salt));
    }

    function getOperation(bytes32 id) external view returns (
        address target,
        uint256 value,
        bytes memory data,
        uint256 timestamp,
        uint256 delay,
        bool executed,
        bool cancelled
    ) {
        Operation memory operation = operations[id];
        return (
            operation.target,
            operation.value,
            operation.data,
            operation.timestamp,
            operation.delay,
            operation.executed,
            operation.cancelled
        );
    }

    function isOperationReady(bytes32 id) external view returns (bool) {
        Operation memory operation = operations[id];
        return operation.timestamp > 0 &&
               !operation.executed &&
               !operation.cancelled &&
               block.timestamp >= operation.timestamp + operation.delay &&
               block.timestamp <= operation.timestamp + operation.delay + GRACE_PERIOD;
    }

    function isOperationExpired(bytes32 id) external view returns (bool) {
        Operation memory operation = operations[id];
        return operation.timestamp > 0 &&
               !operation.executed &&
               !operation.cancelled &&
               block.timestamp > operation.timestamp + operation.delay + GRACE_PERIOD;
    }

    function updateDelay(bytes32 id, uint256 newDelay) external onlyRole(TIMELOCK_ADMIN_ROLE) {
        require(newDelay >= MIN_DELAY, "Delay too short");
        require(newDelay <= MAX_DELAY, "Delay too long");
        
        uint256 oldDelay = delays[id];
        delays[id] = newDelay;
        
        emit DelayChanged(id, oldDelay, newDelay);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ProtocolErrors
 * @dev Centralized error definitions for the stablecoin protocol
 * @author Stablecoin Protocol Team
 */
library ProtocolErrors {
    // General Errors
    string public constant INVALID_ADDRESS = "Invalid address";
    string public constant INVALID_AMOUNT = "Invalid amount";
    string public constant INSUFFICIENT_BALANCE = "Insufficient balance";
    string public constant INSUFFICIENT_ALLOWANCE = "Insufficient allowance";
    string public constant ZERO_AMOUNT = "Amount must be greater than zero";
    string public constant CONTRACT_PAUSED = "Contract is paused";
    string public constant CONTRACT_NOT_PAUSED = "Contract is not paused";
    
    // Access Control Errors
    string public constant UNAUTHORIZED = "Unauthorized access";
    string public constant ONLY_OWNER = "Only owner can call this function";
    string public constant ONLY_ADMIN = "Only admin can call this function";
    string public constant ONLY_OPERATOR = "Only operator can call this function";
    string public constant ONLY_EMERGENCY_RESPONDER = "Only emergency responder can call this function";
    string public constant ONLY_COLLATERAL_MANAGER = "Only collateral manager can call this function";
    string public constant ONLY_STABLECOIN = "Only stablecoin contract can call this function";
    
    // Stablecoin Errors
    string public constant EXCEEDS_MAX_SUPPLY = "Exceeds maximum supply";
    string public constant INVALID_FEE = "Invalid fee amount";
    string public constant FEE_TOO_HIGH = "Fee too high";
    string public constant INVALID_RATIO = "Invalid collateralization ratio";
    string public constant RATIO_TOO_LOW = "Collateralization ratio too low";
    string public constant RATIO_TOO_HIGH = "Collateralization ratio too high";
    
    // Collateral Manager Errors
    string public constant TOKEN_NOT_SUPPORTED = "Token not supported as collateral";
    string public constant INSUFFICIENT_COLLATERAL = "Insufficient collateral";
    string public constant POSITION_NOT_LIQUIDATABLE = "Position not liquidatable";
    string public constant INVALID_COLLATERAL_FACTOR = "Invalid collateral factor";
    string public constant INVALID_LIQUIDATION_THRESHOLD = "Invalid liquidation threshold";
    string public constant INVALID_LIQUIDATION_PENALTY = "Invalid liquidation penalty";
    string public constant WOULD_MAKE_POSITION_UNSAFE = "Would make position unsafe";
    
    // Price Oracle Errors
    string public constant PRICE_NOT_AVAILABLE = "Price not available";
    string public constant PRICE_TOO_STALE = "Price too stale";
    string public constant INVALID_PRICE = "Invalid price";
    string public constant PRICE_FEED_NOT_FOUND = "Price feed not found";
    string public constant INVALID_AGGREGATOR = "Invalid price aggregator";
    string public constant STALENESS_TOO_HIGH = "Staleness threshold too high";
    
    // Governance Errors
    string public constant PROPOSAL_NOT_FOUND = "Proposal not found";
    string public constant PROPOSAL_NOT_ACTIVE = "Proposal not active";
    string public constant PROPOSAL_ALREADY_EXECUTED = "Proposal already executed";
    string public constant PROPOSAL_ALREADY_CANCELED = "Proposal already canceled";
    string public constant VOTING_NOT_STARTED = "Voting not started";
    string public constant VOTING_ENDED = "Voting has ended";
    string public constant ALREADY_VOTED = "Already voted on this proposal";
    string public constant INSUFFICIENT_VOTING_POWER = "Insufficient voting power";
    string public constant PROPOSAL_THRESHOLD_NOT_MET = "Proposal threshold not met";
    string public constant QUORUM_NOT_MET = "Quorum not met";
    
    // Security Manager Errors
    string public constant EMERGENCY_MODE_ACTIVE = "System in emergency mode";
    string public constant CIRCUIT_BREAKER_ACTIVE = "Circuit breaker is active";
    string public constant TRANSACTION_TOO_LARGE = "Transaction too large";
    string public constant DAILY_VOLUME_EXCEEDED = "Daily volume limit exceeded";
    string public constant INVALID_THRESHOLD = "Invalid threshold";
    string public constant INVALID_TIME_WINDOW = "Invalid time window";
    string public constant CANNOT_REVOKE_OWN_ACCESS = "Cannot revoke own access";
    
    // Math Errors
    string public constant DIVISION_BY_ZERO = "Division by zero";
    string public constant OVERFLOW = "Arithmetic overflow";
    string public constant UNDERFLOW = "Arithmetic underflow";
    string public constant INVALID_PERCENTAGE = "Invalid percentage";
    string public constant PERCENTAGE_TOO_HIGH = "Percentage too high";
    
    // System Errors
    string public constant UPGRADE_FAILED = "Contract upgrade failed";
    string public constant INITIALIZATION_FAILED = "Initialization failed";
    string public constant REENTRANCY_DETECTED = "Reentrancy detected";
    string public constant ARRAY_LENGTH_MISMATCH = "Array length mismatch";
    string public constant INVALID_TIMESTAMP = "Invalid timestamp";
    string public constant INVALID_DURATION = "Invalid duration";
}

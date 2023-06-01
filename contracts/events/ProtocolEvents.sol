// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ProtocolEvents
 * @dev Centralized event definitions for the stablecoin protocol
 * @author Stablecoin Protocol Team
 */
library ProtocolEvents {
    // Stablecoin Events
    event Mint(address indexed user, uint256 amount, uint256 fee);
    event Burn(address indexed user, uint256 amount, uint256 fee);
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    
    // Collateral Events
    event CollateralAdded(address indexed user, address indexed token, uint256 amount);
    event CollateralRemoved(address indexed user, address indexed token, uint256 amount);
    event CollateralLiquidated(address indexed user, address indexed token, uint256 amount, address indexed liquidator);
    event CollateralTokenAdded(address indexed token, uint256 collateralFactor, uint256 liquidationThreshold);
    event CollateralTokenRemoved(address indexed token);
    
    // Price Oracle Events
    event PriceUpdated(address indexed token, uint256 price, uint256 timestamp);
    event PriceFeedAdded(address indexed token, address indexed aggregator);
    event PriceFeedRemoved(address indexed token);
    event FallbackPriceSet(address indexed token, uint256 price);
    
    // Governance Events
    event ProposalCreated(uint256 indexed proposalId, address indexed proposer, string description);
    event VoteCast(address indexed voter, uint256 indexed proposalId, uint8 support, uint256 weight);
    event ProposalExecuted(uint256 indexed proposalId);
    event ProposalCanceled(uint256 indexed proposalId);
    
    // Security Events
    event SecurityAlert(string alert, address indexed account, uint256 timestamp);
    event EmergencyPause(string reason);
    event EmergencyUnpause(string reason);
    event CircuitBreakerActivated(uint256 threshold, uint256 timestamp);
    event CircuitBreakerDeactivated(uint256 timestamp);
    
    // System Events
    event ParameterUpdated(string parameter, uint256 oldValue, uint256 newValue);
    event ContractUpgraded(address indexed oldContract, address indexed newContract);
    event FeeUpdated(string feeType, uint256 oldFee, uint256 newFee);
    event AccessGranted(address indexed account, string role);
    event AccessRevoked(address indexed account, string role);
}

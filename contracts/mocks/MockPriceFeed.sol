// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

/**
 * @title MockPriceFeed
 * @dev Mock Chainlink price feed for testing purposes
 * @author Stablecoin Protocol Team
 */
contract MockPriceFeed is AggregatorV3Interface {
    uint8 public override decimals = 8;
    string public override description = "Mock Price Feed";
    uint256 public override version = 1;
    
    uint80 private _roundId = 1;
    int256 private _answer = 2000 * 10**8; // $2000
    uint256 private _startedAt = block.timestamp;
    uint256 private _updatedAt = block.timestamp;
    uint80 private _answeredInRound = 1;
    
    function setPrice(int256 newPrice) external {
        _answer = newPrice;
        _updatedAt = block.timestamp;
        _roundId++;
        _answeredInRound = _roundId;
    }
    
    function setTimestamp(uint256 newTimestamp) external {
        _updatedAt = newTimestamp;
    }
    
    function latestRoundData() external view override returns (
        uint80 roundId,
        int256 answer,
        uint256 startedAt,
        uint256 updatedAt,
        uint80 answeredInRound
    ) {
        return (
            _roundId,
            _answer,
            _startedAt,
            _updatedAt,
            _answeredInRound
        );
    }
    
    function getRoundData(uint80 _roundId) external view override returns (
        uint80 roundId,
        int256 answer,
        uint256 startedAt,
        uint256 updatedAt,
        uint80 answeredInRound
    ) {
        return (
            _roundId,
            _answer,
            _startedAt,
            _updatedAt,
            _answeredInRound
        );
    }
}

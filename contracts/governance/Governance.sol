// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import "@openzeppelin/contracts/governance/TimelockController.sol";
import "./GovernanceToken.sol";
import "../interfaces/IStablecoin.sol";
import "../interfaces/ICollateralManager.sol";
import "../interfaces/IPriceOracle.sol";

/**
 * @title Governance
 * @dev Governance contract for the stablecoin protocol
 * @author Stablecoin Protocol Team
 */
contract Governance is 
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl
{
    // Protocol contracts
    IStablecoin public immutable stablecoin;
    ICollateralManager public immutable collateralManager;
    IPriceOracle public immutable priceOracle;
    
    // Proposal categories
    enum ProposalCategory {
        PARAMETER_CHANGE,
        CONTRACT_UPGRADE,
        EMERGENCY_ACTION,
        TREASURY_MANAGEMENT,
        COLLATERAL_MANAGEMENT
    }
    
    // Proposal metadata
    mapping(uint256 => ProposalCategory) public proposalCategories;
    mapping(uint256 => string) public proposalDescriptions;
    
    // Events
    event ProposalCreated(
        uint256 indexed proposalId,
        ProposalCategory category,
        string description,
        address proposer
    );
    event ProposalExecuted(uint256 indexed proposalId, ProposalCategory category);
    event EmergencyActionExecuted(address indexed executor, string action);
    
    constructor(
        address _governanceToken,
        address _timelock,
        address _stablecoin,
        address _collateralManager,
        address _priceOracle,
        uint256 _votingDelay,
        uint256 _votingPeriod,
        uint256 _proposalThreshold,
        uint256 _quorumNumerator
    )
        Governor("Stablecoin Protocol Governance")
        GovernorSettings(_votingDelay, _votingPeriod, _proposalThreshold)
        GovernorVotes(IVotes(_governanceToken))
        GovernorVotesQuorumFraction(_quorumNumerator)
        GovernorTimelockControl(TimelockController(_timelock))
    {
        require(_governanceToken != address(0), "Governance: Invalid governance token");
        require(_timelock != address(0), "Governance: Invalid timelock");
        require(_stablecoin != address(0), "Governance: Invalid stablecoin");
        require(_collateralManager != address(0), "Governance: Invalid collateral manager");
        require(_priceOracle != address(0), "Governance: Invalid price oracle");
        
        stablecoin = IStablecoin(_stablecoin);
        collateralManager = ICollateralManager(_collateralManager);
        priceOracle = IPriceOracle(_priceOracle);
    }
    
    /**
     * @dev Create a new proposal
     * @param targets Target addresses for calls
     * @param values ETH values for calls
     * @param calldatas Calldata for calls
     * @param description Description of the proposal
     * @param category Category of the proposal
     * @return proposalId ID of the created proposal
     */
    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description,
        ProposalCategory category
    ) public override returns (uint256 proposalId) {
        proposalId = super.propose(targets, values, calldatas, description);
        
        proposalCategories[proposalId] = category;
        proposalDescriptions[proposalId] = description;
        
        emit ProposalCreated(proposalId, category, description, msg.sender);
        
        return proposalId;
    }
    
    /**
     * @dev Execute a proposal
     * @param proposalId ID of the proposal to execute
     */
    function execute(uint256 proposalId) public payable override {
        super.execute(proposalId);
        
        ProposalCategory category = proposalCategories[proposalId];
        emit ProposalExecuted(proposalId, category);
    }
    
    /**
     * @dev Emergency action for critical situations
     * @param action Description of the emergency action
     * @param targets Target addresses for calls
     * @param values ETH values for calls
     * @param calldatas Calldata for calls
     */
    function emergencyAction(
        string memory action,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas
    ) external onlyGovernance {
        require(targets.length == values.length, "Governance: Array length mismatch");
        require(targets.length == calldatas.length, "Governance: Array length mismatch");
        
        for (uint256 i = 0; i < targets.length; i++) {
            (bool success, ) = targets[i].call{value: values[i]}(calldatas[i]);
            require(success, "Governance: Emergency action failed");
        }
        
        emit EmergencyActionExecuted(msg.sender, action);
    }
    
    /**
     * @dev Get proposal metadata
     * @param proposalId ID of the proposal
     * @return category Category of the proposal
     * @return description Description of the proposal
     */
    function getProposalMetadata(uint256 proposalId) 
        external 
        view 
        returns (ProposalCategory category, string memory description) 
    {
        return (proposalCategories[proposalId], proposalDescriptions[proposalId]);
    }
    
    /**
     * @dev Check if a proposal is executable
     * @param proposalId ID of the proposal
     * @return executable True if proposal can be executed
     */
    function isExecutable(uint256 proposalId) external view returns (bool executable) {
        return state(proposalId) == ProposalState.Succeeded;
    }
    
    /**
     * @dev Get voting power of an account at a specific block
     * @param account Account address
     * @param blockNumber Block number
     * @return votingPower Voting power
     */
    function getVotingPower(address account, uint256 blockNumber) 
        external 
        view 
        returns (uint256 votingPower) 
    {
        return getVotes(account, blockNumber);
    }
    
    /**
     * @dev Get current voting power of an account
     * @param account Account address
     * @return votingPower Current voting power
     */
    function getCurrentVotingPower(address account) external view returns (uint256 votingPower) {
        return getVotes(account, block.number);
    }
    
    // Override required functions
    function votingDelay() public view override(IGovernor, GovernorSettings) returns (uint256) {
        return super.votingDelay();
    }
    
    function votingPeriod() public view override(IGovernor, GovernorSettings) returns (uint256) {
        return super.votingPeriod();
    }
    
    function quorum(uint256 blockNumber) 
        public 
        view 
        override(IGovernor, GovernorVotesQuorumFraction) 
        returns (uint256) 
    {
        return super.quorum(blockNumber);
    }
    
    function proposalThreshold() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.proposalThreshold();
    }
}

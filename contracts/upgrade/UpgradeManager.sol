// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title UpgradeManager
 * @dev Manages contract upgrades and versioning
 */
contract UpgradeManager is AccessControl, Pausable {
    bytes32 public constant UPGRADE_ROLE = keccak256("UPGRADE_ROLE");
    bytes32 public constant VALIDATOR_ROLE = keccak256("VALIDATOR_ROLE");
    
    struct UpgradeProposal {
        address contractAddress;
        address newImplementation;
        bytes32 upgradeHash;
        uint256 proposedAt;
        uint256 votingDeadline;
        uint256 votesFor;
        uint256 votesAgainst;
        bool executed;
        bool cancelled;
    }
    
    struct ContractVersion {
        address implementation;
        uint256 version;
        uint256 deployedAt;
        string description;
    }
    
    mapping(address => ContractVersion[]) public contractVersions;
    mapping(bytes32 => UpgradeProposal) public upgradeProposals;
    mapping(address => mapping(bytes32 => bool)) public hasVoted;
    
    uint256 public proposalCounter;
    uint256 public constant VOTING_PERIOD = 7 days;
    uint256 public constant MIN_VOTES_REQUIRED = 3;
    
    event UpgradeProposed(
        bytes32 indexed proposalId,
        address indexed contractAddress,
        address indexed newImplementation,
        uint256 votingDeadline
    );
    event VoteCast(bytes32 indexed proposalId, address indexed voter, bool support);
    event UpgradeExecuted(bytes32 indexed proposalId, address indexed contractAddress);
    event UpgradeCancelled(bytes32 indexed proposalId);
    event ContractVersionAdded(address indexed contractAddress, uint256 version, address implementation);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(UPGRADE_ROLE, msg.sender);
        _grantRole(VALIDATOR_ROLE, msg.sender);
    }

    function proposeUpgrade(
        address contractAddress,
        address newImplementation,
        string memory description
    ) external onlyRole(UPGRADE_ROLE) returns (bytes32) {
        bytes32 proposalId = keccak256(abi.encodePacked(
            contractAddress,
            newImplementation,
            block.timestamp,
            proposalCounter
        ));
        
        upgradeProposals[proposalId] = UpgradeProposal({
            contractAddress: contractAddress,
            newImplementation: newImplementation,
            upgradeHash: keccak256(abi.encodePacked(newImplementation)),
            proposedAt: block.timestamp,
            votingDeadline: block.timestamp + VOTING_PERIOD,
            votesFor: 0,
            votesAgainst: 0,
            executed: false,
            cancelled: false
        });
        
        proposalCounter++;
        
        emit UpgradeProposed(proposalId, contractAddress, newImplementation, block.timestamp + VOTING_PERIOD);
        
        return proposalId;
    }

    function voteOnUpgrade(bytes32 proposalId, bool support) external onlyRole(VALIDATOR_ROLE) {
        UpgradeProposal storage proposal = upgradeProposals[proposalId];
        require(proposal.proposedAt > 0, "Proposal does not exist");
        require(block.timestamp <= proposal.votingDeadline, "Voting period has ended");
        require(!proposal.executed, "Proposal already executed");
        require(!proposal.cancelled, "Proposal cancelled");
        require(!hasVoted[msg.sender][proposalId], "Already voted");
        
        hasVoted[msg.sender][proposalId] = true;
        
        if (support) {
            proposal.votesFor++;
        } else {
            proposal.votesAgainst++;
        }
        
        emit VoteCast(proposalId, msg.sender, support);
    }

    function executeUpgrade(bytes32 proposalId) external onlyRole(UPGRADE_ROLE) {
        UpgradeProposal storage proposal = upgradeProposals[proposalId];
        require(proposal.proposedAt > 0, "Proposal does not exist");
        require(block.timestamp > proposal.votingDeadline, "Voting period not ended");
        require(!proposal.executed, "Proposal already executed");
        require(!proposal.cancelled, "Proposal cancelled");
        require(proposal.votesFor >= MIN_VOTES_REQUIRED, "Insufficient votes for execution");
        require(proposal.votesFor > proposal.votesAgainst, "More votes against than for");
        
        proposal.executed = true;
        
        // Add new version to contract versions
        uint256 newVersion = contractVersions[proposal.contractAddress].length + 1;
        contractVersions[proposal.contractAddress].push(ContractVersion({
            implementation: proposal.newImplementation,
            version: newVersion,
            deployedAt: block.timestamp,
            description: ""
        }));
        
        emit UpgradeExecuted(proposalId, proposal.contractAddress);
        emit ContractVersionAdded(proposal.contractAddress, newVersion, proposal.newImplementation);
    }

    function cancelUpgrade(bytes32 proposalId) external onlyRole(DEFAULT_ADMIN_ROLE) {
        UpgradeProposal storage proposal = upgradeProposals[proposalId];
        require(proposal.proposedAt > 0, "Proposal does not exist");
        require(!proposal.executed, "Proposal already executed");
        require(!proposal.cancelled, "Proposal already cancelled");
        
        proposal.cancelled = true;
        emit UpgradeCancelled(proposalId);
    }

    function getUpgradeProposal(bytes32 proposalId) external view returns (
        address contractAddress,
        address newImplementation,
        uint256 proposedAt,
        uint256 votingDeadline,
        uint256 votesFor,
        uint256 votesAgainst,
        bool executed,
        bool cancelled
    ) {
        UpgradeProposal memory proposal = upgradeProposals[proposalId];
        return (
            proposal.contractAddress,
            proposal.newImplementation,
            proposal.proposedAt,
            proposal.votingDeadline,
            proposal.votesFor,
            proposal.votesAgainst,
            proposal.executed,
            proposal.cancelled
        );
    }

    function getContractVersions(address contractAddress) external view returns (
        address[] memory implementations,
        uint256[] memory versions,
        uint256[] memory deployedAt
    ) {
        ContractVersion[] memory versions_ = contractVersions[contractAddress];
        uint256 length = versions_.length;
        
        address[] memory implementations_ = new address[](length);
        uint256[] memory versions__ = new uint256[](length);
        uint256[] memory deployedAt_ = new uint256[](length);
        
        for (uint256 i = 0; i < length; i++) {
            implementations_[i] = versions_[i].implementation;
            versions__[i] = versions_[i].version;
            deployedAt_[i] = versions_[i].deployedAt;
        }
        
        return (implementations_, versions__, deployedAt_);
    }

    function getLatestVersion(address contractAddress) external view returns (
        address implementation,
        uint256 version
    ) {
        ContractVersion[] memory versions_ = contractVersions[contractAddress];
        if (versions_.length == 0) {
            return (address(0), 0);
        }
        
        ContractVersion memory latest = versions_[versions_.length - 1];
        return (latest.implementation, latest.version);
    }
}

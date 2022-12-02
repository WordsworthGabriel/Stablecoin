// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IGovernance
 * @dev Interface for governance functionality
 */
interface IGovernance {
    /**
     * @dev Creates a new proposal
     * @param targets The target addresses for the proposal
     * @param values The values to send with the calls
     * @param calldatas The calldata for the calls
     * @param description The description of the proposal
     * @return The proposal ID
     */
    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description
    ) external returns (uint256);

    /**
     * @dev Casts a vote on a proposal
     * @param proposalId The proposal ID
     * @param support The vote support (0=against, 1=for, 2=abstain)
     */
    function castVote(uint256 proposalId, uint8 support) external;

    /**
     * @dev Casts a vote with reason
     * @param proposalId The proposal ID
     * @param support The vote support (0=against, 1=for, 2=abstain)
     * @param reason The reason for the vote
     */
    function castVoteWithReason(uint256 proposalId, uint8 support, string calldata reason) external;

    /**
     * @dev Executes a proposal
     * @param proposalId The proposal ID
     */
    function execute(uint256 proposalId) external;

    /**
     * @dev Returns the state of a proposal
     * @param proposalId The proposal ID
     * @return The proposal state
     */
    function state(uint256 proposalId) external view returns (uint8);

    /**
     * @dev Returns the votes cast for a proposal
     * @param proposalId The proposal ID
     * @param account The account address
     * @return The votes cast
     */
    function getVotes(uint256 proposalId, address account) external view returns (uint256);

    /**
     * @dev Returns the voting power of an account
     * @param account The account address
     * @return The voting power
     */
    function getVotingPower(address account) external view returns (uint256);

    /**
     * @dev Returns the proposal details
     * @param proposalId The proposal ID
     * @return targets The target addresses
     * @return values The values
     * @return calldatas The calldata
     * @return description The description
     * @return proposer The proposer address
     * @return startBlock The start block
     * @return endBlock The end block
     * @return forVotes The votes for
     * @return againstVotes The votes against
     * @return abstainVotes The abstain votes
     */
    function getProposal(uint256 proposalId) external view returns (
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description,
        address proposer,
        uint256 startBlock,
        uint256 endBlock,
        uint256 forVotes,
        uint256 againstVotes,
        uint256 abstainVotes
    );
}

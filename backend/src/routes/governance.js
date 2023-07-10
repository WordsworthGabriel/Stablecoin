const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Proposal:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         title:
 *           type: string
 *           example: "Increase Minimum Collateral Ratio"
 *         description:
 *           type: string
 *           example: "This proposal aims to increase the minimum collateral ratio from 150% to 160%"
 *         proposer:
 *           type: string
 *           example: "0x1234567890abcdef..."
 *         status:
 *           type: string
 *           enum: [active, passed, failed, executed, canceled]
 *         votesFor:
 *           type: number
 *           example: 1250000
 *         votesAgainst:
 *           type: number
 *           example: 450000
 *         totalVotes:
 *           type: number
 *           example: 1700000
 *         startTime:
 *           type: string
 *           format: date-time
 *         endTime:
 *           type: string
 *           format: date-time
 *         category:
 *           type: string
 *           enum: [parameter_change, contract_upgrade, emergency_action, treasury_management]
 */

/**
 * @swagger
 * /api/governance/proposals:
 *   get:
 *     summary: Get governance proposals
 *     tags: [Governance]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, passed, failed, executed, canceled]
 *         description: Filter by proposal status
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [parameter_change, contract_upgrade, emergency_action, treasury_management]
 *         description: Filter by proposal category
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of proposals to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of proposals to skip
 *     responses:
 *       200:
 *         description: Proposals retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 proposals:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Proposal'
 *                 total:
 *                   type: number
 *                   example: 25
 *                 hasMore:
 *                   type: boolean
 *                   example: true
 */
router.get('/proposals', async (req, res) => {
  try {
    const { status, category, limit = 20, offset = 0 } = req.query;
    
    // Mock proposal data
    const mockProposals = [
      {
        id: 1,
        title: 'Increase Minimum Collateral Ratio to 160%',
        description: 'This proposal aims to increase the minimum collateral ratio from 150% to 160% to improve system stability and reduce liquidation risk.',
        proposer: '0x1234567890abcdef1234567890abcdef12345678',
        status: 'active',
        votesFor: 1250000,
        votesAgainst: 450000,
        totalVotes: 1700000,
        startTime: '2023-06-01T00:00:00Z',
        endTime: '2023-06-08T00:00:00Z',
        category: 'parameter_change'
      },
      {
        id: 2,
        title: 'Add USDC as Collateral Type',
        description: 'Proposal to add USDC as a supported collateral type with 90% collateral factor.',
        proposer: '0xabcdef1234567890abcdef1234567890abcdef12',
        status: 'passed',
        votesFor: 2100000,
        votesAgainst: 300000,
        totalVotes: 2400000,
        startTime: '2023-05-15T00:00:00Z',
        endTime: '2023-05-22T00:00:00Z',
        category: 'contract_upgrade'
      },
      {
        id: 3,
        title: 'Emergency Pause Protocol',
        description: 'Emergency proposal to pause the protocol due to detected vulnerability.',
        proposer: '0x9876543210fedcba9876543210fedcba98765432',
        status: 'executed',
        votesFor: 1800000,
        votesAgainst: 0,
        totalVotes: 1800000,
        startTime: '2023-05-01T00:00:00Z',
        endTime: '2023-05-01T00:00:00Z',
        category: 'emergency_action'
      }
    ];
    
    // Filter proposals based on query parameters
    let filteredProposals = mockProposals;
    
    if (status) {
      filteredProposals = filteredProposals.filter(p => p.status === status);
    }
    
    if (category) {
      filteredProposals = filteredProposals.filter(p => p.category === category);
    }
    
    // Apply pagination
    const total = filteredProposals.length;
    const paginatedProposals = filteredProposals.slice(offset, offset + parseInt(limit));
    
    res.json({
      proposals: paginatedProposals,
      total,
      hasMore: offset + parseInt(limit) < total
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch proposals',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/governance/proposals/{id}:
 *   get:
 *     summary: Get proposal details by ID
 *     tags: [Governance]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Proposal ID
 *     responses:
 *       200:
 *         description: Proposal details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Proposal'
 *       404:
 *         description: Proposal not found
 */
router.get('/proposals/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Mock proposal details
    const proposal = {
      id: parseInt(id),
      title: 'Increase Minimum Collateral Ratio to 160%',
      description: 'This proposal aims to increase the minimum collateral ratio from 150% to 160% to improve system stability and reduce liquidation risk.',
      proposer: '0x1234567890abcdef1234567890abcdef12345678',
      status: 'active',
      votesFor: 1250000,
      votesAgainst: 450000,
      totalVotes: 1700000,
      startTime: '2023-06-01T00:00:00Z',
      endTime: '2023-06-08T00:00:00Z',
      category: 'parameter_change',
      details: {
        targets: ['0xStablecoinContract'],
        values: [0],
        calldatas: ['0xupdateMinCollateralRatio(uint256)'],
        descriptionHash: '0x...'
      },
      votingPower: {
        total: 5000000,
        used: 1700000,
        available: 3300000
      }
    };
    
    res.json(proposal);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch proposal details',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/governance/vote:
 *   post:
 *     summary: Cast a vote on a proposal
 *     tags: [Governance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - proposalId
 *               - support
 *               - voter
 *             properties:
 *               proposalId:
 *                 type: integer
 *                 example: 1
 *               support:
 *                 type: integer
 *                 enum: [0, 1, 2]
 *                 description: 0 = Against, 1 = For, 2 = Abstain
 *               voter:
 *                 type: string
 *                 example: "0x1234567890abcdef..."
 *               reason:
 *                 type: string
 *                 example: "I support this proposal because..."
 *     responses:
 *       200:
 *         description: Vote cast successfully
 *       400:
 *         description: Invalid vote data
 *       404:
 *         description: Proposal not found
 */
router.post('/vote', async (req, res) => {
  try {
    const { proposalId, support, voter, reason } = req.body;
    
    // Validate input
    if (!proposalId || support === undefined || !voter) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'proposalId, support, and voter are required'
      });
    }
    
    if (![0, 1, 2].includes(support)) {
      return res.status(400).json({
        error: 'Invalid support value',
        message: 'Support must be 0 (Against), 1 (For), or 2 (Abstain)'
      });
    }
    
    // Mock vote casting - in production, this would interact with the blockchain
    const vote = {
      proposalId,
      support,
      voter,
      reason: reason || '',
      timestamp: new Date().toISOString(),
      weight: 1000000, // Mock voting weight
      transactionHash: '0x' + Math.random().toString(16).substr(2, 64)
    };
    
    res.json({
      message: 'Vote cast successfully',
      vote
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to cast vote',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/governance/stats:
 *   get:
 *     summary: Get governance statistics
 *     tags: [Governance]
 *     responses:
 *       200:
 *         description: Governance statistics retrieved successfully
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = {
      totalProposals: 25,
      activeProposals: 3,
      passedProposals: 18,
      failedProposals: 4,
      totalVoters: 1250,
      totalVotingPower: 5000000,
      averageParticipation: 68.5,
      lastProposalTime: '2023-06-01T00:00:00Z',
      nextProposalDeadline: '2023-06-08T00:00:00Z'
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch governance statistics',
      message: error.message
    });
  }
});

module.exports = router;

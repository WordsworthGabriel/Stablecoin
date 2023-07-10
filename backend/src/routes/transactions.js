const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Transaction:
 *       type: object
 *       properties:
 *         hash:
 *           type: string
 *           example: "0x1234567890abcdef..."
 *         from:
 *           type: string
 *           example: "0xabcdef1234567890..."
 *         to:
 *           type: string
 *           example: "0x9876543210fedcba..."
 *         value:
 *           type: string
 *           example: "1000.00"
 *         type:
 *           type: string
 *           enum: [mint, burn, deposit, withdraw, liquidate]
 *         status:
 *           type: string
 *           enum: [pending, confirmed, failed]
 *         timestamp:
 *           type: string
 *           format: date-time
 *         blockNumber:
 *           type: number
 *           example: 12345678
 */

/**
 * @swagger
 * /api/transactions:
 *   get:
 *     summary: Get transaction history
 *     tags: [Transactions]
 *     parameters:
 *       - in: query
 *         name: user
 *         schema:
 *           type: string
 *         description: User address to filter transactions
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [mint, burn, deposit, withdraw, liquidate]
 *         description: Transaction type filter
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of transactions to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of transactions to skip
 *     responses:
 *       200:
 *         description: Transaction history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 transactions:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Transaction'
 *                 total:
 *                   type: number
 *                   example: 150
 *                 hasMore:
 *                   type: boolean
 *                   example: true
 */
router.get('/', async (req, res) => {
  try {
    const { user, type, limit = 50, offset = 0 } = req.query;
    
    // Mock transaction data - in production, this would query a database
    const mockTransactions = [
      {
        hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        from: '0xabcdef1234567890abcdef1234567890abcdef12',
        to: '0x9876543210fedcba9876543210fedcba98765432',
        value: '1000.00',
        type: 'mint',
        status: 'confirmed',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        blockNumber: 12345678
      },
      {
        hash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
        from: '0x9876543210fedcba9876543210fedcba98765432',
        to: '0x1234567890abcdef1234567890abcdef12345678',
        value: '500.00',
        type: 'burn',
        status: 'confirmed',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        blockNumber: 12345675
      },
      {
        hash: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
        from: '0x1234567890abcdef1234567890abcdef12345678',
        to: '0xabcdef1234567890abcdef1234567890abcdef12',
        value: '2.5',
        type: 'deposit',
        status: 'confirmed',
        timestamp: new Date(Date.now() - 10800000).toISOString(),
        blockNumber: 12345670
      }
    ];
    
    // Filter transactions based on query parameters
    let filteredTransactions = mockTransactions;
    
    if (user) {
      filteredTransactions = filteredTransactions.filter(tx => 
        tx.from.toLowerCase() === user.toLowerCase() || 
        tx.to.toLowerCase() === user.toLowerCase()
      );
    }
    
    if (type) {
      filteredTransactions = filteredTransactions.filter(tx => tx.type === type);
    }
    
    // Apply pagination
    const total = filteredTransactions.length;
    const paginatedTransactions = filteredTransactions.slice(offset, offset + parseInt(limit));
    
    res.json({
      transactions: paginatedTransactions,
      total,
      hasMore: offset + parseInt(limit) < total
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch transactions',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/transactions/{hash}:
 *   get:
 *     summary: Get transaction details by hash
 *     tags: [Transactions]
 *     parameters:
 *       - in: path
 *         name: hash
 *         required: true
 *         schema:
 *           type: string
 *         description: Transaction hash
 *     responses:
 *       200:
 *         description: Transaction details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Transaction'
 *       404:
 *         description: Transaction not found
 */
router.get('/:hash', async (req, res) => {
  try {
    const { hash } = req.params;
    
    // Mock transaction details - in production, this would query the blockchain
    const transaction = {
      hash,
      from: '0xabcdef1234567890abcdef1234567890abcdef12',
      to: '0x9876543210fedcba9876543210fedcba98765432',
      value: '1000.00',
      type: 'mint',
      status: 'confirmed',
      timestamp: new Date().toISOString(),
      blockNumber: 12345678,
      gasUsed: '21000',
      gasPrice: '20000000000',
      fee: '0.00042',
      nonce: 42,
      data: '0x...'
    };
    
    res.json(transaction);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch transaction details',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/transactions/pending:
 *   get:
 *     summary: Get pending transactions
 *     tags: [Transactions]
 *     responses:
 *       200:
 *         description: Pending transactions retrieved successfully
 */
router.get('/pending', async (req, res) => {
  try {
    // Mock pending transactions
    const pendingTransactions = [
      {
        hash: '0x1111111111111111111111111111111111111111111111111111111111111111',
        from: '0xabcdef1234567890abcdef1234567890abcdef12',
        to: '0x9876543210fedcba9876543210fedcba98765432',
        value: '750.00',
        type: 'mint',
        status: 'pending',
        timestamp: new Date().toISOString(),
        gasPrice: '25000000000'
      }
    ];
    
    res.json({
      transactions: pendingTransactions,
      count: pendingTransactions.length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch pending transactions',
      message: error.message
    });
  }
});

module.exports = router;

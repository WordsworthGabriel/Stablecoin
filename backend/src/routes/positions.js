const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Position:
 *       type: object
 *       properties:
 *         user:
 *           type: string
 *           example: "0x1234567890abcdef..."
 *         totalCollateralValue:
 *           type: string
 *           example: "5000.00"
 *         totalDebt:
 *           type: string
 *           example: "3000.00"
 *         collateralizationRatio:
 *           type: string
 *           example: "166.67"
 *         liquidationPrice:
 *           type: string
 *           example: "1500.00"
 *         isLiquidatable:
 *           type: boolean
 *           example: false
 *         collateralTokens:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               token:
 *                 type: string
 *                 example: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"
 *               symbol:
 *                 type: string
 *                 example: "ETH"
 *               amount:
 *                 type: string
 *                 example: "2.5"
 *               value:
 *                 type: string
 *                 example: "5000.00"
 *               collateralFactor:
 *                   type: number
 *                   example: 8000
 */

/**
 * @swagger
 * /api/positions/{user}:
 *   get:
 *     summary: Get user position details
 *     tags: [Positions]
 *     parameters:
 *       - in: path
 *         name: user
 *         required: true
 *         schema:
 *           type: string
 *         description: User address
 *     responses:
 *       200:
 *         description: Position details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Position'
 *       404:
 *         description: User not found
 */
router.get('/:user', async (req, res) => {
  try {
    const { user } = req.params;
    
    // Mock position data - in production, this would query the blockchain
    const position = {
      user,
      totalCollateralValue: '5000.00',
      totalDebt: '3000.00',
      collateralizationRatio: '166.67',
      liquidationPrice: '1500.00',
      isLiquidatable: false,
      collateralTokens: [
        {
          token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
          symbol: 'ETH',
          amount: '2.5',
          value: '5000.00',
          collateralFactor: 8000,
          liquidationThreshold: 8500
        }
      ],
      lastUpdated: new Date().toISOString()
    };

    res.json(position);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch position details',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/positions/{user}/collateral:
 *   get:
 *     summary: Get user collateral details
 *     tags: [Positions]
 *     parameters:
 *       - in: path
 *         name: user
 *         required: true
 *         schema:
 *           type: string
 *         description: User address
 *     responses:
 *       200:
 *         description: Collateral details retrieved successfully
 */
router.get('/:user/collateral', async (req, res) => {
  try {
    const { user } = req.params;
    
    const collateral = {
      user,
      totalValue: '5000.00',
      tokens: [
        {
          token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
          symbol: 'ETH',
          amount: '2.5',
          value: '5000.00',
          price: '2000.00',
          collateralFactor: 8000,
          liquidationThreshold: 8500,
          lastPriceUpdate: new Date().toISOString()
        }
      ],
      lastUpdated: new Date().toISOString()
    };

    res.json(collateral);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch collateral details',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/positions/{user}/debt:
 *   get:
 *     summary: Get user debt details
 *     tags: [Positions]
 *     parameters:
 *       - in: path
 *         name: user
 *         required: true
 *         schema:
 *           type: string
 *         description: User address
 *     responses:
 *       200:
 *         description: Debt details retrieved successfully
 */
router.get('/:user/debt', async (req, res) => {
  try {
    const { user } = req.params;
    
    const debt = {
      user,
      totalDebt: '3000.00',
      stablecoinBalance: '3000.00',
      interestRate: '5.0',
      lastInterestUpdate: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };

    res.json(debt);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch debt details',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/positions/{user}/risk:
 *   get:
 *     summary: Get user risk assessment
 *     tags: [Positions]
 *     parameters:
 *       - in: path
 *         name: user
 *         required: true
 *         schema:
 *           type: string
 *         description: User address
 *     responses:
 *       200:
 *         description: Risk assessment retrieved successfully
 */
router.get('/:user/risk', async (req, res) => {
  try {
    const { user } = req.params;
    
    const riskAssessment = {
      user,
      riskLevel: 'low',
      collateralizationRatio: 166.67,
      liquidationPrice: '1500.00',
      currentPrice: '2000.00',
      priceDropToLiquidation: 25.0,
      isLiquidatable: false,
      recommendations: [
        'Position is healthy',
        'Consider adding more collateral if prices become volatile',
        'Monitor liquidation price closely'
      ],
      lastUpdated: new Date().toISOString()
    };

    res.json(riskAssessment);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch risk assessment',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/positions/{user}/history:
 *   get:
 *     summary: Get user position history
 *     tags: [Positions]
 *     parameters:
 *       - in: path
 *         name: user
 *         required: true
 *         schema:
 *           type: string
 *         description: User address
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of history entries to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of history entries to skip
 *     responses:
 *       200:
 *         description: Position history retrieved successfully
 */
router.get('/:user/history', async (req, res) => {
  try {
    const { user } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    // Mock position history
    const history = [
      {
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        action: 'deposit',
        token: 'ETH',
        amount: '1.0',
        value: '2000.00',
        collateralizationRatio: 200.0
      },
      {
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        action: 'mint',
        amount: '1000.00',
        collateralizationRatio: 200.0
      },
      {
        timestamp: new Date(Date.now() - 10800000).toISOString(),
        action: 'deposit',
        token: 'ETH',
        amount: '1.5',
        value: '3000.00',
        collateralizationRatio: 166.67
      }
    ];
    
    const paginatedHistory = history.slice(offset, offset + parseInt(limit));
    
    res.json({
      user,
      history: paginatedHistory,
      total: history.length,
      hasMore: offset + parseInt(limit) < history.length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch position history',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/positions/liquidatable:
 *   get:
 *     summary: Get liquidatable positions
 *     tags: [Positions]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of positions to return
 *     responses:
 *       200:
 *         description: Liquidatable positions retrieved successfully
 */
router.get('/liquidatable', async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    
    // Mock liquidatable positions
    const liquidatablePositions = [
      {
        user: '0x1111111111111111111111111111111111111111',
        collateralValue: '1800.00',
        debt: '1500.00',
        collateralizationRatio: '120.00',
        liquidationPrice: '1500.00',
        currentPrice: '1800.00',
        timeToLiquidation: 3600 // 1 hour
      },
      {
        user: '0x2222222222222222222222222222222222222222',
        collateralValue: '2200.00',
        debt: '2000.00',
        collateralizationRatio: '110.00',
        liquidationPrice: '2000.00',
        currentPrice: '2200.00',
        timeToLiquidation: 7200 // 2 hours
      }
    ];
    
    const limitedPositions = liquidatablePositions.slice(0, parseInt(limit));
    
    res.json({
      positions: limitedPositions,
      count: limitedPositions.length,
      totalLiquidatable: liquidatablePositions.length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch liquidatable positions',
      message: error.message
    });
  }
});

module.exports = router;

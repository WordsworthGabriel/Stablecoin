const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     ProtocolStats:
 *       type: object
 *       properties:
 *         totalSupply:
 *           type: string
 *           example: "1234567.89"
 *         totalCollateral:
 *           type: string
 *           example: "1850000.00"
 *         collateralRatio:
 *           type: string
 *           example: "150.0"
 *         price:
 *           type: string
 *           example: "1.00"
 *         change24h:
 *           type: number
 *           example: 0.02
 *         activeUsers:
 *           type: number
 *           example: 1234
 *         transactions24h:
 *           type: number
 *           example: 567
 */

/**
 * @swagger
 * /api/stats:
 *   get:
 *     summary: Get protocol statistics
 *     tags: [Statistics]
 *     responses:
 *       200:
 *         description: Protocol statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProtocolStats'
 */
router.get('/', async (req, res) => {
  try {
    // In a real implementation, this would fetch data from the blockchain
    // and database. For now, we'll return mock data.
    const stats = {
      totalSupply: '1,234,567.89',
      totalCollateral: '1,850,000.00',
      collateralRatio: '150.0',
      price: '1.00',
      change24h: 0.02,
      activeUsers: 1234,
      transactions24h: 567,
      liquidations24h: 12,
      avgCollateralRatio: 156.7,
      systemHealth: 'healthy',
      lastUpdated: new Date().toISOString()
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch protocol statistics',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/stats/historical:
 *   get:
 *     summary: Get historical statistics
 *     tags: [Statistics]
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [1D, 7D, 30D, 90D]
 *         description: Time period for historical data
 *       - in: query
 *         name: metric
 *         schema:
 *           type: string
 *           enum: [supply, collateral, price, users]
 *         description: Metric to retrieve
 *     responses:
 *       200:
 *         description: Historical data retrieved successfully
 */
router.get('/historical', async (req, res) => {
  try {
    const { period = '7D', metric = 'supply' } = req.query;
    
    // Generate mock historical data
    const dataPoints = period === '1D' ? 24 : period === '7D' ? 7 : period === '30D' ? 30 : 90;
    const historicalData = [];
    
    const now = new Date();
    for (let i = dataPoints - 1; i >= 0; i--) {
      const date = new Date(now);
      if (period === '1D') {
        date.setHours(date.getHours() - i);
      } else {
        date.setDate(date.getDate() - i);
      }
      
      let value;
      switch (metric) {
        case 'supply':
          value = 1000000 + Math.random() * 500000;
          break;
        case 'collateral':
          value = 1500000 + Math.random() * 700000;
          break;
        case 'price':
          value = 0.98 + Math.random() * 0.04;
          break;
        case 'users':
          value = 1000 + Math.random() * 500;
          break;
        default:
          value = 1000000 + Math.random() * 500000;
      }
      
      historicalData.push({
        timestamp: date.toISOString(),
        value: Math.round(value * 100) / 100
      });
    }

    res.json({
      metric,
      period,
      data: historicalData
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch historical data',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/stats/collateral:
 *   get:
 *     summary: Get collateral statistics
 *     tags: [Statistics]
 *     responses:
 *       200:
 *         description: Collateral statistics retrieved successfully
 */
router.get('/collateral', async (req, res) => {
  try {
    const collateralStats = {
      totalValue: '1,850,000.00',
      byType: [
        { type: 'ETH', value: '1,200,000.00', percentage: 64.9 },
        { type: 'WBTC', value: '450,000.00', percentage: 24.3 },
        { type: 'USDC', value: '200,000.00', percentage: 10.8 }
      ],
      avgCollateralRatio: 156.7,
      minCollateralRatio: 150.0,
      liquidationThreshold: 120.0,
      lastUpdated: new Date().toISOString()
    };

    res.json(collateralStats);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch collateral statistics',
      message: error.message
    });
  }
});

module.exports = router;

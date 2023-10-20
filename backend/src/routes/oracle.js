const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     PriceData:
 *       type: object
 *       properties:
 *         token:
 *           type: string
 *           example: "0x1234567890abcdef..."
 *         symbol:
 *           type: string
 *           example: "ETH"
 *         price:
 *           type: string
 *           example: "2000.50"
 *         timestamp:
 *           type: string
 *           format: date-time
 *         source:
 *           type: string
 *           example: "chainlink"
 *         staleness:
 *           type: number
 *           example: 300
 *         change24h:
 *           type: number
 *           example: 2.5
 */

/**
 * @swagger
 * /api/oracle/prices:
 *   get:
 *     summary: Get current prices for all supported tokens
 *     tags: [Oracle]
 *     responses:
 *       200:
 *         description: Price data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 prices:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/PriceData'
 *                 lastUpdated:
 *                   type: string
 *                   format: date-time
 */
router.get('/prices', async (req, res) => {
  try {
    // Mock price data - in production, this would query the blockchain
    const prices = [
      {
        token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', // WETH
        symbol: 'ETH',
        price: '2000.50',
        timestamp: new Date().toISOString(),
        source: 'chainlink',
        staleness: 300, // 5 minutes
        change24h: 2.5
      },
      {
        token: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', // WBTC
        symbol: 'WBTC',
        price: '45000.00',
        timestamp: new Date().toISOString(),
        source: 'chainlink',
        staleness: 600, // 10 minutes
        change24h: -1.2
      },
      {
        token: '0xA0b86a33E6441b8c4C8C0d4B0cF62Fd74DD9f56D', // USDC
        symbol: 'USDC',
        price: '1.00',
        timestamp: new Date().toISOString(),
        source: 'chainlink',
        staleness: 60, // 1 minute
        change24h: 0.0
      }
    ];

    res.json({
      prices,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch price data',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/oracle/prices/{token}:
 *   get:
 *     summary: Get price for a specific token
 *     tags: [Oracle]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Token contract address
 *     responses:
 *       200:
 *         description: Price data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PriceData'
 *       404:
 *         description: Token not found
 */
router.get('/prices/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    // Mock price data for specific token
    const priceData = {
      token,
      symbol: 'ETH',
      price: '2000.50',
      timestamp: new Date().toISOString(),
      source: 'chainlink',
      staleness: 300,
      change24h: 2.5,
      aggregator: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419',
      decimals: 8
    };

    res.json(priceData);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch token price',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/oracle/prices/{token}/history:
 *   get:
 *     summary: Get historical price data for a token
 *     tags: [Oracle]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Token contract address
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [1H, 4H, 1D, 7D, 30D]
 *         description: Time period for historical data
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *         description: Number of data points to return
 *     responses:
 *       200:
 *         description: Historical price data retrieved successfully
 */
router.get('/prices/:token/history', async (req, res) => {
  try {
    const { token } = req.params;
    const { period = '1D', limit = 100 } = req.query;
    
    // Generate mock historical data
    const dataPoints = Math.min(parseInt(limit), 1000);
    const historicalData = [];
    
    const now = new Date();
    const intervalMs = period === '1H' ? 60000 : // 1 minute
                      period === '4H' ? 240000 : // 4 minutes
                      period === '1D' ? 1440000 : // 24 minutes
                      period === '7D' ? 10080000 : // 168 minutes
                      43200000; // 30 days - 720 minutes
    
    for (let i = dataPoints - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * intervalMs));
      const basePrice = 2000;
      const volatility = 0.02; // 2% volatility
      const randomChange = (Math.random() - 0.5) * volatility;
      const price = basePrice * (1 + randomChange);
      
      historicalData.push({
        timestamp: timestamp.toISOString(),
        price: Math.round(price * 100) / 100,
        volume: Math.random() * 1000000
      });
    }

    res.json({
      token,
      period,
      data: historicalData
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch historical price data',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/oracle/feeds:
 *   get:
 *     summary: Get all price feeds
 *     tags: [Oracle]
 *     responses:
 *       200:
 *         description: Price feeds retrieved successfully
 */
router.get('/feeds', async (req, res) => {
  try {
    const feeds = [
      {
        token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
        symbol: 'ETH',
        aggregator: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419',
        maxStaleness: 3600,
        isActive: true,
        lastUpdate: new Date().toISOString()
      },
      {
        token: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
        symbol: 'WBTC',
        aggregator: '0xF4030086522a5bEEa4988F8c5EeB7F7D1b0F4D4',
        maxStaleness: 3600,
        isActive: true,
        lastUpdate: new Date().toISOString()
      },
      {
        token: '0xA0b86a33E6441b8c4C8C0d4B0cF62Fd74DD9f56D',
        symbol: 'USDC',
        aggregator: '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6',
        maxStaleness: 3600,
        isActive: true,
        lastUpdate: new Date().toISOString()
      }
    ];

    res.json({
      feeds,
      totalFeeds: feeds.length,
      activeFeeds: feeds.filter(f => f.isActive).length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch price feeds',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/oracle/health:
 *   get:
 *     summary: Get oracle health status
 *     tags: [Oracle]
 *     responses:
 *       200:
 *         description: Oracle health status retrieved successfully
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      totalFeeds: 3,
      activeFeeds: 3,
      staleFeeds: 0,
      lastUpdate: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
      checks: {
        chainlink: 'healthy',
        fallback: 'healthy',
        staleness: 'healthy'
      }
    };

    res.json(health);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch oracle health',
      message: error.message
    });
  }
});

module.exports = router;

# Stablecoin Protocol API Documentation

## Overview

The Stablecoin Protocol API provides comprehensive endpoints for interacting with the protocol, including statistics, transactions, governance, and position management.

## Base URL

```
Production: https://api.stablecoin-protocol.com
Development: http://localhost:3001
```

## Authentication

Currently, the API does not require authentication for read operations. Write operations may require authentication in future versions.

## Rate Limiting

- **Rate Limit**: 100 requests per 15 minutes per IP
- **Headers**: Rate limit information is included in response headers
- **Exceeded**: Returns 429 status code when limit exceeded

## Endpoints

### Health

#### GET /api/health

Get basic health status of the API.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-11-20T16:45:00Z",
  "uptime": 3600,
  "version": "1.0.0"
}
```

#### GET /api/health/detailed

Get detailed health information including system metrics.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-11-20T16:45:00Z",
  "uptime": 3600,
  "version": "1.0.0",
  "memory": {
    "used": 128,
    "total": 512,
    "external": 64
  },
  "cpu": {
    "loadAverage": [0.5, 0.3, 0.2],
    "platform": "linux",
    "arch": "x64"
  },
  "services": {
    "database": "connected",
    "redis": "connected",
    "blockchain": "connected"
  }
}
```

### Statistics

#### GET /api/stats

Get protocol statistics.

**Response:**
```json
{
  "totalSupply": "1,234,567.89",
  "totalCollateral": "1,850,000.00",
  "collateralRatio": "150.0",
  "price": "1.00",
  "change24h": 0.02,
  "activeUsers": 1234,
  "transactions24h": 567,
  "liquidations24h": 12,
  "avgCollateralRatio": 156.7,
  "systemHealth": "healthy",
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

#### GET /api/stats/historical

Get historical statistics.

**Query Parameters:**
- `period` (string): Time period (1D, 7D, 30D, 90D)
- `metric` (string): Metric type (supply, collateral, price, users)

**Response:**
```json
{
  "metric": "supply",
  "period": "7D",
  "data": [
    {
      "timestamp": "2023-11-20T00:00:00Z",
      "value": 1000000
    }
  ]
}
```

#### GET /api/stats/collateral

Get collateral statistics.

**Response:**
```json
{
  "totalValue": "1,850,000.00",
  "byType": [
    {
      "type": "ETH",
      "value": "1,200,000.00",
      "percentage": 64.9
    }
  ],
  "avgCollateralRatio": 156.7,
  "minCollateralRatio": 150.0,
  "liquidationThreshold": 120.0,
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

### Transactions

#### GET /api/transactions

Get transaction history.

**Query Parameters:**
- `user` (string): User address filter
- `type` (string): Transaction type (mint, burn, deposit, withdraw, liquidate)
- `limit` (number): Number of transactions (default: 50)
- `offset` (number): Number to skip (default: 0)

**Response:**
```json
{
  "transactions": [
    {
      "hash": "0x1234567890abcdef...",
      "from": "0xabcdef1234567890...",
      "to": "0x9876543210fedcba...",
      "value": "1000.00",
      "type": "mint",
      "status": "confirmed",
      "timestamp": "2023-11-20T15:45:00Z",
      "blockNumber": 12345678
    }
  ],
  "total": 150,
  "hasMore": true
}
```

#### GET /api/transactions/{hash}

Get transaction details by hash.

**Response:**
```json
{
  "hash": "0x1234567890abcdef...",
  "from": "0xabcdef1234567890...",
  "to": "0x9876543210fedcba...",
  "value": "1000.00",
  "type": "mint",
  "status": "confirmed",
  "timestamp": "2023-11-20T15:45:00Z",
  "blockNumber": 12345678,
  "gasUsed": "21000",
  "gasPrice": "20000000000",
  "fee": "0.00042",
  "nonce": 42,
  "data": "0x..."
}
```

#### GET /api/transactions/pending

Get pending transactions.

**Response:**
```json
{
  "transactions": [
    {
      "hash": "0x1111111111111111...",
      "from": "0xabcdef1234567890...",
      "to": "0x9876543210fedcba...",
      "value": "750.00",
      "type": "mint",
      "status": "pending",
      "timestamp": "2023-11-20T16:45:00Z",
      "gasPrice": "25000000000"
    }
  ],
  "count": 1
}
```

### Governance

#### GET /api/governance/proposals

Get governance proposals.

**Query Parameters:**
- `status` (string): Filter by status (active, passed, failed, executed, canceled)
- `category` (string): Filter by category (parameter_change, contract_upgrade, emergency_action, treasury_management)
- `limit` (number): Number of proposals (default: 20)
- `offset` (number): Number to skip (default: 0)

**Response:**
```json
{
  "proposals": [
    {
      "id": 1,
      "title": "Increase Minimum Collateral Ratio to 160%",
      "description": "This proposal aims to increase the minimum collateral ratio...",
      "proposer": "0x1234567890abcdef...",
      "status": "active",
      "votesFor": 1250000,
      "votesAgainst": 450000,
      "totalVotes": 1700000,
      "startTime": "2023-06-01T00:00:00Z",
      "endTime": "2023-06-08T00:00:00Z",
      "category": "parameter_change"
    }
  ],
  "total": 25,
  "hasMore": true
}
```

#### GET /api/governance/proposals/{id}

Get proposal details by ID.

**Response:**
```json
{
  "id": 1,
  "title": "Increase Minimum Collateral Ratio to 160%",
  "description": "This proposal aims to increase the minimum collateral ratio...",
  "proposer": "0x1234567890abcdef...",
  "status": "active",
  "votesFor": 1250000,
  "votesAgainst": 450000,
  "totalVotes": 1700000,
  "startTime": "2023-06-01T00:00:00Z",
  "endTime": "2023-06-08T00:00:00Z",
  "category": "parameter_change",
  "details": {
    "targets": ["0xStablecoinContract"],
    "values": [0],
    "calldatas": ["0xupdateMinCollateralRatio(uint256)"],
    "descriptionHash": "0x..."
  },
  "votingPower": {
    "total": 5000000,
    "used": 1700000,
    "available": 3300000
  }
}
```

#### POST /api/governance/vote

Cast a vote on a proposal.

**Request Body:**
```json
{
  "proposalId": 1,
  "support": 1,
  "voter": "0x1234567890abcdef...",
  "reason": "I support this proposal because..."
}
```

**Response:**
```json
{
  "message": "Vote cast successfully",
  "vote": {
    "proposalId": 1,
    "support": 1,
    "voter": "0x1234567890abcdef...",
    "reason": "I support this proposal because...",
    "timestamp": "2023-11-20T16:45:00Z",
    "weight": 1000000,
    "transactionHash": "0x..."
  }
}
```

#### GET /api/governance/stats

Get governance statistics.

**Response:**
```json
{
  "totalProposals": 25,
  "activeProposals": 3,
  "passedProposals": 18,
  "failedProposals": 4,
  "totalVoters": 1250,
  "totalVotingPower": 5000000,
  "averageParticipation": 68.5,
  "lastProposalTime": "2023-06-01T00:00:00Z",
  "nextProposalDeadline": "2023-06-08T00:00:00Z"
}
```

### Oracle

#### GET /api/oracle/prices

Get current prices for all supported tokens.

**Response:**
```json
{
  "prices": [
    {
      "token": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      "symbol": "ETH",
      "price": "2000.50",
      "timestamp": "2023-11-20T16:45:00Z",
      "source": "chainlink",
      "staleness": 300,
      "change24h": 2.5
    }
  ],
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

#### GET /api/oracle/prices/{token}

Get price for a specific token.

**Response:**
```json
{
  "token": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
  "symbol": "ETH",
  "price": "2000.50",
  "timestamp": "2023-11-20T16:45:00Z",
  "source": "chainlink",
  "staleness": 300,
  "change24h": 2.5,
  "aggregator": "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419",
  "decimals": 8
}
```

#### GET /api/oracle/prices/{token}/history

Get historical price data for a token.

**Query Parameters:**
- `period` (string): Time period (1H, 4H, 1D, 7D, 30D)
- `limit` (number): Number of data points (default: 100)

**Response:**
```json
{
  "token": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
  "period": "1D",
  "data": [
    {
      "timestamp": "2023-11-20T00:00:00Z",
      "price": 2000.50,
      "volume": 1000000
    }
  ]
}
```

#### GET /api/oracle/feeds

Get all price feeds.

**Response:**
```json
{
  "feeds": [
    {
      "token": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      "symbol": "ETH",
      "aggregator": "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419",
      "maxStaleness": 3600,
      "isActive": true,
      "lastUpdate": "2023-11-20T16:45:00Z"
    }
  ],
  "totalFeeds": 3,
  "activeFeeds": 3
}
```

#### GET /api/oracle/health

Get oracle health status.

**Response:**
```json
{
  "status": "healthy",
  "totalFeeds": 3,
  "activeFeeds": 3,
  "staleFeeds": 0,
  "lastUpdate": "2023-11-20T16:45:00Z",
  "uptime": 3600,
  "version": "1.0.0",
  "checks": {
    "chainlink": "healthy",
    "fallback": "healthy",
    "staleness": "healthy"
  }
}
```

### Positions

#### GET /api/positions/{user}

Get user position details.

**Response:**
```json
{
  "user": "0x1234567890abcdef...",
  "totalCollateralValue": "5000.00",
  "totalDebt": "3000.00",
  "collateralizationRatio": "166.67",
  "liquidationPrice": "1500.00",
  "isLiquidatable": false,
  "collateralTokens": [
    {
      "token": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      "symbol": "ETH",
      "amount": "2.5",
      "value": "5000.00",
      "collateralFactor": 8000,
      "liquidationThreshold": 8500
    }
  ],
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

#### GET /api/positions/{user}/collateral

Get user collateral details.

**Response:**
```json
{
  "user": "0x1234567890abcdef...",
  "totalValue": "5000.00",
  "tokens": [
    {
      "token": "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      "symbol": "ETH",
      "amount": "2.5",
      "value": "5000.00",
      "price": "2000.00",
      "collateralFactor": 8000,
      "liquidationThreshold": 8500,
      "lastPriceUpdate": "2023-11-20T16:45:00Z"
    }
  ],
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

#### GET /api/positions/{user}/debt

Get user debt details.

**Response:**
```json
{
  "user": "0x1234567890abcdef...",
  "totalDebt": "3000.00",
  "stablecoinBalance": "3000.00",
  "interestRate": "5.0",
  "lastInterestUpdate": "2023-11-20T16:45:00Z",
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

#### GET /api/positions/{user}/risk

Get user risk assessment.

**Response:**
```json
{
  "user": "0x1234567890abcdef...",
  "riskLevel": "low",
  "collateralizationRatio": 166.67,
  "liquidationPrice": "1500.00",
  "currentPrice": "2000.00",
  "priceDropToLiquidation": 25.0,
  "isLiquidatable": false,
  "recommendations": [
    "Position is healthy",
    "Consider adding more collateral if prices become volatile",
    "Monitor liquidation price closely"
  ],
  "lastUpdated": "2023-11-20T16:45:00Z"
}
```

#### GET /api/positions/{user}/history

Get user position history.

**Query Parameters:**
- `limit` (number): Number of entries (default: 50)
- `offset` (number): Number to skip (default: 0)

**Response:**
```json
{
  "user": "0x1234567890abcdef...",
  "history": [
    {
      "timestamp": "2023-11-20T15:45:00Z",
      "action": "deposit",
      "token": "ETH",
      "amount": "1.0",
      "value": "2000.00",
      "collateralizationRatio": 200.0
    }
  ],
  "total": 10,
  "hasMore": false
}
```

#### GET /api/positions/liquidatable

Get liquidatable positions.

**Query Parameters:**
- `limit` (number): Number of positions (default: 20)

**Response:**
```json
{
  "positions": [
    {
      "user": "0x1111111111111111111111111111111111111111",
      "collateralValue": "1800.00",
      "debt": "1500.00",
      "collateralizationRatio": "120.00",
      "liquidationPrice": "1500.00",
      "currentPrice": "1800.00",
      "timeToLiquidation": 3600
    }
  ],
  "count": 1,
  "totalLiquidatable": 1
}
```

## Error Responses

All endpoints may return error responses with the following format:

```json
{
  "error": "Error type",
  "message": "Detailed error message",
  "code": "ERROR_CODE",
  "timestamp": "2023-11-20T16:45:00Z"
}
```

### Common Error Codes

- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `429`: Too Many Requests
- `500`: Internal Server Error

## Rate Limiting

Rate limiting is applied per IP address:

- **Limit**: 100 requests per 15 minutes
- **Headers**: 
  - `X-RateLimit-Limit`: Request limit
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset timestamp

## SDKs and Libraries

### JavaScript/TypeScript

```bash
npm install @stablecoin-protocol/sdk
```

```javascript
import { StablecoinAPI } from '@stablecoin-protocol/sdk';

const api = new StablecoinAPI({
  baseURL: 'https://api.stablecoin-protocol.com'
});

// Get protocol stats
const stats = await api.getStats();

// Get user position
const position = await api.getPosition('0x...');
```

### Python

```bash
pip install stablecoin-protocol-sdk
```

```python
from stablecoin_protocol import StablecoinAPI

api = StablecoinAPI(base_url='https://api.stablecoin-protocol.com')

# Get protocol stats
stats = api.get_stats()

# Get user position
position = api.get_position('0x...')
```

## Support

For API support and questions:

- **Documentation**: [docs.stablecoin-protocol.com](https://docs.stablecoin-protocol.com)
- **Discord**: [discord.gg/stablecoin](https://discord.gg/stablecoin)
- **Email**: api-support@stablecoin-protocol.com

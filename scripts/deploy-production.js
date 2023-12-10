const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

/**
 * Production Deployment Script
 * Deploys contracts to mainnet with proper configuration
 */

async function main() {
  console.log('🚀 Starting production deployment...\n');

  // Verify we're on mainnet
  const network = await ethers.provider.getNetwork();
  if (network.chainId !== 1) {
    throw new Error('This script should only be run on mainnet');
  }

  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log('Deploying with account:', deployer.address);
  console.log('Account balance:', ethers.utils.formatEther(await deployer.getBalance()));

  // Production configuration
  const config = {
    stablecoin: {
      name: 'Stablecoin USD',
      symbol: 'USD',
    },
    governance: {
      votingDelay: 1, // 1 block
      votingPeriod: 17280, // ~3 days
      proposalThreshold: ethers.utils.parseEther('100000'), // 100k tokens
      quorumNumerator: 4, // 4%
    },
    collateral: {
      minRatio: 15000, // 150%
      liquidationThreshold: 12000, // 120%
    },
    fees: {
      minting: 50, // 0.5%
      burning: 30, // 0.3%
    },
    security: {
      maxDailyVolume: ethers.utils.parseEther('10000000'), // 10M
      maxSingleTransaction: ethers.utils.parseEther('1000000'), // 1M
    }
  };

  // Deploy contracts
  console.log('\n📦 Deploying contracts...');
  
  // 1. Deploy PriceOracle
  console.log('Deploying PriceOracle...');
  const PriceOracle = await ethers.getContractFactory('PriceOracle');
  const priceOracle = await PriceOracle.deploy();
  await priceOracle.deployed();
  console.log('PriceOracle deployed to:', priceOracle.address);

  // 2. Deploy CollateralManager
  console.log('Deploying CollateralManager...');
  const CollateralManager = await ethers.getContractFactory('CollateralManager');
  const collateralManager = await CollateralManager.deploy(
    ethers.constants.AddressZero, // Will be updated
    priceOracle.address
  );
  await collateralManager.deployed();
  console.log('CollateralManager deployed to:', collateralManager.address);

  // 3. Deploy Stablecoin
  console.log('Deploying Stablecoin...');
  const Stablecoin = await ethers.getContractFactory('Stablecoin');
  const stablecoin = await Stablecoin.deploy(
    config.stablecoin.name,
    config.stablecoin.symbol,
    collateralManager.address,
    priceOracle.address,
    deployer.address // Fee recipient
  );
  await stablecoin.deployed();
  console.log('Stablecoin deployed to:', stablecoin.address);

  // 4. Update CollateralManager with Stablecoin address
  console.log('Updating CollateralManager...');
  await collateralManager.updateStablecoin(stablecoin.address);

  // 5. Deploy GovernanceToken
  console.log('Deploying GovernanceToken...');
  const GovernanceToken = await ethers.getContractFactory('GovernanceToken');
  const governanceToken = await GovernanceToken.deploy(
    'Stablecoin Governance Token',
    'SGT',
    deployer.address
  );
  await governanceToken.deployed();
  console.log('GovernanceToken deployed to:', governanceToken.address);

  // 6. Deploy TimelockController
  console.log('Deploying TimelockController...');
  const TimelockController = await ethers.getContractFactory('TimelockController');
  const timelock = await TimelockController.deploy(
    17280, // 3 days delay
    [deployer.address], // proposers
    [deployer.address], // executors
    deployer.address // admin
  );
  await timelock.deployed();
  console.log('TimelockController deployed to:', timelock.address);

  // 7. Deploy Governance
  console.log('Deploying Governance...');
  const Governance = await ethers.getContractFactory('Governance');
  const governance = await Governance.deploy(
    governanceToken.address,
    timelock.address,
    stablecoin.address,
    collateralManager.address,
    priceOracle.address,
    config.governance.votingDelay,
    config.governance.votingPeriod,
    config.governance.proposalThreshold,
    config.governance.quorumNumerator
  );
  await governance.deployed();
  console.log('Governance deployed to:', governance.address);

  // 8. Deploy SecurityManager
  console.log('Deploying SecurityManager...');
  const SecurityManager = await ethers.getContractFactory('SecurityManager');
  const securityManager = await SecurityManager.deploy();
  await securityManager.deployed();
  console.log('SecurityManager deployed to:', securityManager.address);

  // 9. Deploy MetricsCollector
  console.log('Deploying MetricsCollector...');
  const MetricsCollector = await ethers.getContractFactory('MetricsCollector');
  const metricsCollector = await MetricsCollector.deploy();
  await metricsCollector.deployed();
  console.log('MetricsCollector deployed to:', metricsCollector.address);

  // Configure contracts
  console.log('\n⚙️ Configuring contracts...');
  
  // Set up collateral tokens
  const collateralTokens = [
    {
      address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', // WETH
      symbol: 'ETH',
      collateralFactor: 8000, // 80%
      liquidationThreshold: 8500, // 85%
      liquidationPenalty: 800, // 8%
      priceFeed: '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419' // ETH/USD
    },
    {
      address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', // WBTC
      symbol: 'WBTC',
      collateralFactor: 7500, // 75%
      liquidationThreshold: 8000, // 80%
      liquidationPenalty: 1000, // 10%
      priceFeed: '0xF4030086522a5bEEa4988F8c5EeB7F7D1b0F4D4' // WBTC/USD
    },
    {
      address: '0xA0b86a33E6441b8c4C8C0d4B0cF62Fd74DD9f56D', // USDC
      symbol: 'USDC',
      collateralFactor: 9000, // 90%
      liquidationThreshold: 9500, // 95%
      liquidationPenalty: 500, // 5%
      priceFeed: '0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6' // USDC/USD
    }
  ];

  for (const token of collateralTokens) {
    console.log(`Adding ${token.symbol} as collateral...`);
    await collateralManager.addCollateralToken(
      token.address,
      token.collateralFactor,
      token.liquidationThreshold,
      token.liquidationPenalty
    );
    
    await priceOracle.addToken(token.address, token.priceFeed, 3600); // 1 hour staleness
  }

  // Configure security parameters
  console.log('Configuring security parameters...');
  await securityManager.updateVolumeLimits(
    config.security.maxDailyVolume,
    config.security.maxSingleTransaction
  );

  // Set up governance permissions
  console.log('Setting up governance permissions...');
  await timelock.grantRole(await timelock.PROPOSER_ROLE(), governance.address);
  await timelock.grantRole(await timelock.EXECUTOR_ROLE(), governance.address);
  await timelock.revokeRole(await timelock.TIMELOCK_ADMIN_ROLE(), deployer.address);

  // Transfer ownership to governance
  console.log('Transferring ownership to governance...');
  await stablecoin.transferOwnership(timelock.address);
  await collateralManager.transferOwnership(timelock.address);
  await priceOracle.transferOwnership(timelock.address);
  await securityManager.transferOwnership(timelock.address);
  await metricsCollector.transferOwnership(timelock.address);

  // Save deployment info
  const deploymentInfo = {
    network: 'mainnet',
    chainId: 1,
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      stablecoin: stablecoin.address,
      collateralManager: collateralManager.address,
      priceOracle: priceOracle.address,
      governanceToken: governanceToken.address,
      governance: governance.address,
      timelock: timelock.address,
      securityManager: securityManager.address,
      metricsCollector: metricsCollector.address
    },
    configuration: config,
    collateralTokens: collateralTokens
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, '..', 'deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save deployment info
  const filename = `mainnet-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));

  console.log('\n✅ Production deployment completed successfully!');
  console.log('\n📋 Contract Addresses:');
  console.log('====================');
  console.log('Stablecoin:', stablecoin.address);
  console.log('CollateralManager:', collateralManager.address);
  console.log('PriceOracle:', priceOracle.address);
  console.log('GovernanceToken:', governanceToken.address);
  console.log('Governance:', governance.address);
  console.log('TimelockController:', timelock.address);
  console.log('SecurityManager:', securityManager.address);
  console.log('MetricsCollector:', metricsCollector.address);
  
  console.log('\n🔧 Next Steps:');
  console.log('1. Verify contracts on Etherscan');
  console.log('2. Update frontend configuration');
  console.log('3. Deploy monitoring infrastructure');
  console.log('4. Conduct final security audit');
  console.log('5. Announce to community');
  
  console.log(`\n💾 Deployment info saved to: ${filepath}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Production deployment failed:', error);
    process.exit(1);
  });

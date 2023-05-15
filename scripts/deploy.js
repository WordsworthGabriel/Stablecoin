const { ethers } = require('hardhat');

async function main() {
  console.log('🚀 Starting deployment of Stablecoin Protocol...\n');

  // Get the contract factories
  const Stablecoin = await ethers.getContractFactory('Stablecoin');
  const CollateralManager = await ethers.getContractFactory('CollateralManager');
  const PriceOracle = await ethers.getContractFactory('PriceOracle');
  const GovernanceToken = await ethers.getContractFactory('GovernanceToken');
  const SecurityManager = await ethers.getContractFactory('SecurityManager');

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);
  console.log('Account balance:', ethers.utils.formatEther(await deployer.getBalance()));

  // Deploy PriceOracle first
  console.log('\n📊 Deploying PriceOracle...');
  const priceOracle = await PriceOracle.deploy();
  await priceOracle.deployed();
  console.log('PriceOracle deployed to:', priceOracle.address);

  // Deploy CollateralManager
  console.log('\n🏦 Deploying CollateralManager...');
  const collateralManager = await CollateralManager.deploy(
    ethers.constants.AddressZero, // Will be updated after stablecoin deployment
    priceOracle.address
  );
  await collateralManager.deployed();
  console.log('CollateralManager deployed to:', collateralManager.address);

  // Deploy Stablecoin
  console.log('\n💰 Deploying Stablecoin...');
  const stablecoin = await Stablecoin.deploy(
    'Stablecoin USD',
    'USD',
    collateralManager.address,
    priceOracle.address,
    deployer.address // Fee recipient
  );
  await stablecoin.deployed();
  console.log('Stablecoin deployed to:', stablecoin.address);

  // Update CollateralManager with Stablecoin address
  console.log('\n🔗 Updating CollateralManager with Stablecoin address...');
  await collateralManager.updateStablecoin(stablecoin.address);
  console.log('CollateralManager updated');

  // Deploy GovernanceToken
  console.log('\n🗳️ Deploying GovernanceToken...');
  const governanceToken = await GovernanceToken.deploy(
    'Stablecoin Governance Token',
    'SGT',
    deployer.address
  );
  await governanceToken.deployed();
  console.log('GovernanceToken deployed to:', governanceToken.address);

  // Deploy SecurityManager
  console.log('\n🛡️ Deploying SecurityManager...');
  const securityManager = await SecurityManager.deploy();
  await securityManager.deployed();
  console.log('SecurityManager deployed to:', securityManager.address);

  // Add some initial collateral tokens
  console.log('\n🔧 Setting up initial collateral tokens...');
  
  // Add ETH as collateral (using WETH address for mainnet)
  const WETH_ADDRESS = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
  await collateralManager.addCollateralToken(
    WETH_ADDRESS,
    8000, // 80% collateral factor
    8500, // 85% liquidation threshold
    800   // 8% liquidation penalty
  );
  console.log('Added ETH as collateral token');

  // Add WBTC as collateral
  const WBTC_ADDRESS = '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599';
  await collateralManager.addCollateralToken(
    WBTC_ADDRESS,
    7500, // 75% collateral factor
    8000, // 80% liquidation threshold
    1000  // 10% liquidation penalty
  );
  console.log('Added WBTC as collateral token');

  // Add USDC as collateral
  const USDC_ADDRESS = '0xA0b86a33E6441b8c4C8C0d4B0cF62Fd74DD9f56D';
  await collateralManager.addCollateralToken(
    USDC_ADDRESS,
    9000, // 90% collateral factor
    9500, // 95% liquidation threshold
    500   // 5% liquidation penalty
  );
  console.log('Added USDC as collateral token');

  // Set up price feeds (using mock addresses for now)
  console.log('\n📈 Setting up price feeds...');
  
  // ETH/USD price feed
  const ETH_PRICE_FEED = '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419'; // Chainlink ETH/USD
  await priceOracle.addToken(WETH_ADDRESS, ETH_PRICE_FEED, 3600); // 1 hour staleness
  console.log('Added ETH price feed');

  // WBTC/USD price feed
  const WBTC_PRICE_FEED = '0xF4030086522a5bEEa4988F8c5EeB7F7D1b0F4D4'; // Chainlink WBTC/USD
  await priceOracle.addToken(WBTC_ADDRESS, WBTC_PRICE_FEED, 3600);
  console.log('Added WBTC price feed');

  // USDC/USD price feed (usually 1:1)
  await priceOracle.addToken(USDC_ADDRESS, ethers.utils.parseEther('1'), 3600);
  console.log('Added USDC price feed');

  // Grant admin access to deployer
  console.log('\n👤 Setting up admin access...');
  await securityManager.grantAdminAccess(deployer.address);
  await securityManager.grantOperatorAccess(deployer.address);
  await securityManager.grantEmergencyResponderAccess(deployer.address);
  console.log('Admin access granted');

  // Display deployment summary
  console.log('\n✅ Deployment completed successfully!');
  console.log('\n📋 Contract Addresses:');
  console.log('====================');
  console.log('Stablecoin:', stablecoin.address);
  console.log('CollateralManager:', collateralManager.address);
  console.log('PriceOracle:', priceOracle.address);
  console.log('GovernanceToken:', governanceToken.address);
  console.log('SecurityManager:', securityManager.address);
  
  console.log('\n🔧 Next Steps:');
  console.log('1. Verify contracts on Etherscan');
  console.log('2. Update frontend configuration with contract addresses');
  console.log('3. Set up monitoring and alerting');
  console.log('4. Conduct security audit');
  console.log('5. Deploy to testnet for community testing');

  // Save deployment info to file
  const deploymentInfo = {
    network: hre.network.name,
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      stablecoin: stablecoin.address,
      collateralManager: collateralManager.address,
      priceOracle: priceOracle.address,
      governanceToken: governanceToken.address,
      securityManager: securityManager.address
    },
    collateralTokens: {
      WETH: WETH_ADDRESS,
      WBTC: WBTC_ADDRESS,
      USDC: USDC_ADDRESS
    },
    priceFeeds: {
      ETH: ETH_PRICE_FEED,
      WBTC: WBTC_PRICE_FEED,
      USDC: '1:1 USD'
    }
  };

  const fs = require('fs');
  fs.writeFileSync(
    `deployments/${hre.network.name}-${Date.now()}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );
  
  console.log(`\n💾 Deployment info saved to deployments/${hre.network.name}-${Date.now()}.json`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });

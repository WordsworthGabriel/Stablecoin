const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('Starting production deployment...');

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);
  console.log('Account balance:', (await deployer.getBalance()).toString());

  // Deploy contracts in order
  const contracts = {};

  try {
    // 1. Deploy PriceOracle
    console.log('\n1. Deploying PriceOracle...');
    const PriceOracle = await ethers.getContractFactory('PriceOracle');
    contracts.priceOracle = await PriceOracle.deploy();
    await contracts.priceOracle.deployed();
    console.log('PriceOracle deployed to:', contracts.priceOracle.address);

    // 2. Deploy CollateralManager
    console.log('\n2. Deploying CollateralManager...');
    const CollateralManager = await ethers.getContractFactory('CollateralManager');
    contracts.collateralManager = await CollateralManager.deploy(
      ethers.constants.AddressZero, // Will be updated after Stablecoin deployment
      contracts.priceOracle.address
    );
    await contracts.collateralManager.deployed();
    console.log('CollateralManager deployed to:', contracts.collateralManager.address);

    // 3. Deploy Stablecoin
    console.log('\n3. Deploying Stablecoin...');
    const Stablecoin = await ethers.getContractFactory('Stablecoin');
    contracts.stablecoin = await Stablecoin.deploy(
      'Stablecoin USD',
      'USD',
      contracts.collateralManager.address,
      contracts.priceOracle.address,
      deployer.address
    );
    await contracts.stablecoin.deployed();
    console.log('Stablecoin deployed to:', contracts.stablecoin.address);

    // 4. Update CollateralManager with Stablecoin address
    console.log('\n4. Updating CollateralManager...');
    await contracts.collateralManager.updateStablecoin(contracts.stablecoin.address);
    console.log('CollateralManager updated with Stablecoin address');

    // 5. Deploy GovernanceToken
    console.log('\n5. Deploying GovernanceToken...');
    const GovernanceToken = await ethers.getContractFactory('GovernanceToken');
    contracts.governanceToken = await GovernanceToken.deploy(
      'Stablecoin Governance Token',
      'SGT',
      deployer.address
    );
    await contracts.governanceToken.deployed();
    console.log('GovernanceToken deployed to:', contracts.governanceToken.address);

    // 6. Deploy Governance
    console.log('\n6. Deploying Governance...');
    const Governance = await ethers.getContractFactory('Governance');
    contracts.governance = await Governance.deploy(
      contracts.governanceToken.address,
      1, // Voting delay
      1, // Voting period
      1, // Proposal threshold
      5000 // Quorum (50%)
    );
    await contracts.governance.deployed();
    console.log('Governance deployed to:', contracts.governance.address);

    // 7. Deploy SecurityManager
    console.log('\n7. Deploying SecurityManager...');
    const SecurityManager = await ethers.getContractFactory('SecurityManager');
    contracts.securityManager = await SecurityManager.deploy();
    await contracts.securityManager.deployed();
    console.log('SecurityManager deployed to:', contracts.securityManager.address);

    // 8. Deploy MetricsCollector
    console.log('\n8. Deploying MetricsCollector...');
    const MetricsCollector = await ethers.getContractFactory('MetricsCollector');
    contracts.metricsCollector = await MetricsCollector.deploy();
    await contracts.metricsCollector.deployed();
    console.log('MetricsCollector deployed to:', contracts.metricsCollector.address);

    // 9. Deploy ProtocolMonitor
    console.log('\n9. Deploying ProtocolMonitor...');
    const ProtocolMonitor = await ethers.getContractFactory('ProtocolMonitor');
    contracts.protocolMonitor = await ProtocolMonitor.deploy();
    await contracts.protocolMonitor.deployed();
    console.log('ProtocolMonitor deployed to:', contracts.protocolMonitor.address);

    // 10. Configure MetricsCollector
    console.log('\n10. Configuring MetricsCollector...');
    await contracts.metricsCollector.setProtocolAddresses(
      contracts.stablecoin.address,
      contracts.collateralManager.address,
      contracts.priceOracle.address
    );
    console.log('MetricsCollector configured');

    // 11. Configure ProtocolMonitor
    console.log('\n11. Configuring ProtocolMonitor...');
    await contracts.protocolMonitor.setProtocolAddresses(
      contracts.stablecoin.address,
      contracts.collateralManager.address,
      contracts.priceOracle.address,
      contracts.securityManager.address
    );
    console.log('ProtocolMonitor configured');

    // 12. Add initial collateral tokens
    console.log('\n12. Adding initial collateral tokens...');
    
    // Add USDC as collateral
    const USDC_ADDRESS = '0xA0b86a33E6441b8C4C8C0C4C8C0C4C8C0C4C8C0C4'; // Replace with actual USDC address
    await contracts.collateralManager.addCollateralToken(
      USDC_ADDRESS,
      8500, // 85% collateral factor
      9000, // 90% liquidation threshold
      500   // 5% liquidation penalty
    );
    console.log('USDC added as collateral token');

    // Add WETH as collateral
    const WETH_ADDRESS = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'; // Replace with actual WETH address
    await contracts.collateralManager.addCollateralToken(
      WETH_ADDRESS,
      8000, // 80% collateral factor
      8500, // 85% liquidation threshold
      800   // 8% liquidation penalty
    );
    console.log('WETH added as collateral token');

    // 13. Set up price feeds
    console.log('\n13. Setting up price feeds...');
    
    // USDC price feed (should be $1)
    await contracts.priceOracle.addToken(USDC_ADDRESS, ethers.utils.parseEther('1'));
    console.log('USDC price feed set');

    // WETH price feed (example: $2000)
    await contracts.priceOracle.addToken(WETH_ADDRESS, ethers.utils.parseEther('2000'));
    console.log('WETH price feed set');

    // 14. Configure security parameters
    console.log('\n14. Configuring security parameters...');
    
    // Set volume limits
    await contracts.securityManager.updateVolumeLimits(
      ethers.utils.parseEther('1000000'), // Max daily volume: $1M
      ethers.utils.parseEther('100000')   // Max single transaction: $100K
    );
    console.log('Volume limits set');

    // Set fee parameters
    await contracts.stablecoin.updateFeeParameters(
      50,  // 0.5% minting fee
      30,  // 0.3% burning fee
      deployer.address // Fee recipient
    );
    console.log('Fee parameters set');

    // 15. Transfer ownership to governance
    console.log('\n15. Transferring ownership to governance...');
    
    await contracts.stablecoin.transferOwnership(contracts.governance.address);
    await contracts.collateralManager.transferOwnership(contracts.governance.address);
    await contracts.priceOracle.transferOwnership(contracts.governance.address);
    await contracts.securityManager.transferOwnership(contracts.governance.address);
    await contracts.metricsCollector.transferOwnership(contracts.governance.address);
    await contracts.protocolMonitor.transferOwnership(contracts.governance.address);
    console.log('Ownership transferred to governance');

    // 16. Save deployment information
    console.log('\n16. Saving deployment information...');
    
    const deploymentInfo = {
      network: 'mainnet',
      timestamp: new Date().toISOString(),
      deployer: deployer.address,
      contracts: {
        priceOracle: contracts.priceOracle.address,
        collateralManager: contracts.collateralManager.address,
        stablecoin: contracts.stablecoin.address,
        governanceToken: contracts.governanceToken.address,
        governance: contracts.governance.address,
        securityManager: contracts.securityManager.address,
        metricsCollector: contracts.metricsCollector.address,
        protocolMonitor: contracts.protocolMonitor.address
      },
      collateralTokens: {
        USDC: USDC_ADDRESS,
        WETH: WETH_ADDRESS
      },
      parameters: {
        usdcCollateralFactor: 8500,
        usdcLiquidationThreshold: 9000,
        usdcLiquidationPenalty: 500,
        wethCollateralFactor: 8000,
        wethLiquidationThreshold: 8500,
        wethLiquidationPenalty: 800,
        maxDailyVolume: ethers.utils.parseEther('1000000').toString(),
        maxSingleTransaction: ethers.utils.parseEther('100000').toString(),
        mintingFee: 50,
        burningFee: 30
      }
    };

    const deploymentPath = path.join(__dirname, '..', 'deployments', 'production.json');
    fs.mkdirSync(path.dirname(deploymentPath), { recursive: true });
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log('Deployment information saved to:', deploymentPath);

    // 17. Verify contracts (if on mainnet)
    if (process.env.NETWORK === 'mainnet') {
      console.log('\n17. Verifying contracts...');
      
      try {
        await hre.run('verify:verify', {
          address: contracts.priceOracle.address,
          constructorArguments: []
        });
        console.log('PriceOracle verified');
      } catch (error) {
        console.log('PriceOracle verification failed:', error.message);
      }

      try {
        await hre.run('verify:verify', {
          address: contracts.collateralManager.address,
          constructorArguments: [
            ethers.constants.AddressZero,
            contracts.priceOracle.address
          ]
        });
        console.log('CollateralManager verified');
      } catch (error) {
        console.log('CollateralManager verification failed:', error.message);
      }

      try {
        await hre.run('verify:verify', {
          address: contracts.stablecoin.address,
          constructorArguments: [
            'Stablecoin USD',
            'USD',
            contracts.collateralManager.address,
            contracts.priceOracle.address,
            deployer.address
          ]
        });
        console.log('Stablecoin verified');
      } catch (error) {
        console.log('Stablecoin verification failed:', error.message);
      }
    }

    console.log('\n✅ Production deployment completed successfully!');
    console.log('\nContract addresses:');
    console.log('PriceOracle:', contracts.priceOracle.address);
    console.log('CollateralManager:', contracts.collateralManager.address);
    console.log('Stablecoin:', contracts.stablecoin.address);
    console.log('GovernanceToken:', contracts.governanceToken.address);
    console.log('Governance:', contracts.governance.address);
    console.log('SecurityManager:', contracts.securityManager.address);
    console.log('MetricsCollector:', contracts.metricsCollector.address);
    console.log('ProtocolMonitor:', contracts.protocolMonitor.address);

  } catch (error) {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
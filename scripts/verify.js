const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('Starting contract verification...');

  // Load deployment information
  const deploymentPath = path.join(__dirname, '..', 'deployments', 'production.json');
  
  if (!fs.existsSync(deploymentPath)) {
    console.error('❌ Deployment file not found. Please run deployment first.');
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
  const contracts = deploymentInfo.contracts;

  console.log('Verifying contracts on network:', deploymentInfo.network);
  console.log('Deployment timestamp:', deploymentInfo.timestamp);

  const verificationResults = {};

  try {
    // Verify PriceOracle
    console.log('\n1. Verifying PriceOracle...');
    try {
      await hre.run('verify:verify', {
        address: contracts.priceOracle,
        constructorArguments: []
      });
      verificationResults.priceOracle = 'success';
      console.log('✅ PriceOracle verified successfully');
    } catch (error) {
      verificationResults.priceOracle = 'failed';
      console.log('❌ PriceOracle verification failed:', error.message);
    }

    // Verify CollateralManager
    console.log('\n2. Verifying CollateralManager...');
    try {
      await hre.run('verify:verify', {
        address: contracts.collateralManager,
        constructorArguments: [
          ethers.constants.AddressZero,
          contracts.priceOracle
        ]
      });
      verificationResults.collateralManager = 'success';
      console.log('✅ CollateralManager verified successfully');
    } catch (error) {
      verificationResults.collateralManager = 'failed';
      console.log('❌ CollateralManager verification failed:', error.message);
    }

    // Verify Stablecoin
    console.log('\n3. Verifying Stablecoin...');
    try {
      await hre.run('verify:verify', {
        address: contracts.stablecoin,
        constructorArguments: [
          'Stablecoin USD',
          'USD',
          contracts.collateralManager,
          contracts.priceOracle,
          deploymentInfo.deployer
        ]
      });
      verificationResults.stablecoin = 'success';
      console.log('✅ Stablecoin verified successfully');
    } catch (error) {
      verificationResults.stablecoin = 'failed';
      console.log('❌ Stablecoin verification failed:', error.message);
    }

    // Verify GovernanceToken
    console.log('\n4. Verifying GovernanceToken...');
    try {
      await hre.run('verify:verify', {
        address: contracts.governanceToken,
        constructorArguments: [
          'Stablecoin Governance Token',
          'SGT',
          deploymentInfo.deployer
        ]
      });
      verificationResults.governanceToken = 'success';
      console.log('✅ GovernanceToken verified successfully');
    } catch (error) {
      verificationResults.governanceToken = 'failed';
      console.log('❌ GovernanceToken verification failed:', error.message);
    }

    // Verify Governance
    console.log('\n5. Verifying Governance...');
    try {
      await hre.run('verify:verify', {
        address: contracts.governance,
        constructorArguments: [
          contracts.governanceToken,
          1, // Voting delay
          1, // Voting period
          1, // Proposal threshold
          5000 // Quorum (50%)
        ]
      });
      verificationResults.governance = 'success';
      console.log('✅ Governance verified successfully');
    } catch (error) {
      verificationResults.governance = 'failed';
      console.log('❌ Governance verification failed:', error.message);
    }

    // Verify SecurityManager
    console.log('\n6. Verifying SecurityManager...');
    try {
      await hre.run('verify:verify', {
        address: contracts.securityManager,
        constructorArguments: []
      });
      verificationResults.securityManager = 'success';
      console.log('✅ SecurityManager verified successfully');
    } catch (error) {
      verificationResults.securityManager = 'failed';
      console.log('❌ SecurityManager verification failed:', error.message);
    }

    // Verify MetricsCollector
    console.log('\n7. Verifying MetricsCollector...');
    try {
      await hre.run('verify:verify', {
        address: contracts.metricsCollector,
        constructorArguments: []
      });
      verificationResults.metricsCollector = 'success';
      console.log('✅ MetricsCollector verified successfully');
    } catch (error) {
      verificationResults.metricsCollector = 'failed';
      console.log('❌ MetricsCollector verification failed:', error.message);
    }

    // Verify ProtocolMonitor
    console.log('\n8. Verifying ProtocolMonitor...');
    try {
      await hre.run('verify:verify', {
        address: contracts.protocolMonitor,
        constructorArguments: []
      });
      verificationResults.protocolMonitor = 'success';
      console.log('✅ ProtocolMonitor verified successfully');
    } catch (error) {
      verificationResults.protocolMonitor = 'failed';
      console.log('❌ ProtocolMonitor verification failed:', error.message);
    }

    // Save verification results
    const verificationPath = path.join(__dirname, '..', 'deployments', 'verification.json');
    const verificationData = {
      network: deploymentInfo.network,
      timestamp: new Date().toISOString(),
      results: verificationResults,
      contracts: contracts
    };

    fs.writeFileSync(verificationPath, JSON.stringify(verificationData, null, 2));
    console.log('\nVerification results saved to:', verificationPath);

    // Summary
    console.log('\n📊 Verification Summary:');
    const successCount = Object.values(verificationResults).filter(result => result === 'success').length;
    const totalCount = Object.keys(verificationResults).length;
    
    console.log(`Successfully verified: ${successCount}/${totalCount} contracts`);
    
    if (successCount === totalCount) {
      console.log('🎉 All contracts verified successfully!');
    } else {
      console.log('⚠️  Some contracts failed verification. Check the logs above for details.');
    }

  } catch (error) {
    console.error('❌ Verification process failed:', error);
    process.exit(1);
  }
}

// Helper function to verify individual contract
async function verifyContract(contractName, address, constructorArguments) {
  try {
    await hre.run('verify:verify', {
      address: address,
      constructorArguments: constructorArguments
    });
    console.log(`✅ ${contractName} verified successfully`);
    return true;
  } catch (error) {
    console.log(`❌ ${contractName} verification failed:`, error.message);
    return false;
  }
}

// Helper function to check if contract is already verified
async function isContractVerified(address) {
  try {
    const code = await ethers.provider.getCode(address);
    return code !== '0x';
  } catch (error) {
    return false;
  }
}

// Helper function to get contract source code
async function getContractSourceCode(address) {
  try {
    const response = await fetch(`https://api.etherscan.io/api?module=contract&action=getsourcecode&address=${address}&apikey=${process.env.ETHERSCAN_API_KEY}`);
    const data = await response.json();
    return data.result[0].SourceCode;
  } catch (error) {
    console.log('Error fetching source code:', error.message);
    return null;
  }
}

// Helper function to validate contract configuration
async function validateContractConfiguration(contracts) {
  console.log('\n🔍 Validating contract configuration...');
  
  const validationResults = {};

  try {
    // Validate PriceOracle
    const priceOracle = await ethers.getContractAt('PriceOracle', contracts.priceOracle);
    const owner = await priceOracle.owner();
    validationResults.priceOracle = {
      owner: owner,
      isValid: owner !== ethers.constants.AddressZero
    };

    // Validate CollateralManager
    const collateralManager = await ethers.getContractAt('CollateralManager', contracts.collateralManager);
    const stablecoinAddress = await collateralManager.stablecoin();
    const priceOracleAddress = await collateralManager.priceOracle();
    validationResults.collateralManager = {
      stablecoin: stablecoinAddress,
      priceOracle: priceOracleAddress,
      isValid: stablecoinAddress === contracts.stablecoin && priceOracleAddress === contracts.priceOracle
    };

    // Validate Stablecoin
    const stablecoin = await ethers.getContractAt('Stablecoin', contracts.stablecoin);
    const name = await stablecoin.name();
    const symbol = await stablecoin.symbol();
    const collateralManagerAddress = await stablecoin.collateralManager();
    validationResults.stablecoin = {
      name: name,
      symbol: symbol,
      collateralManager: collateralManagerAddress,
      isValid: name === 'Stablecoin USD' && symbol === 'USD' && collateralManagerAddress === contracts.collateralManager
    };

    // Validate GovernanceToken
    const governanceToken = await ethers.getContractAt('GovernanceToken', contracts.governanceToken);
    const tokenName = await governanceToken.name();
    const tokenSymbol = await governanceToken.symbol();
    validationResults.governanceToken = {
      name: tokenName,
      symbol: tokenSymbol,
      isValid: tokenName === 'Stablecoin Governance Token' && tokenSymbol === 'SGT'
    };

    // Validate Governance
    const governance = await ethers.getContractAt('Governance', contracts.governance);
    const governanceTokenAddress = await governance.token();
    const votingDelay = await governance.votingDelay();
    const votingPeriod = await governance.votingPeriod();
    validationResults.governance = {
      token: governanceTokenAddress,
      votingDelay: votingDelay.toString(),
      votingPeriod: votingPeriod.toString(),
      isValid: governanceTokenAddress === contracts.governanceToken
    };

    // Validate SecurityManager
    const securityManager = await ethers.getContractAt('SecurityManager', contracts.securityManager);
    const emergencyMode = await securityManager.emergencyMode();
    validationResults.securityManager = {
      emergencyMode: emergencyMode,
      isValid: !emergencyMode
    };

    // Validate MetricsCollector
    const metricsCollector = await ethers.getContractAt('MetricsCollector', contracts.metricsCollector);
    const protocolStablecoin = await metricsCollector.stablecoin();
    const protocolCollateralManager = await metricsCollector.collateralManager();
    validationResults.metricsCollector = {
      stablecoin: protocolStablecoin,
      collateralManager: protocolCollateralManager,
      isValid: protocolStablecoin === contracts.stablecoin && protocolCollateralManager === contracts.collateralManager
    };

    // Validate ProtocolMonitor
    const protocolMonitor = await ethers.getContractAt('ProtocolMonitor', contracts.protocolMonitor);
    const monitorStablecoin = await protocolMonitor.stablecoin();
    const monitorCollateralManager = await protocolMonitor.collateralManager();
    validationResults.protocolMonitor = {
      stablecoin: monitorStablecoin,
      collateralManager: monitorCollateralManager,
      isValid: monitorStablecoin === contracts.stablecoin && monitorCollateralManager === contracts.collateralManager
    };

    console.log('✅ Contract configuration validation completed');
    return validationResults;

  } catch (error) {
    console.error('❌ Contract configuration validation failed:', error);
    return null;
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
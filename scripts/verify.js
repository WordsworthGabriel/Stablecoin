const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

/**
 * Contract Verification Script
 * Verifies deployed contracts on Etherscan
 */

async function main() {
  console.log('🔍 Starting contract verification...\n');

  // Get network info
  const network = await ethers.provider.getNetwork();
  const networkName = network.name;
  const chainId = network.chainId;

  console.log(`Verifying contracts on ${networkName} (Chain ID: ${chainId})`);

  // Load deployment info
  const deploymentsDir = path.join(__dirname, '..', 'deployments');
  const deploymentFiles = fs.readdirSync(deploymentsDir)
    .filter(file => file.endsWith('.json'))
    .sort()
    .reverse(); // Get most recent deployment

  if (deploymentFiles.length === 0) {
    throw new Error('No deployment files found');
  }

  const latestDeployment = deploymentFiles[0];
  const deploymentPath = path.join(deploymentsDir, latestDeployment);
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));

  console.log(`Using deployment info from: ${latestDeployment}`);

  // Verify contracts
  const contracts = [
    {
      name: 'Stablecoin',
      address: deploymentInfo.contracts.stablecoin,
      constructorArgs: [
        deploymentInfo.configuration.stablecoin.name,
        deploymentInfo.configuration.stablecoin.symbol,
        deploymentInfo.contracts.collateralManager,
        deploymentInfo.contracts.priceOracle,
        deploymentInfo.deployer
      ]
    },
    {
      name: 'CollateralManager',
      address: deploymentInfo.contracts.collateralManager,
      constructorArgs: [
        deploymentInfo.contracts.stablecoin,
        deploymentInfo.contracts.priceOracle
      ]
    },
    {
      name: 'PriceOracle',
      address: deploymentInfo.contracts.priceOracle,
      constructorArgs: []
    },
    {
      name: 'GovernanceToken',
      address: deploymentInfo.contracts.governanceToken,
      constructorArgs: [
        'Stablecoin Governance Token',
        'SGT',
        deploymentInfo.deployer
      ]
    },
    {
      name: 'TimelockController',
      address: deploymentInfo.contracts.timelock,
      constructorArgs: [
        17280, // 3 days delay
        [deploymentInfo.deployer], // proposers
        [deploymentInfo.deployer], // executors
        deploymentInfo.deployer // admin
      ]
    },
    {
      name: 'Governance',
      address: deploymentInfo.contracts.governance,
      constructorArgs: [
        deploymentInfo.contracts.governanceToken,
        deploymentInfo.contracts.timelock,
        deploymentInfo.contracts.stablecoin,
        deploymentInfo.contracts.collateralManager,
        deploymentInfo.contracts.priceOracle,
        deploymentInfo.configuration.governance.votingDelay,
        deploymentInfo.configuration.governance.votingPeriod,
        deploymentInfo.configuration.governance.proposalThreshold,
        deploymentInfo.configuration.governance.quorumNumerator
      ]
    },
    {
      name: 'SecurityManager',
      address: deploymentInfo.contracts.securityManager,
      constructorArgs: []
    },
    {
      name: 'MetricsCollector',
      address: deploymentInfo.contracts.metricsCollector,
      constructorArgs: []
    }
  ];

  const verificationResults = [];

  for (const contract of contracts) {
    try {
      console.log(`\nVerifying ${contract.name}...`);
      
      // Run verification
      await hre.run('verify:verify', {
        address: contract.address,
        constructorArguments: contract.constructorArgs,
      });

      console.log(`✅ ${contract.name} verified successfully`);
      verificationResults.push({
        name: contract.name,
        address: contract.address,
        status: 'verified',
        etherscanUrl: `https://etherscan.io/address/${contract.address}`
      });

    } catch (error) {
      console.log(`❌ ${contract.name} verification failed:`, error.message);
      verificationResults.push({
        name: contract.name,
        address: contract.address,
        status: 'failed',
        error: error.message
      });
    }
  }

  // Save verification results
  const resultsPath = path.join(deploymentsDir, `verification-${Date.now()}.json`);
  fs.writeFileSync(resultsPath, JSON.stringify(verificationResults, null, 2));

  // Display summary
  console.log('\n📊 Verification Summary:');
  console.log('========================');
  
  const verified = verificationResults.filter(r => r.status === 'verified');
  const failed = verificationResults.filter(r => r.status === 'failed');
  
  console.log(`✅ Verified: ${verified.length}`);
  console.log(`❌ Failed: ${failed.length}`);
  
  if (verified.length > 0) {
    console.log('\n✅ Successfully Verified Contracts:');
    verified.forEach(contract => {
      console.log(`  ${contract.name}: ${contract.etherscanUrl}`);
    });
  }
  
  if (failed.length > 0) {
    console.log('\n❌ Failed Verifications:');
    failed.forEach(contract => {
      console.log(`  ${contract.name}: ${contract.error}`);
    });
  }

  console.log(`\n💾 Verification results saved to: ${resultsPath}`);
  
  if (failed.length > 0) {
    console.log('\n⚠️ Some contracts failed verification. Please check the errors above.');
    process.exit(1);
  } else {
    console.log('\n🎉 All contracts verified successfully!');
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  });

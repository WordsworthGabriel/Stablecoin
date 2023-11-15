const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

class HealthChecker {
  constructor() {
    this.contracts = {};
    this.healthStatus = {};
  }

  async initialize() {
    console.log('🏥 Initializing Health Checker...');

    // Load deployment information
    const deploymentPath = path.join(__dirname, '..', 'deployments', 'production.json');
    
    if (!fs.existsSync(deploymentPath)) {
      throw new Error('Deployment file not found. Please run deployment first.');
    }

    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    const contractAddresses = deploymentInfo.contracts;

    // Initialize contract instances
    this.contracts.stablecoin = await ethers.getContractAt('Stablecoin', contractAddresses.stablecoin);
    this.contracts.collateralManager = await ethers.getContractAt('CollateralManager', contractAddresses.collateralManager);
    this.contracts.priceOracle = await ethers.getContractAt('PriceOracle', contractAddresses.priceOracle);
    this.contracts.governanceToken = await ethers.getContractAt('GovernanceToken', contractAddresses.governanceToken);
    this.contracts.governance = await ethers.getContractAt('Governance', contractAddresses.governance);
    this.contracts.securityManager = await ethers.getContractAt('SecurityManager', contractAddresses.securityManager);
    this.contracts.metricsCollector = await ethers.getContractAt('MetricsCollector', contractAddresses.metricsCollector);
    this.contracts.protocolMonitor = await ethers.getContractAt('ProtocolMonitor', contractAddresses.protocolMonitor);

    console.log('✅ Health Checker initialized successfully');
  }

  async performHealthCheck() {
    console.log('🔍 Performing health check...');

    const healthStatus = {
      timestamp: new Date().toISOString(),
      overall: 'healthy',
      contracts: {},
      issues: []
    };

    try {
      // Check each contract
      await this.checkContract('Stablecoin', this.contracts.stablecoin, healthStatus);
      await this.checkContract('CollateralManager', this.contracts.collateralManager, healthStatus);
      await this.checkContract('PriceOracle', this.contracts.priceOracle, healthStatus);
      await this.checkContract('GovernanceToken', this.contracts.governanceToken, healthStatus);
      await this.checkContract('Governance', this.contracts.governance, healthStatus);
      await this.checkContract('SecurityManager', this.contracts.securityManager, healthStatus);
      await this.checkContract('MetricsCollector', this.contracts.metricsCollector, healthStatus);
      await this.checkContract('ProtocolMonitor', this.contracts.protocolMonitor, healthStatus);

      // Determine overall health
      this.determineOverallHealth(healthStatus);

      this.healthStatus = healthStatus;
      console.log('✅ Health check completed');

    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      throw error;
    }
  }

  async checkContract(contractName, contract, healthStatus) {
    console.log(`🔍 Checking ${contractName}...`);

    const contractHealth = {
      name: contractName,
      address: contract.address,
      status: 'healthy',
      issues: []
    };

    try {
      // Check if contract is paused
      const isPaused = await contract.paused();
      if (isPaused) {
        contractHealth.status = 'paused';
        contractHealth.issues.push('Contract is paused');
      }

      // Check if contract has owner
      try {
        const owner = await contract.owner();
        if (owner === ethers.constants.AddressZero) {
          contractHealth.status = 'unhealthy';
          contractHealth.issues.push('No owner set');
        }
      } catch (error) {
        // Contract might not have owner function
      }

      // Check if contract is in emergency mode
      try {
        const emergencyMode = await contract.emergencyMode();
        if (emergencyMode) {
          contractHealth.status = 'emergency';
          contractHealth.issues.push('Emergency mode active');
        }
      } catch (error) {
        // Contract might not have emergency mode function
      }

      // Check contract balance
      try {
        const balance = await ethers.provider.getBalance(contract.address);
        if (balance.eq(0)) {
          contractHealth.issues.push('Contract has no ETH balance');
        }
      } catch (error) {
        // Contract might not need ETH balance
      }

      // Check contract code
      try {
        const code = await ethers.provider.getCode(contract.address);
        if (code === '0x') {
          contractHealth.status = 'error';
          contractHealth.issues.push('Contract code not found');
        }
      } catch (error) {
        contractHealth.status = 'error';
        contractHealth.issues.push('Failed to check contract code');
      }

      healthStatus.contracts[contractName] = contractHealth;
      console.log(`✅ ${contractName} health check completed`);

    } catch (error) {
      console.error(`❌ ${contractName} health check failed:`, error.message);
      contractHealth.status = 'error';
      contractHealth.issues.push(`Health check failed: ${error.message}`);
      healthStatus.contracts[contractName] = contractHealth;
    }
  }

  determineOverallHealth(healthStatus) {
    const contractStatuses = Object.values(healthStatus.contracts).map(c => c.status);
    
    if (contractStatuses.includes('emergency')) {
      healthStatus.overall = 'emergency';
    } else if (contractStatuses.includes('unhealthy')) {
      healthStatus.overall = 'unhealthy';
    } else if (contractStatuses.includes('paused')) {
      healthStatus.overall = 'degraded';
    } else if (contractStatuses.includes('error')) {
      healthStatus.overall = 'error';
    } else {
      healthStatus.overall = 'healthy';
    }
  }

  async generateHealthReport() {
    console.log('📊 Generating health report...');

    const report = {
      timestamp: new Date().toISOString(),
      healthStatus: this.healthStatus,
      summary: this.generateHealthSummary()
    };

    // Save report to file
    const reportPath = path.join(__dirname, '..', 'health', 'health_report.json');
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log('✅ Health report generated:', reportPath);
    return report;
  }

  generateHealthSummary() {
    const summary = {
      overallStatus: this.healthStatus.overall || 'unknown',
      totalContracts: Object.keys(this.healthStatus.contracts || {}).length,
      healthyContracts: 0,
      unhealthyContracts: 0,
      pausedContracts: 0,
      emergencyContracts: 0,
      errorContracts: 0,
      totalIssues: 0
    };

    // Count contracts by status
    Object.values(this.healthStatus.contracts || {}).forEach(contract => {
      switch (contract.status) {
        case 'healthy':
          summary.healthyContracts++;
          break;
        case 'unhealthy':
          summary.unhealthyContracts++;
          break;
        case 'paused':
          summary.pausedContracts++;
          break;
        case 'emergency':
          summary.emergencyContracts++;
          break;
        case 'error':
          summary.errorContracts++;
          break;
      }
      
      summary.totalIssues += contract.issues?.length || 0;
    });

    return summary;
  }

  async runHealthCheck() {
    console.log('🚀 Running health check...');

    try {
      await this.performHealthCheck();
      
      const report = await this.generateHealthReport();
      
      console.log('✅ Health check completed successfully');
      return report;

    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      throw error;
    }
  }
}

// CLI interface
async function main() {
  const checker = new HealthChecker();

  try {
    await checker.initialize();

    const command = process.argv[2];

    switch (command) {
      case 'check':
        await checker.runHealthCheck();
        break;
      case 'report':
        const report = await checker.generateHealthReport();
        console.log('📊 Health Report:', JSON.stringify(report.summary, null, 2));
        break;
      default:
        console.log('Usage: node health-check.js [check|report]');
        break;
    }

  } catch (error) {
    console.error('❌ Health check error:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = HealthChecker;
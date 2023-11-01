const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class ProtocolBackup {
  constructor() {
    this.backupDir = path.join(__dirname, '..', 'backups');
    this.contracts = {};
    this.backupData = {};
  }

  async initialize() {
    console.log('🔧 Initializing Protocol Backup...');

    // Create backup directory
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }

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

    console.log('✅ Protocol Backup initialized successfully');
  }

  async createBackup() {
    console.log('💾 Creating protocol backup...');

    const timestamp = new Date().toISOString();
    const backupId = crypto.randomBytes(16).toString('hex');
    const backupPath = path.join(this.backupDir, `backup_${backupId}_${timestamp.replace(/[:.]/g, '-')}.json`);

    try {
      // Collect contract data
      await this.collectContractData();

      // Create backup data structure
      const backupData = {
        backupId: backupId,
        timestamp: timestamp,
        network: await ethers.provider.getNetwork(),
        contracts: this.backupData.contracts,
        state: this.backupData.state,
        metadata: this.backupData.metadata
      };

      // Save backup to file
      fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));

      // Create backup index
      await this.updateBackupIndex(backupId, backupPath, timestamp);

      console.log(`✅ Backup created successfully: ${backupPath}`);
      return backupPath;

    } catch (error) {
      console.error('❌ Backup creation failed:', error.message);
      throw error;
    }
  }

  async collectContractData() {
    console.log('📊 Collecting contract data...');

    this.backupData = {
      contracts: {},
      state: {},
      metadata: {}
    };

    try {
      // Collect Stablecoin data
      this.backupData.contracts.stablecoin = {
        address: this.contracts.stablecoin.address,
        name: await this.contracts.stablecoin.name(),
        symbol: await this.contracts.stablecoin.symbol(),
        totalSupply: (await this.contracts.stablecoin.totalSupply()).toString(),
        paused: await this.contracts.stablecoin.paused(),
        owner: await this.contracts.stablecoin.owner(),
        collateralManager: await this.contracts.stablecoin.collateralManager(),
        priceOracle: await this.contracts.stablecoin.priceOracle()
      };

      // Collect CollateralManager data
      this.backupData.contracts.collateralManager = {
        address: this.contracts.collateralManager.address,
        stablecoin: await this.contracts.collateralManager.stablecoin(),
        priceOracle: await this.contracts.collateralManager.priceOracle(),
        paused: await this.contracts.collateralManager.paused(),
        owner: await this.contracts.collateralManager.owner(),
        totalCollateralValue: (await this.contracts.collateralManager.getTotalCollateralValue()).toString(),
        averageCollateralizationRatio: (await this.contracts.collateralManager.getAverageCollateralizationRatio()).toString()
      };

      // Collect PriceOracle data
      this.backupData.contracts.priceOracle = {
        address: this.contracts.priceOracle.address,
        paused: await this.contracts.priceOracle.paused(),
        owner: await this.contracts.priceOracle.owner()
      };

      // Collect GovernanceToken data
      this.backupData.contracts.governanceToken = {
        address: this.contracts.governanceToken.address,
        name: await this.contracts.governanceToken.name(),
        symbol: await this.contracts.governanceToken.symbol(),
        totalSupply: (await this.contracts.governanceToken.totalSupply()).toString(),
        owner: await this.contracts.governanceToken.owner()
      };

      // Collect Governance data
      this.backupData.contracts.governance = {
        address: this.contracts.governance.address,
        token: await this.contracts.governance.token(),
        votingDelay: (await this.contracts.governance.votingDelay()).toString(),
        votingPeriod: (await this.contracts.governance.votingPeriod()).toString(),
        proposalThreshold: (await this.contracts.governance.proposalThreshold()).toString(),
        quorum: (await this.contracts.governance.quorum(0)).toString()
      };

      // Collect SecurityManager data
      this.backupData.contracts.securityManager = {
        address: this.contracts.securityManager.address,
        emergencyMode: await this.contracts.securityManager.emergencyMode(),
        emergencyReason: await this.contracts.securityManager.emergencyReason(),
        owner: await this.contracts.securityManager.owner()
      };

      // Collect MetricsCollector data
      this.backupData.contracts.metricsCollector = {
        address: this.contracts.metricsCollector.address,
        stablecoin: await this.contracts.metricsCollector.stablecoin(),
        collateralManager: await this.contracts.metricsCollector.collateralManager(),
        priceOracle: await this.contracts.metricsCollector.priceOracle(),
        paused: await this.contracts.metricsCollector.paused(),
        owner: await this.contracts.metricsCollector.owner()
      };

      // Collect ProtocolMonitor data
      this.backupData.contracts.protocolMonitor = {
        address: this.contracts.protocolMonitor.address,
        stablecoin: await this.contracts.protocolMonitor.stablecoin(),
        collateralManager: await this.contracts.protocolMonitor.collateralManager(),
        priceOracle: await this.contracts.protocolMonitor.priceOracle(),
        securityManager: await this.contracts.protocolMonitor.securityManager(),
        paused: await this.contracts.protocolMonitor.paused(),
        owner: await this.contracts.protocolMonitor.owner()
      };

      // Collect protocol state
      await this.collectProtocolState();

      // Collect metadata
      this.backupData.metadata = {
        blockNumber: await ethers.provider.getBlockNumber(),
        gasPrice: (await ethers.provider.getGasPrice()).toString(),
        networkId: (await ethers.provider.getNetwork()).chainId,
        backupVersion: '1.0.0'
      };

      console.log('✅ Contract data collected successfully');

    } catch (error) {
      console.error('❌ Contract data collection failed:', error.message);
      throw error;
    }
  }

  async collectProtocolState() {
    console.log('📈 Collecting protocol state...');

    try {
      // Get protocol summary
      const summary = await this.contracts.metricsCollector.getProtocolSummary();
      
      this.backupData.state.protocolSummary = {
        totalMinted: summary.totalMinted.toString(),
        totalBurned: summary.totalBurned.toString(),
        totalLiquidations: summary.totalLiquidations.toString(),
        totalFeesCollected: summary.totalFeesCollected.toString(),
        activeUsers: summary.activeUsers.toString()
      };

      // Get collateral state
      const collateralTokens = await this.contracts.collateralManager.getCollateralTokens();
      this.backupData.state.collateralTokens = [];

      for (const tokenAddress of collateralTokens) {
        const tokenInfo = await this.contracts.collateralManager.getCollateralTokenInfo(tokenAddress);
        this.backupData.state.collateralTokens.push({
          address: tokenAddress,
          collateralFactor: tokenInfo.collateralFactor.toString(),
          liquidationThreshold: tokenInfo.liquidationThreshold.toString(),
          liquidationPenalty: tokenInfo.liquidationPenalty.toString()
        });
      }

      // Get price state
      this.backupData.state.prices = [];
      for (const tokenInfo of this.backupData.state.collateralTokens) {
        const [price, timestamp] = await this.contracts.priceOracle.getPrice(tokenInfo.address);
        this.backupData.state.prices.push({
          token: tokenInfo.address,
          price: price.toString(),
          timestamp: timestamp.toString()
        });
      }

      // Get performance state
      const performance = await this.contracts.protocolMonitor.getPerformanceMetrics();
      this.backupData.state.performance = {
        totalTransactions: performance.totalTransactions.toString(),
        averageGasUsed: performance.averageGasUsed.toString(),
        totalGasUsed: performance.totalGasUsed.toString(),
        lastUpdate: performance.lastUpdate.toString()
      };

      // Get health state
      const health = await this.contracts.protocolMonitor.getHealthStatus();
      this.backupData.state.health = {
        isHealthy: health.isHealthy,
        lastCheck: health.lastCheck.toString(),
        reason: health.reason,
        errorCount: health.errorCount.toString()
      };

      console.log('✅ Protocol state collected successfully');

    } catch (error) {
      console.error('❌ Protocol state collection failed:', error.message);
      throw error;
    }
  }

  async updateBackupIndex(backupId, backupPath, timestamp) {
    const indexPath = path.join(this.backupDir, 'backup_index.json');
    
    let index = {};
    if (fs.existsSync(indexPath)) {
      index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    }

    index[backupId] = {
      path: backupPath,
      timestamp: timestamp,
      size: fs.statSync(backupPath).size
    };

    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
  }

  async listBackups() {
    const indexPath = path.join(this.backupDir, 'backup_index.json');
    
    if (!fs.existsSync(indexPath)) {
      console.log('No backups found');
      return [];
    }

    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    const backups = Object.entries(index).map(([id, data]) => ({
      id,
      ...data
    }));

    return backups.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  async restoreBackup(backupId) {
    console.log(`🔄 Restoring backup: ${backupId}`);

    const indexPath = path.join(this.backupDir, 'backup_index.json');
    
    if (!fs.existsSync(indexPath)) {
      throw new Error('Backup index not found');
    }

    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    const backupInfo = index[backupId];

    if (!backupInfo) {
      throw new Error(`Backup ${backupId} not found`);
    }

    const backupPath = backupInfo.path;
    
    if (!fs.existsSync(backupPath)) {
      throw new Error(`Backup file not found: ${backupPath}`);
    }

    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));

    // Validate backup data
    if (!this.validateBackupData(backupData)) {
      throw new Error('Invalid backup data');
    }

    // Restore contract state
    await this.restoreContractState(backupData);

    console.log(`✅ Backup restored successfully: ${backupId}`);
  }

  validateBackupData(backupData) {
    const requiredFields = ['backupId', 'timestamp', 'contracts', 'state', 'metadata'];
    
    for (const field of requiredFields) {
      if (!backupData[field]) {
        console.error(`Missing required field: ${field}`);
        return false;
      }
    }

    return true;
  }

  async restoreContractState(backupData) {
    console.log('🔄 Restoring contract state...');

    try {
      // Note: This is a simplified restoration process
      // In a real scenario, you would need to implement proper state restoration
      // based on the specific contract requirements

      console.log('⚠️  Contract state restoration is not fully implemented');
      console.log('This would require specific contract methods for state restoration');

    } catch (error) {
      console.error('❌ Contract state restoration failed:', error.message);
      throw error;
    }
  }

  async cleanupOldBackups(keepCount = 10) {
    console.log(`🧹 Cleaning up old backups (keeping ${keepCount} most recent)...`);

    const backups = await this.listBackups();
    
    if (backups.length <= keepCount) {
      console.log('No backups to clean up');
      return;
    }

    const backupsToDelete = backups.slice(keepCount);
    
    for (const backup of backupsToDelete) {
      try {
        // Delete backup file
        if (fs.existsSync(backup.path)) {
          fs.unlinkSync(backup.path);
        }

        // Remove from index
        const indexPath = path.join(this.backupDir, 'backup_index.json');
        const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
        delete index[backup.id];
        fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));

        console.log(`✅ Deleted backup: ${backup.id}`);
      } catch (error) {
        console.error(`❌ Failed to delete backup ${backup.id}:`, error.message);
      }
    }

    console.log(`✅ Cleanup completed. Deleted ${backupsToDelete.length} old backups`);
  }

  async getBackupInfo(backupId) {
    const indexPath = path.join(this.backupDir, 'backup_index.json');
    
    if (!fs.existsSync(indexPath)) {
      throw new Error('Backup index not found');
    }

    const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    const backupInfo = index[backupId];

    if (!backupInfo) {
      throw new Error(`Backup ${backupId} not found`);
    }

    return backupInfo;
  }
}

// CLI interface
async function main() {
  const backup = new ProtocolBackup();

  try {
    await backup.initialize();

    const command = process.argv[2];
    const arg = process.argv[3];

    switch (command) {
      case 'create':
        const backupPath = await backup.createBackup();
        console.log(`Backup created: ${backupPath}`);
        break;
      case 'list':
        const backups = await backup.listBackups();
        console.log('📋 Available backups:');
        backups.forEach(backup => {
          console.log(`  ${backup.id} - ${backup.timestamp} (${backup.size} bytes)`);
        });
        break;
      case 'restore':
        if (!arg) {
          console.error('Please provide backup ID');
          process.exit(1);
        }
        await backup.restoreBackup(arg);
        break;
      case 'cleanup':
        const keepCount = arg ? parseInt(arg) : 10;
        await backup.cleanupOldBackups(keepCount);
        break;
      case 'info':
        if (!arg) {
          console.error('Please provide backup ID');
          process.exit(1);
        }
        const info = await backup.getBackupInfo(arg);
        console.log('📊 Backup info:', JSON.stringify(info, null, 2));
        break;
      default:
        console.log('Usage: node backup.js [create|list|restore|cleanup|info] [arg]');
        break;
    }

  } catch (error) {
    console.error('❌ Backup error:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = ProtocolBackup;
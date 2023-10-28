const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

// Configuration
const MONITORING_INTERVAL = 30000; // 30 seconds
const ALERT_THRESHOLDS = {
  collateralizationRatio: 15000, // 150%
  dailyVolume: ethers.utils.parseEther('1000000'), // $1M
  singleTransaction: ethers.utils.parseEther('100000'), // $100K
  priceDeviation: 500 // 5%
};

class ProtocolMonitor {
  constructor() {
    this.contracts = {};
    this.metrics = {};
    this.alerts = [];
    this.isRunning = false;
  }

  async initialize() {
    console.log('🔍 Initializing Protocol Monitor...');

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
    this.contracts.securityManager = await ethers.getContractAt('SecurityManager', contractAddresses.securityManager);
    this.contracts.metricsCollector = await ethers.getContractAt('MetricsCollector', contractAddresses.metricsCollector);
    this.contracts.protocolMonitor = await ethers.getContractAt('ProtocolMonitor', contractAddresses.protocolMonitor);

    console.log('✅ Protocol Monitor initialized successfully');
  }

  async start() {
    if (this.isRunning) {
      console.log('⚠️  Monitor is already running');
      return;
    }

    this.isRunning = true;
    console.log('🚀 Starting Protocol Monitor...');

    // Initial health check
    await this.performHealthCheck();

    // Start monitoring loop
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.performHealthCheck();
        await this.collectMetrics();
        await this.checkAlerts();
        await this.generateReport();
      } catch (error) {
        console.error('❌ Monitoring error:', error.message);
        this.addAlert('ERROR', 'Monitoring system error', error.message);
      }
    }, MONITORING_INTERVAL);

    console.log('✅ Protocol Monitor started');
  }

  async stop() {
    if (!this.isRunning) {
      console.log('⚠️  Monitor is not running');
      return;
    }

    this.isRunning = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    console.log('🛑 Protocol Monitor stopped');
  }

  async performHealthCheck() {
    console.log('🔍 Performing health check...');

    const healthStatus = {
      timestamp: new Date().toISOString(),
      contracts: {},
      overall: 'healthy'
    };

    try {
      // Check Stablecoin contract
      const stablecoinPaused = await this.contracts.stablecoin.paused();
      healthStatus.contracts.stablecoin = {
        paused: stablecoinPaused,
        status: stablecoinPaused ? 'paused' : 'healthy'
      };

      // Check CollateralManager contract
      const collateralManagerPaused = await this.contracts.collateralManager.paused();
      healthStatus.contracts.collateralManager = {
        paused: collateralManagerPaused,
        status: collateralManagerPaused ? 'paused' : 'healthy'
      };

      // Check PriceOracle contract
      const priceOraclePaused = await this.contracts.priceOracle.paused();
      healthStatus.contracts.priceOracle = {
        paused: priceOraclePaused,
        status: priceOraclePaused ? 'paused' : 'healthy'
      };

      // Check SecurityManager
      const emergencyMode = await this.contracts.securityManager.emergencyMode();
      healthStatus.contracts.securityManager = {
        emergencyMode: emergencyMode,
        status: emergencyMode ? 'emergency' : 'healthy'
      };

      // Check MetricsCollector
      const metricsCollectorPaused = await this.contracts.metricsCollector.paused();
      healthStatus.contracts.metricsCollector = {
        paused: metricsCollectorPaused,
        status: metricsCollectorPaused ? 'paused' : 'healthy'
      };

      // Check ProtocolMonitor
      const protocolMonitorPaused = await this.contracts.protocolMonitor.paused();
      healthStatus.contracts.protocolMonitor = {
        paused: protocolMonitorPaused,
        status: protocolMonitorPaused ? 'paused' : 'healthy'
      };

      // Determine overall health
      const contractStatuses = Object.values(healthStatus.contracts).map(c => c.status);
      if (contractStatuses.includes('emergency')) {
        healthStatus.overall = 'emergency';
      } else if (contractStatuses.includes('paused')) {
        healthStatus.overall = 'degraded';
      }

      this.metrics.healthStatus = healthStatus;
      console.log(`✅ Health check completed - Status: ${healthStatus.overall}`);

    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      healthStatus.overall = 'error';
      this.metrics.healthStatus = healthStatus;
    }
  }

  async collectMetrics() {
    console.log('📊 Collecting metrics...');

    try {
      // Get protocol summary
      const summary = await this.contracts.metricsCollector.getProtocolSummary();
      
      this.metrics.protocolSummary = {
        timestamp: new Date().toISOString(),
        totalMinted: summary.totalMinted.toString(),
        totalBurned: summary.totalBurned.toString(),
        totalLiquidations: summary.totalLiquidations.toString(),
        totalFeesCollected: summary.totalFeesCollected.toString(),
        activeUsers: summary.activeUsers.toString()
      };

      // Get collateral metrics
      const collateralMetrics = await this.getCollateralMetrics();
      this.metrics.collateralMetrics = collateralMetrics;

      // Get price metrics
      const priceMetrics = await this.getPriceMetrics();
      this.metrics.priceMetrics = priceMetrics;

      // Get performance metrics
      const performanceMetrics = await this.getPerformanceMetrics();
      this.metrics.performanceMetrics = performanceMetrics;

      console.log('✅ Metrics collected successfully');

    } catch (error) {
      console.error('❌ Metrics collection failed:', error.message);
    }
  }

  async getCollateralMetrics() {
    const metrics = {
      timestamp: new Date().toISOString(),
      totalCollateralValue: '0',
      averageCollateralizationRatio: '0',
      collateralTokens: []
    };

    try {
      // Get total collateral value and average ratio
      const totalValue = await this.contracts.collateralManager.getTotalCollateralValue();
      const averageRatio = await this.contracts.collateralManager.getAverageCollateralizationRatio();
      
      metrics.totalCollateralValue = totalValue.toString();
      metrics.averageCollateralizationRatio = averageRatio.toString();

      // Get collateral token information
      const collateralTokens = await this.contracts.collateralManager.getCollateralTokens();
      
      for (const tokenAddress of collateralTokens) {
        const tokenInfo = await this.contracts.collateralManager.getCollateralTokenInfo(tokenAddress);
        metrics.collateralTokens.push({
          address: tokenAddress,
          collateralFactor: tokenInfo.collateralFactor.toString(),
          liquidationThreshold: tokenInfo.liquidationThreshold.toString(),
          liquidationPenalty: tokenInfo.liquidationPenalty.toString()
        });
      }

    } catch (error) {
      console.error('❌ Collateral metrics collection failed:', error.message);
    }

    return metrics;
  }

  async getPriceMetrics() {
    const metrics = {
      timestamp: new Date().toISOString(),
      prices: []
    };

    try {
      // Get price information for all tokens
      const collateralTokens = await this.contracts.collateralManager.getCollateralTokens();
      
      for (const tokenAddress of collateralTokens) {
        const [price, timestamp] = await this.contracts.priceOracle.getPrice(tokenAddress);
        metrics.prices.push({
          token: tokenAddress,
          price: price.toString(),
          timestamp: timestamp.toString()
        });
      }

    } catch (error) {
      console.error('❌ Price metrics collection failed:', error.message);
    }

    return metrics;
  }

  async getPerformanceMetrics() {
    const metrics = {
      timestamp: new Date().toISOString(),
      totalTransactions: '0',
      averageGasUsed: '0',
      totalGasUsed: '0',
      lastUpdate: '0'
    };

    try {
      // Get performance metrics from ProtocolMonitor
      const performance = await this.contracts.protocolMonitor.getPerformanceMetrics();
      
      metrics.totalTransactions = performance.totalTransactions.toString();
      metrics.averageGasUsed = performance.averageGasUsed.toString();
      metrics.totalGasUsed = performance.totalGasUsed.toString();
      metrics.lastUpdate = performance.lastUpdate.toString();

    } catch (error) {
      console.error('❌ Performance metrics collection failed:', error.message);
    }

    return metrics;
  }

  async checkAlerts() {
    console.log('🚨 Checking alerts...');

    try {
      // Check collateralization ratio
      if (this.metrics.collateralMetrics) {
        const avgRatio = parseInt(this.metrics.collateralMetrics.averageCollateralizationRatio);
        if (avgRatio < ALERT_THRESHOLDS.collateralizationRatio) {
          this.addAlert('WARNING', 'Low collateralization ratio', 
            `Average ratio: ${avgRatio / 100}% (threshold: ${ALERT_THRESHOLDS.collateralizationRatio / 100}%)`);
        }
      }

      // Check daily volume
      if (this.metrics.protocolSummary) {
        const dailyVolume = ethers.BigNumber.from(this.metrics.protocolSummary.totalMinted);
        if (dailyVolume.gt(ALERT_THRESHOLDS.dailyVolume)) {
          this.addAlert('WARNING', 'High daily volume', 
            `Volume: ${ethers.utils.formatEther(dailyVolume)} USD (threshold: ${ethers.utils.formatEther(ALERT_THRESHOLDS.dailyVolume)} USD)`);
        }
      }

      // Check price deviations
      if (this.metrics.priceMetrics) {
        for (const priceInfo of this.metrics.priceMetrics.prices) {
          const currentPrice = ethers.BigNumber.from(priceInfo.price);
          const expectedPrice = ethers.utils.parseEther('2000'); // Example expected price
          const deviation = currentPrice.sub(expectedPrice).mul(10000).div(expectedPrice).abs();
          
          if (deviation.gt(ALERT_THRESHOLDS.priceDeviation)) {
            this.addAlert('WARNING', 'Price deviation detected', 
              `Token: ${priceInfo.token}, Price: ${ethers.utils.formatEther(currentPrice)}, Deviation: ${deviation.toString() / 100}%`);
          }
        }
      }

      // Check emergency mode
      if (this.metrics.healthStatus && this.metrics.healthStatus.overall === 'emergency') {
        this.addAlert('CRITICAL', 'Emergency mode activated', 'Protocol is in emergency mode');
      }

      // Check performance metrics
      if (this.metrics.performanceMetrics) {
        const avgGasUsed = parseInt(this.metrics.performanceMetrics.averageGasUsed);
        if (avgGasUsed > 500000) { // 500k gas threshold
          this.addAlert('WARNING', 'High gas usage', 
            `Average gas used: ${avgGasUsed} (threshold: 500000)`);
        }
      }

      console.log(`✅ Alert check completed - ${this.alerts.length} alerts generated`);

    } catch (error) {
      console.error('❌ Alert check failed:', error.message);
    }
  }

  addAlert(level, title, message) {
    const alert = {
      timestamp: new Date().toISOString(),
      level: level,
      title: title,
      message: message
    };

    this.alerts.push(alert);
    console.log(`🚨 ${level} ALERT: ${title} - ${message}`);
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      healthStatus: this.metrics.healthStatus,
      protocolSummary: this.metrics.protocolSummary,
      collateralMetrics: this.metrics.collateralMetrics,
      priceMetrics: this.metrics.priceMetrics,
      performanceMetrics: this.metrics.performanceMetrics,
      alerts: this.alerts.slice(-10) // Last 10 alerts
    };

    // Save report to file
    const reportPath = path.join(__dirname, '..', 'monitoring', 'reports', `report_${Date.now()}.json`);
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    // Save latest report
    const latestReportPath = path.join(__dirname, '..', 'monitoring', 'latest_report.json');
    fs.writeFileSync(latestReportPath, JSON.stringify(report, null, 2));

    console.log('📄 Report generated:', reportPath);
  }

  async getStatus() {
    return {
      isRunning: this.isRunning,
      metrics: this.metrics,
      alerts: this.alerts.slice(-5) // Last 5 alerts
    };
  }
}

// CLI interface
async function main() {
  const monitor = new ProtocolMonitor();

  try {
    await monitor.initialize();

    const command = process.argv[2];
    
    switch (command) {
      case 'start':
        await monitor.start();
        break;
      case 'stop':
        await monitor.stop();
        break;
      case 'status':
        const status = await monitor.getStatus();
        console.log('📊 Monitor Status:', JSON.stringify(status, null, 2));
        break;
      case 'health':
        await monitor.performHealthCheck();
        console.log('🏥 Health Status:', JSON.stringify(monitor.metrics.healthStatus, null, 2));
        break;
      case 'metrics':
        await monitor.collectMetrics();
        console.log('📊 Metrics:', JSON.stringify(monitor.metrics, null, 2));
        break;
      default:
        console.log('Usage: node monitor.js [start|stop|status|health|metrics]');
        break;
    }

  } catch (error) {
    console.error('❌ Monitor error:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = ProtocolMonitor;
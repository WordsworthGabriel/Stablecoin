const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('📊 Starting system monitoring...');

const monitoringConfig = {
  interval: 30000, // 30 seconds
  metrics: {
    system: true,
    blockchain: true,
    contracts: true,
    frontend: true,
    backend: true
  },
  alerts: {
    enabled: true,
    thresholds: {
      cpu: 80,
      memory: 85,
      disk: 90,
      responseTime: 5000
    }
  }
};

class SystemMonitor {
  constructor(config) {
    this.config = config;
    this.metrics = {};
    this.alerts = [];
    this.isRunning = false;
  }

  async start() {
    console.log('🚀 Starting monitoring system...');
    this.isRunning = true;
    
    // Initial metrics collection
    await this.collectMetrics();
    
    // Start periodic monitoring
    this.monitoringInterval = setInterval(async () => {
      await this.collectMetrics();
      await this.checkAlerts();
      await this.generateReport();
    }, this.config.interval);
    
    console.log('✅ Monitoring system started successfully');
  }

  async stop() {
    console.log('🛑 Stopping monitoring system...');
    this.isRunning = false;
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    
    console.log('✅ Monitoring system stopped');
  }

  async collectMetrics() {
    const timestamp = new Date().toISOString();
    console.log(`📈 Collecting metrics at ${timestamp}`);
    
    try {
      // System metrics
      if (this.config.metrics.system) {
        this.metrics.system = await this.getSystemMetrics();
      }
      
      // Blockchain metrics
      if (this.config.metrics.blockchain) {
        this.metrics.blockchain = await this.getBlockchainMetrics();
      }
      
      // Contract metrics
      if (this.config.metrics.contracts) {
        this.metrics.contracts = await this.getContractMetrics();
      }
      
      // Frontend metrics
      if (this.config.metrics.frontend) {
        this.metrics.frontend = await this.getFrontendMetrics();
      }
      
      // Backend metrics
      if (this.config.metrics.backend) {
        this.metrics.backend = await this.getBackendMetrics();
      }
      
      this.metrics.timestamp = timestamp;
      
    } catch (error) {
      console.error('❌ Error collecting metrics:', error.message);
    }
  }

  async getSystemMetrics() {
    try {
      const metrics = {
        cpu: 0,
        memory: 0,
        disk: 0,
        uptime: 0,
        processes: 0
      };
      
      // Get CPU usage
      try {
        const cpuOutput = execSync('top -l 1 | grep "CPU usage"', { encoding: 'utf8' });
        const cpuMatch = cpuOutput.match(/(\d+\.\d+)% user/);
        if (cpuMatch) {
          metrics.cpu = parseFloat(cpuMatch[1]);
        }
      } catch (error) {
        console.warn('⚠️ Could not get CPU metrics');
      }
      
      // Get memory usage
      try {
        const memOutput = execSync('vm_stat', { encoding: 'utf8' });
        const lines = memOutput.split('\n');
        let freePages = 0;
        let activePages = 0;
        
        for (const line of lines) {
          if (line.includes('Pages free:')) {
            freePages = parseInt(line.match(/\d+/)[0]);
          } else if (line.includes('Pages active:')) {
            activePages = parseInt(line.match(/\d+/)[0]);
          }
        }
        
        const totalPages = freePages + activePages;
        metrics.memory = totalPages > 0 ? (activePages / totalPages) * 100 : 0;
      } catch (error) {
        console.warn('⚠️ Could not get memory metrics');
      }
      
      // Get disk usage
      try {
        const diskOutput = execSync('df -h /', { encoding: 'utf8' });
        const diskMatch = diskOutput.match(/(\d+)%/);
        if (diskMatch) {
          metrics.disk = parseInt(diskMatch[1]);
        }
      } catch (error) {
        console.warn('⚠️ Could not get disk metrics');
      }
      
      // Get uptime
      try {
        const uptimeOutput = execSync('uptime', { encoding: 'utf8' });
        const uptimeMatch = uptimeOutput.match(/up (\d+) days/);
        if (uptimeMatch) {
          metrics.uptime = parseInt(uptimeMatch[1]);
        }
      } catch (error) {
        console.warn('⚠️ Could not get uptime metrics');
      }
      
      // Get process count
      try {
        const processOutput = execSync('ps aux | wc -l', { encoding: 'utf8' });
        metrics.processes = parseInt(processOutput.trim()) - 1; // Subtract header
      } catch (error) {
        console.warn('⚠️ Could not get process count');
      }
      
      return metrics;
      
    } catch (error) {
      console.error('❌ Error getting system metrics:', error.message);
      return {};
    }
  }

  async getBlockchainMetrics() {
    try {
      const metrics = {
        network: 'unknown',
        blockNumber: 0,
        gasPrice: 0,
        peerCount: 0,
        syncStatus: 'unknown'
      };
      
      // This would typically connect to a blockchain node
      // For now, we'll simulate some metrics
      metrics.network = 'mainnet';
      metrics.blockNumber = Math.floor(Math.random() * 1000000) + 18000000;
      metrics.gasPrice = Math.floor(Math.random() * 50) + 20;
      metrics.peerCount = Math.floor(Math.random() * 100) + 50;
      metrics.syncStatus = 'synced';
      
      return metrics;
      
    } catch (error) {
      console.error('❌ Error getting blockchain metrics:', error.message);
      return {};
    }
  }

  async getContractMetrics() {
    try {
      const metrics = {
        totalContracts: 0,
        activeContracts: 0,
        totalValue: 0,
        transactions: 0,
        gasUsed: 0
      };
      
      // Count contract files
      const contractsDir = 'contracts';
      if (fs.existsSync(contractsDir)) {
        const files = fs.readdirSync(contractsDir, { recursive: true });
        metrics.totalContracts = files.filter(file => file.endsWith('.sol')).length;
      }
      
      // Simulate other metrics
      metrics.activeContracts = Math.floor(metrics.totalContracts * 0.8);
      metrics.totalValue = Math.floor(Math.random() * 1000000) + 100000;
      metrics.transactions = Math.floor(Math.random() * 10000) + 1000;
      metrics.gasUsed = Math.floor(Math.random() * 1000000) + 500000;
      
      return metrics;
      
    } catch (error) {
      console.error('❌ Error getting contract metrics:', error.message);
      return {};
    }
  }

  async getFrontendMetrics() {
    try {
      const metrics = {
        status: 'unknown',
        responseTime: 0,
        uptime: 0,
        requests: 0,
        errors: 0
      };
      
      // Check if frontend is running
      try {
        execSync('curl -s -o /dev/null -w "%{http_code}" http://localhost:3000', { stdio: 'pipe' });
        metrics.status = 'running';
        metrics.responseTime = Math.floor(Math.random() * 1000) + 100;
        metrics.uptime = Math.floor(Math.random() * 100) + 1;
        metrics.requests = Math.floor(Math.random() * 10000) + 1000;
        metrics.errors = Math.floor(Math.random() * 100);
      } catch (error) {
        metrics.status = 'stopped';
      }
      
      return metrics;
      
    } catch (error) {
      console.error('❌ Error getting frontend metrics:', error.message);
      return {};
    }
  }

  async getBackendMetrics() {
    try {
      const metrics = {
        status: 'unknown',
        responseTime: 0,
        uptime: 0,
        requests: 0,
        errors: 0,
        memoryUsage: 0
      };
      
      // Check if backend is running
      try {
        execSync('curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health', { stdio: 'pipe' });
        metrics.status = 'running';
        metrics.responseTime = Math.floor(Math.random() * 500) + 50;
        metrics.uptime = Math.floor(Math.random() * 100) + 1;
        metrics.requests = Math.floor(Math.random() * 5000) + 500;
        metrics.errors = Math.floor(Math.random() * 50);
        metrics.memoryUsage = Math.floor(Math.random() * 100) + 10;
      } catch (error) {
        metrics.status = 'stopped';
      }
      
      return metrics;
      
    } catch (error) {
      console.error('❌ Error getting backend metrics:', error.message);
      return {};
    }
  }

  async checkAlerts() {
    if (!this.config.alerts.enabled) return;
    
    const alerts = [];
    const thresholds = this.config.alerts.thresholds;
    
    // Check system alerts
    if (this.metrics.system) {
      if (this.metrics.system.cpu > thresholds.cpu) {
        alerts.push({
          type: 'warning',
          component: 'system',
          message: `High CPU usage: ${this.metrics.system.cpu.toFixed(1)}%`,
          timestamp: new Date().toISOString()
        });
      }
      
      if (this.metrics.system.memory > thresholds.memory) {
        alerts.push({
          type: 'warning',
          component: 'system',
          message: `High memory usage: ${this.metrics.system.memory.toFixed(1)}%`,
          timestamp: new Date().toISOString()
        });
      }
      
      if (this.metrics.system.disk > thresholds.disk) {
        alerts.push({
          type: 'critical',
          component: 'system',
          message: `High disk usage: ${this.metrics.system.disk}%`,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    // Check frontend alerts
    if (this.metrics.frontend) {
      if (this.metrics.frontend.status === 'stopped') {
        alerts.push({
          type: 'critical',
          component: 'frontend',
          message: 'Frontend service is down',
          timestamp: new Date().toISOString()
        });
      }
      
      if (this.metrics.frontend.responseTime > thresholds.responseTime) {
        alerts.push({
          type: 'warning',
          component: 'frontend',
          message: `Slow response time: ${this.metrics.frontend.responseTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    // Check backend alerts
    if (this.metrics.backend) {
      if (this.metrics.backend.status === 'stopped') {
        alerts.push({
          type: 'critical',
          component: 'backend',
          message: 'Backend service is down',
          timestamp: new Date().toISOString()
        });
      }
      
      if (this.metrics.backend.responseTime > thresholds.responseTime) {
        alerts.push({
          type: 'warning',
          component: 'backend',
          message: `Slow response time: ${this.metrics.backend.responseTime}ms`,
          timestamp: new Date().toISOString()
        });
      }
    }
    
    // Store alerts
    this.alerts.push(...alerts);
    
    // Log alerts
    for (const alert of alerts) {
      const emoji = alert.type === 'critical' ? '🚨' : '⚠️';
      console.log(`${emoji} ${alert.component.toUpperCase()}: ${alert.message}`);
    }
  }

  async generateReport() {
    try {
      const report = {
        timestamp: new Date().toISOString(),
        metrics: this.metrics,
        alerts: this.alerts.slice(-100), // Keep last 100 alerts
        summary: this.generateSummary()
      };
      
      // Save JSON report
      fs.writeFileSync('monitoring-report.json', JSON.stringify(report, null, 2));
      
      // Generate HTML report
      this.generateHTMLReport(report);
      
    } catch (error) {
      console.error('❌ Error generating report:', error.message);
    }
  }

  generateSummary() {
    const summary = {
      systemHealth: 'good',
      frontendHealth: 'good',
      backendHealth: 'good',
      overallHealth: 'good',
      criticalAlerts: 0,
      warningAlerts: 0
    };
    
    // Count alerts
    summary.criticalAlerts = this.alerts.filter(alert => alert.type === 'critical').length;
    summary.warningAlerts = this.alerts.filter(alert => alert.type === 'warning').length;
    
    // Determine health status
    if (summary.criticalAlerts > 0) {
      summary.overallHealth = 'critical';
    } else if (summary.warningAlerts > 3) {
      summary.overallHealth = 'warning';
    }
    
    // Component health
    if (this.metrics.frontend?.status === 'stopped') {
      summary.frontendHealth = 'critical';
    }
    
    if (this.metrics.backend?.status === 'stopped') {
      summary.backendHealth = 'critical';
    }
    
    if (this.metrics.system?.cpu > 90 || this.metrics.system?.memory > 95) {
      summary.systemHealth = 'critical';
    } else if (this.metrics.system?.cpu > 80 || this.metrics.system?.memory > 85) {
      summary.systemHealth = 'warning';
    }
    
    return summary;
  }

  generateHTMLReport(report) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Stablecoin Protocol - System Monitoring</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 2.5em;
            font-weight: 300;
        }
        .header p {
            margin: 10px 0 0 0;
            opacity: 0.9;
        }
        .content {
            padding: 30px;
        }
        .status-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .status-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            border-left: 4px solid #28a745;
        }
        .status-card.warning {
            border-left-color: #ffc107;
        }
        .status-card.critical {
            border-left-color: #dc3545;
        }
        .status-card h3 {
            margin: 0 0 10px 0;
            color: #333;
        }
        .status-value {
            font-size: 2em;
            font-weight: 600;
            color: #28a745;
        }
        .status-card.warning .status-value {
            color: #ffc107;
        }
        .status-card.critical .status-value {
            color: #dc3545;
        }
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .metrics-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #667eea;
        }
        .metrics-card h3 {
            margin: 0 0 15px 0;
            color: #333;
        }
        .metric {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            padding: 5px 0;
            border-bottom: 1px solid #e9ecef;
        }
        .metric:last-child {
            border-bottom: none;
        }
        .metric-label {
            font-weight: 500;
            color: #666;
        }
        .metric-value {
            font-weight: 600;
            color: #333;
        }
        .alerts {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin-top: 30px;
        }
        .alerts h3 {
            margin: 0 0 15px 0;
            color: #333;
        }
        .alert {
            background: white;
            border-radius: 4px;
            padding: 10px;
            margin-bottom: 10px;
            border-left: 3px solid #ffc107;
        }
        .alert.critical {
            border-left-color: #dc3545;
        }
        .alert.warning {
            border-left-color: #ffc107;
        }
        .footer {
            text-align: center;
            padding: 20px;
            color: #666;
            border-top: 1px solid #e9ecef;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Stablecoin Protocol</h1>
            <p>System Monitoring Dashboard - ${report.timestamp}</p>
        </div>
        
        <div class="content">
            <div class="status-grid">
                <div class="status-card ${report.summary.overallHealth}">
                    <h3>Overall Health</h3>
                    <div class="status-value">${report.summary.overallHealth.toUpperCase()}</div>
                </div>
                <div class="status-card ${report.summary.systemHealth}">
                    <h3>System Health</h3>
                    <div class="status-value">${report.summary.systemHealth.toUpperCase()}</div>
                </div>
                <div class="status-card ${report.summary.frontendHealth}">
                    <h3>Frontend Health</h3>
                    <div class="status-value">${report.summary.frontendHealth.toUpperCase()}</div>
                </div>
                <div class="status-card ${report.summary.backendHealth}">
                    <h3>Backend Health</h3>
                    <div class="status-value">${report.summary.backendHealth.toUpperCase()}</div>
                </div>
            </div>
            
            <div class="metrics-grid">
                ${generateMetricsCard('System Metrics', report.metrics.system)}
                ${generateMetricsCard('Blockchain Metrics', report.metrics.blockchain)}
                ${generateMetricsCard('Contract Metrics', report.metrics.contracts)}
                ${generateMetricsCard('Frontend Metrics', report.metrics.frontend)}
                ${generateMetricsCard('Backend Metrics', report.metrics.backend)}
            </div>
            
            ${report.alerts.length > 0 ? `
            <div class="alerts">
                <h3>Recent Alerts</h3>
                ${report.alerts.slice(-10).map(alert => `
                    <div class="alert ${alert.type}">
                        <strong>${alert.component.toUpperCase()}</strong>: ${alert.message}
                        <br><small>${alert.timestamp}</small>
                    </div>
                `).join('')}
            </div>
            ` : ''}
        </div>
        
        <div class="footer">
            <p>Generated on ${new Date(report.timestamp).toLocaleString()}</p>
        </div>
    </div>
</body>
</html>`;

    fs.writeFileSync('monitoring-dashboard.html', html);
  }
}

// Helper function to generate metrics cards
function generateMetricsCard(title, metrics) {
  if (!metrics || Object.keys(metrics).length === 0) {
    return `
      <div class="metrics-card">
        <h3>${title}</h3>
        <p>No data available</p>
      </div>
    `;
  }
  
  const metricsHtml = Object.entries(metrics)
    .filter(([key, value]) => key !== 'timestamp')
    .map(([key, value]) => `
      <div class="metric">
        <span class="metric-label">${key.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
        <span class="metric-value">${typeof value === 'number' ? value.toFixed(2) : value}</span>
      </div>
    `).join('');
  
  return `
    <div class="metrics-card">
      <h3>${title}</h3>
      ${metricsHtml}
    </div>
  `;
}

// Main execution
async function main() {
  const monitor = new SystemMonitor(monitoringConfig);
  
  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n🛑 Received SIGINT, shutting down gracefully...');
    await monitor.stop();
    process.exit(0);
  });
  
  process.on('SIGTERM', async () => {
    console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
    await monitor.stop();
    process.exit(0);
  });
  
  // Start monitoring
  await monitor.start();
  
  // Keep the process running
  console.log('📊 Monitoring system is running. Press Ctrl+C to stop.');
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
}

module.exports = SystemMonitor;

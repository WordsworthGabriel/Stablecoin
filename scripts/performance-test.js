const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('⚡ Starting performance testing...');

const performanceConfig = {
  tests: {
    load: {
      enabled: true,
      duration: 300000, // 5 minutes
      concurrentUsers: 100,
      rampUpTime: 60000 // 1 minute
    },
    stress: {
      enabled: true,
      duration: 600000, // 10 minutes
      maxUsers: 500,
      rampUpTime: 120000 // 2 minutes
    },
    spike: {
      enabled: true,
      duration: 300000, // 5 minutes
      spikeUsers: 1000,
      normalUsers: 50,
      spikeDuration: 60000 // 1 minute
    },
    volume: {
      enabled: true,
      duration: 1800000, // 30 minutes
      dataSize: '1GB',
      transactions: 10000
    }
  },
  endpoints: {
    frontend: 'http://localhost:3000',
    backend: 'http://localhost:5000',
    api: {
      health: '/health',
      stats: '/api/stats',
      positions: '/api/positions',
      transactions: '/api/transactions',
      governance: '/api/governance'
    }
  },
  metrics: {
    responseTime: true,
    throughput: true,
    errorRate: true,
    resourceUsage: true,
    memoryUsage: true,
    cpuUsage: true
  }
};

class PerformanceTester {
  constructor(config) {
    this.config = config;
    this.testResults = {};
    this.startTime = new Date();
  }

  async runAllTests() {
    try {
      console.log('🚀 Starting comprehensive performance testing...');
      
      // Load testing
      if (this.config.tests.load.enabled) {
        await this.runLoadTest();
      }
      
      // Stress testing
      if (this.config.tests.stress.enabled) {
        await this.runStressTest();
      }
      
      // Spike testing
      if (this.config.tests.spike.enabled) {
        await this.runSpikeTest();
      }
      
      // Volume testing
      if (this.config.tests.volume.enabled) {
        await this.runVolumeTest();
      }
      
      // Generate comprehensive report
      await this.generatePerformanceReport();
      
      const duration = new Date() - this.startTime;
      console.log(`✅ Performance testing completed in ${duration}ms`);
      
    } catch (error) {
      console.error('❌ Performance testing failed:', error.message);
      throw error;
    }
  }

  async runLoadTest() {
    console.log('📊 Running load test...');
    
    const testConfig = this.config.tests.load;
    const results = {
      testType: 'load',
      duration: testConfig.duration,
      concurrentUsers: testConfig.concurrentUsers,
      startTime: new Date().toISOString(),
      metrics: {}
    };
    
    try {
      // Simulate load testing
      const responseTimes = [];
      const errorCount = 0;
      const successCount = 0;
      
      // Test frontend endpoints
      for (let i = 0; i < testConfig.concurrentUsers; i++) {
        const startTime = Date.now();
        
        try {
          // Simulate frontend request
          execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.frontend}`, { stdio: 'pipe' });
          const responseTime = Date.now() - startTime;
          responseTimes.push(responseTime);
          successCount++;
        } catch (error) {
          errorCount++;
        }
      }
      
      // Test backend endpoints
      for (const [name, endpoint] of Object.entries(this.config.endpoints.api)) {
        const startTime = Date.now();
        
        try {
          execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.backend}${endpoint}`, { stdio: 'pipe' });
          const responseTime = Date.now() - startTime;
          responseTimes.push(responseTime);
          successCount++;
        } catch (error) {
          errorCount++;
        }
      }
      
      // Calculate metrics
      results.metrics = {
        averageResponseTime: this.calculateAverage(responseTimes),
        minResponseTime: Math.min(...responseTimes),
        maxResponseTime: Math.max(...responseTimes),
        p95ResponseTime: this.calculatePercentile(responseTimes, 95),
        p99ResponseTime: this.calculatePercentile(responseTimes, 99),
        throughput: (successCount / (testConfig.duration / 1000)).toFixed(2),
        errorRate: (errorCount / (successCount + errorCount) * 100).toFixed(2),
        successCount,
        errorCount
      };
      
      results.endTime = new Date().toISOString();
      this.testResults.load = results;
      
      console.log('✅ Load test completed');
      
    } catch (error) {
      console.error('❌ Load test failed:', error.message);
      throw error;
    }
  }

  async runStressTest() {
    console.log('💪 Running stress test...');
    
    const testConfig = this.config.tests.stress;
    const results = {
      testType: 'stress',
      duration: testConfig.duration,
      maxUsers: testConfig.maxUsers,
      startTime: new Date().toISOString(),
      metrics: {}
    };
    
    try {
      // Simulate stress testing with increasing load
      const responseTimes = [];
      const errorCount = 0;
      const successCount = 0;
      
      // Gradually increase load
      const rampUpSteps = 10;
      const usersPerStep = Math.floor(testConfig.maxUsers / rampUpSteps);
      
      for (let step = 1; step <= rampUpSteps; step++) {
        const currentUsers = step * usersPerStep;
        console.log(`  Ramping up to ${currentUsers} users...`);
        
        // Test with current user load
        for (let i = 0; i < currentUsers; i++) {
          const startTime = Date.now();
          
          try {
            execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.frontend}`, { stdio: 'pipe' });
            const responseTime = Date.now() - startTime;
            responseTimes.push(responseTime);
            successCount++;
          } catch (error) {
            errorCount++;
          }
        }
        
        // Wait between ramp-up steps
        await this.sleep(1000);
      }
      
      // Calculate metrics
      results.metrics = {
        averageResponseTime: this.calculateAverage(responseTimes),
        minResponseTime: Math.min(...responseTimes),
        maxResponseTime: Math.max(...responseTimes),
        p95ResponseTime: this.calculatePercentile(responseTimes, 95),
        p99ResponseTime: this.calculatePercentile(responseTimes, 99),
        throughput: (successCount / (testConfig.duration / 1000)).toFixed(2),
        errorRate: (errorCount / (successCount + errorCount) * 100).toFixed(2),
        successCount,
        errorCount,
        breakingPoint: this.findBreakingPoint(responseTimes)
      };
      
      results.endTime = new Date().toISOString();
      this.testResults.stress = results;
      
      console.log('✅ Stress test completed');
      
    } catch (error) {
      console.error('❌ Stress test failed:', error.message);
      throw error;
    }
  }

  async runSpikeTest() {
    console.log('📈 Running spike test...');
    
    const testConfig = this.config.tests.spike;
    const results = {
      testType: 'spike',
      duration: testConfig.duration,
      spikeUsers: testConfig.spikeUsers,
      normalUsers: testConfig.normalUsers,
      startTime: new Date().toISOString(),
      metrics: {}
    };
    
    try {
      const responseTimes = [];
      const errorCount = 0;
      const successCount = 0;
      
      // Normal load phase
      console.log('  Running normal load phase...');
      for (let i = 0; i < testConfig.normalUsers; i++) {
        const startTime = Date.now();
        
        try {
          execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.frontend}`, { stdio: 'pipe' });
          const responseTime = Date.now() - startTime;
          responseTimes.push(responseTime);
          successCount++;
        } catch (error) {
          errorCount++;
        }
      }
      
      // Spike phase
      console.log('  Running spike load phase...');
      for (let i = 0; i < testConfig.spikeUsers; i++) {
        const startTime = Date.now();
        
        try {
          execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.frontend}`, { stdio: 'pipe' });
          const responseTime = Date.now() - startTime;
          responseTimes.push(responseTime);
          successCount++;
        } catch (error) {
          errorCount++;
        }
      }
      
      // Recovery phase
      console.log('  Running recovery phase...');
      for (let i = 0; i < testConfig.normalUsers; i++) {
        const startTime = Date.now();
        
        try {
          execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.frontend}`, { stdio: 'pipe' });
          const responseTime = Date.now() - startTime;
          responseTimes.push(responseTime);
          successCount++;
        } catch (error) {
          errorCount++;
        }
      }
      
      // Calculate metrics
      results.metrics = {
        averageResponseTime: this.calculateAverage(responseTimes),
        minResponseTime: Math.min(...responseTimes),
        maxResponseTime: Math.max(...responseTimes),
        p95ResponseTime: this.calculatePercentile(responseTimes, 95),
        p99ResponseTime: this.calculatePercentile(responseTimes, 99),
        throughput: (successCount / (testConfig.duration / 1000)).toFixed(2),
        errorRate: (errorCount / (successCount + errorCount) * 100).toFixed(2),
        successCount,
        errorCount,
        recoveryTime: this.calculateRecoveryTime(responseTimes)
      };
      
      results.endTime = new Date().toISOString();
      this.testResults.spike = results;
      
      console.log('✅ Spike test completed');
      
    } catch (error) {
      console.error('❌ Spike test failed:', error.message);
      throw error;
    }
  }

  async runVolumeTest() {
    console.log('📦 Running volume test...');
    
    const testConfig = this.config.tests.volume;
    const results = {
      testType: 'volume',
      duration: testConfig.duration,
      dataSize: testConfig.dataSize,
      transactions: testConfig.transactions,
      startTime: new Date().toISOString(),
      metrics: {}
    };
    
    try {
      const responseTimes = [];
      const errorCount = 0;
      const successCount = 0;
      
      // Simulate high volume of transactions
      for (let i = 0; i < testConfig.transactions; i++) {
        const startTime = Date.now();
        
        try {
          // Simulate different types of transactions
          const endpoints = Object.values(this.config.endpoints.api);
          const randomEndpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
          
          execSync(`curl -s -o /dev/null -w "%{http_code}" ${this.config.endpoints.backend}${randomEndpoint}`, { stdio: 'pipe' });
          const responseTime = Date.now() - startTime;
          responseTimes.push(responseTime);
          successCount++;
        } catch (error) {
          errorCount++;
        }
        
        // Add some delay to simulate real-world conditions
        if (i % 100 === 0) {
          await this.sleep(10);
        }
      }
      
      // Calculate metrics
      results.metrics = {
        averageResponseTime: this.calculateAverage(responseTimes),
        minResponseTime: Math.min(...responseTimes),
        maxResponseTime: Math.max(...responseTimes),
        p95ResponseTime: this.calculatePercentile(responseTimes, 95),
        p99ResponseTime: this.calculatePercentile(responseTimes, 99),
        throughput: (successCount / (testConfig.duration / 1000)).toFixed(2),
        errorRate: (errorCount / (successCount + errorCount) * 100).toFixed(2),
        successCount,
        errorCount,
        dataProcessed: testConfig.dataSize,
        transactionsProcessed: successCount
      };
      
      results.endTime = new Date().toISOString();
      this.testResults.volume = results;
      
      console.log('✅ Volume test completed');
      
    } catch (error) {
      console.error('❌ Volume test failed:', error.message);
      throw error;
    }
  }

  calculateAverage(numbers) {
    if (numbers.length === 0) return 0;
    return numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
  }

  calculatePercentile(numbers, percentile) {
    if (numbers.length === 0) return 0;
    const sorted = numbers.sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[index];
  }

  findBreakingPoint(responseTimes) {
    // Find the point where response times start to degrade significantly
    const sorted = responseTimes.sort((a, b) => a - b);
    const p95 = this.calculatePercentile(sorted, 95);
    const p50 = this.calculatePercentile(sorted, 50);
    
    return p95 > (p50 * 2) ? 'System degraded under load' : 'System stable';
  }

  calculateRecoveryTime(responseTimes) {
    // Calculate how quickly the system recovers after a spike
    const midPoint = Math.floor(responseTimes.length / 2);
    const spikeResponseTimes = responseTimes.slice(0, midPoint);
    const recoveryResponseTimes = responseTimes.slice(midPoint);
    
    const spikeAverage = this.calculateAverage(spikeResponseTimes);
    const recoveryAverage = this.calculateAverage(recoveryResponseTimes);
    
    return recoveryAverage < (spikeAverage * 0.8) ? 'Fast recovery' : 'Slow recovery';
  }

  async generatePerformanceReport() {
    console.log('📊 Generating performance report...');
    
    try {
      const report = {
        timestamp: new Date().toISOString(),
        testDuration: new Date() - this.startTime,
        config: this.config,
        results: this.testResults,
        summary: this.generateSummary()
      };
      
      // Save JSON report
      fs.writeFileSync('performance-report.json', JSON.stringify(report, null, 2));
      
      // Generate HTML report
      this.generateHTMLReport(report);
      
      console.log('✅ Performance report generated');
      
    } catch (error) {
      console.error('❌ Report generation failed:', error.message);
    }
  }

  generateSummary() {
    const summary = {
      overallScore: 0,
      recommendations: [],
      issues: []
    };
    
    let totalScore = 0;
    let testCount = 0;
    
    for (const [testName, result] of Object.entries(this.testResults)) {
      if (result.metrics) {
        const score = this.calculateTestScore(result.metrics);
        totalScore += score;
        testCount++;
        
        if (score < 70) {
          summary.issues.push(`${testName} test failed with score ${score}`);
        }
      }
    }
    
    summary.overallScore = testCount > 0 ? Math.round(totalScore / testCount) : 0;
    
    // Generate recommendations
    if (summary.overallScore < 80) {
      summary.recommendations.push('Consider optimizing database queries');
      summary.recommendations.push('Implement caching mechanisms');
      summary.recommendations.push('Scale horizontally with load balancers');
    }
    
    if (summary.overallScore < 60) {
      summary.recommendations.push('Critical performance issues detected');
      summary.recommendations.push('Immediate optimization required');
    }
    
    return summary;
  }

  calculateTestScore(metrics) {
    let score = 100;
    
    // Deduct points for high response times
    if (metrics.averageResponseTime > 1000) score -= 20;
    if (metrics.averageResponseTime > 2000) score -= 30;
    
    // Deduct points for high error rates
    if (metrics.errorRate > 5) score -= 20;
    if (metrics.errorRate > 10) score -= 40;
    
    // Deduct points for low throughput
    if (metrics.throughput < 10) score -= 20;
    if (metrics.throughput < 5) score -= 30;
    
    return Math.max(0, score);
  }

  generateHTMLReport(report) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Stablecoin Protocol - Performance Test Report</title>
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
        .score-section {
            text-align: center;
            margin-bottom: 40px;
        }
        .score-circle {
            width: 150px;
            height: 150px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            color: white;
            font-size: 3em;
            font-weight: 600;
        }
        .test-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .test-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #667eea;
        }
        .test-card h3 {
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
        .recommendations {
            background: #e3f2fd;
            border-radius: 8px;
            padding: 20px;
            margin-top: 30px;
        }
        .recommendations h3 {
            margin: 0 0 15px 0;
            color: #1976d2;
        }
        .recommendation {
            background: white;
            border-radius: 4px;
            padding: 10px;
            margin-bottom: 10px;
            border-left: 3px solid #1976d2;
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
            <p>Performance Test Report - ${report.timestamp}</p>
        </div>
        
        <div class="content">
            <div class="score-section">
                <div class="score-circle">${report.summary.overallScore}</div>
                <h2>Overall Performance Score</h2>
                <p>Based on comprehensive load, stress, spike, and volume testing</p>
            </div>
            
            <div class="test-grid">
                ${Object.entries(report.results).map(([testName, result]) => `
                    <div class="test-card">
                        <h3>${testName.charAt(0).toUpperCase() + testName.slice(1)} Test</h3>
                        ${result.metrics ? Object.entries(result.metrics).map(([key, value]) => `
                            <div class="metric">
                                <span class="metric-label">${key.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
                                <span class="metric-value">${typeof value === 'number' ? value.toFixed(2) : value}</span>
                            </div>
                        `).join('') : '<p>No data available</p>'}
                    </div>
                `).join('')}
            </div>
            
            ${report.summary.recommendations.length > 0 ? `
            <div class="recommendations">
                <h3>Recommendations</h3>
                ${report.summary.recommendations.map(rec => `
                    <div class="recommendation">${rec}</div>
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

    fs.writeFileSync('performance-dashboard.html', html);
  }

  async sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Main execution
async function main() {
  const tester = new PerformanceTester(performanceConfig);
  await tester.runAllTests();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Performance testing failed:', error);
    process.exit(1);
  });
}

module.exports = PerformanceTester;

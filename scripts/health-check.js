const { execSync } = require('child_process');
const http = require('http');
const https = require('https');

/**
 * Health Check Script
 * Comprehensive health monitoring for all services
 */

const services = [
  {
    name: 'Frontend',
    url: 'http://localhost:3000',
    timeout: 5000,
    expectedStatus: 200
  },
  {
    name: 'Backend API',
    url: 'http://localhost:3001/api/health',
    timeout: 5000,
    expectedStatus: 200
  },
  {
    name: 'Hardhat Node',
    url: 'http://localhost:8545',
    timeout: 5000,
    expectedStatus: 200
  }
];

const healthChecks = {
  system: [],
  services: [],
  blockchain: [],
  database: [],
  overall: 'healthy'
};

async function checkService(service) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const client = service.url.startsWith('https') ? https : http;
    
    const req = client.get(service.url, { timeout: service.timeout }, (res) => {
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      resolve({
        name: service.name,
        status: res.statusCode === service.expectedStatus ? 'healthy' : 'unhealthy',
        responseTime,
        statusCode: res.statusCode,
        timestamp: new Date().toISOString()
      });
    });

    req.on('error', (error) => {
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      resolve({
        name: service.name,
        status: 'unhealthy',
        responseTime,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        name: service.name,
        status: 'unhealthy',
        responseTime: service.timeout,
        error: 'Timeout',
        timestamp: new Date().toISOString()
      });
    });
  });
}

async function checkSystemHealth() {
  console.log('🔍 Checking system health...\n');

  try {
    // Check Node.js version
    const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
    healthChecks.system.push({
      name: 'Node.js',
      status: 'healthy',
      version: nodeVersion,
      timestamp: new Date().toISOString()
    });

    // Check npm version
    const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
    healthChecks.system.push({
      name: 'npm',
      status: 'healthy',
      version: npmVersion,
      timestamp: new Date().toISOString()
    });

    // Check available memory
    const memUsage = process.memoryUsage();
    const memUsageMB = {
      rss: Math.round(memUsage.rss / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024)
    };

    healthChecks.system.push({
      name: 'Memory Usage',
      status: memUsageMB.heapUsed < 1000 ? 'healthy' : 'warning',
      usage: memUsageMB,
      timestamp: new Date().toISOString()
    });

    // Check disk space
    try {
      const diskUsage = execSync('df -h /', { encoding: 'utf8' });
      healthChecks.system.push({
        name: 'Disk Space',
        status: 'healthy',
        usage: diskUsage.split('\n')[1],
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      healthChecks.system.push({
        name: 'Disk Space',
        status: 'unknown',
        error: 'Unable to check disk space',
        timestamp: new Date().toISOString()
      });
    }

    console.log('✅ System health checks completed');

  } catch (error) {
    console.error('❌ System health check failed:', error.message);
    healthChecks.overall = 'unhealthy';
  }
}

async function checkServices() {
  console.log('🔍 Checking services...\n');

  for (const service of services) {
    console.log(`Checking ${service.name}...`);
    const result = await checkService(service);
    healthChecks.services.push(result);
    
    if (result.status === 'healthy') {
      console.log(`✅ ${service.name}: ${result.responseTime}ms`);
    } else {
      console.log(`❌ ${service.name}: ${result.error || 'Unhealthy'}`);
      healthChecks.overall = 'unhealthy';
    }
  }
}

async function checkBlockchain() {
  console.log('🔍 Checking blockchain connection...\n');

  try {
    // Check if Hardhat is running
    const hardhatCheck = await checkService({
      name: 'Hardhat Node',
      url: 'http://localhost:8545',
      timeout: 5000,
      expectedStatus: 200
    });

    healthChecks.blockchain.push(hardhatCheck);

    if (hardhatCheck.status === 'healthy') {
      console.log('✅ Blockchain connection healthy');
    } else {
      console.log('❌ Blockchain connection failed');
      healthChecks.overall = 'unhealthy';
    }

  } catch (error) {
    console.error('❌ Blockchain check failed:', error.message);
    healthChecks.blockchain.push({
      name: 'Blockchain',
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
    healthChecks.overall = 'unhealthy';
  }
}

async function checkDatabase() {
  console.log('🔍 Checking database connections...\n');

  // Check MongoDB (if running)
  try {
    const mongoCheck = await checkService({
      name: 'MongoDB',
      url: 'http://localhost:27017',
      timeout: 3000,
      expectedStatus: 200
    });
    healthChecks.database.push(mongoCheck);
  } catch (error) {
    healthChecks.database.push({
      name: 'MongoDB',
      status: 'unknown',
      error: 'Not running or not accessible',
      timestamp: new Date().toISOString()
    });
  }

  // Check Redis (if running)
  try {
    const redisCheck = await checkService({
      name: 'Redis',
      url: 'http://localhost:6379',
      timeout: 3000,
      expectedStatus: 200
    });
    healthChecks.database.push(redisCheck);
  } catch (error) {
    healthChecks.database.push({
      name: 'Redis',
      status: 'unknown',
      error: 'Not running or not accessible',
      timestamp: new Date().toISOString()
    });
  }

  console.log('✅ Database checks completed');
}

async function generateReport() {
  console.log('\n📊 Health Check Report');
  console.log('=====================');

  // System health
  console.log('\n🖥️ System Health:');
  healthChecks.system.forEach(check => {
    const status = check.status === 'healthy' ? '✅' : '⚠️';
    console.log(`${status} ${check.name}: ${check.version || check.usage || 'OK'}`);
  });

  // Services health
  console.log('\n🌐 Services Health:');
  healthChecks.services.forEach(check => {
    const status = check.status === 'healthy' ? '✅' : '❌';
    const responseTime = check.responseTime ? ` (${check.responseTime}ms)` : '';
    console.log(`${status} ${check.name}: ${check.status}${responseTime}`);
  });

  // Blockchain health
  console.log('\n⛓️ Blockchain Health:');
  healthChecks.blockchain.forEach(check => {
    const status = check.status === 'healthy' ? '✅' : '❌';
    console.log(`${status} ${check.name}: ${check.status}`);
  });

  // Database health
  console.log('\n🗄️ Database Health:');
  healthChecks.database.forEach(check => {
    const status = check.status === 'healthy' ? '✅' : check.status === 'unknown' ? '⚠️' : '❌';
    console.log(`${status} ${check.name}: ${check.status}`);
  });

  // Overall status
  console.log(`\n🎯 Overall Status: ${healthChecks.overall === 'healthy' ? '✅ Healthy' : '❌ Unhealthy'}`);

  // Save report
  const reportPath = 'health-report.json';
  require('fs').writeFileSync(reportPath, JSON.stringify(healthChecks, null, 2));
  console.log(`\n💾 Health report saved to: ${reportPath}`);

  return healthChecks.overall === 'healthy';
}

async function main() {
  console.log('🏥 Starting comprehensive health check...\n');

  await checkSystemHealth();
  await checkServices();
  await checkBlockchain();
  await checkDatabase();

  const isHealthy = await generateReport();

  if (isHealthy) {
    console.log('\n🎉 All systems are healthy!');
    process.exit(0);
  } else {
    console.log('\n⚠️ Some systems are unhealthy. Please check the report above.');
    process.exit(1);
  }
}

// Run health check
main().catch(error => {
  console.error('❌ Health check failed:', error);
  process.exit(1);
});

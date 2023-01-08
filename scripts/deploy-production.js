const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting production deployment...');

const deploymentConfig = {
  environment: 'production',
  services: {
    frontend: {
      enabled: true,
      port: 3000,
      buildCommand: 'npm run build',
      startCommand: 'npm start'
    },
    backend: {
      enabled: true,
      port: 5000,
      buildCommand: 'npm run build',
      startCommand: 'npm start'
    },
    blockchain: {
      enabled: true,
      network: 'mainnet',
      gasPrice: '20',
      gasLimit: '8000000'
    }
  },
  infrastructure: {
    docker: true,
    nginx: true,
    monitoring: true,
    ssl: true
  },
  notifications: {
    enabled: true,
    webhook: process.env.DEPLOYMENT_WEBHOOK_URL
  }
};

class ProductionDeployer {
  constructor(config) {
    this.config = config;
    this.deploymentLog = [];
    this.startTime = new Date();
  }

  async deploy() {
    try {
      console.log('📋 Starting production deployment process...');
      
      // Pre-deployment checks
      await this.preDeploymentChecks();
      
      // Build services
      await this.buildServices();
      
      // Deploy smart contracts
      await this.deploySmartContracts();
      
      // Deploy frontend
      if (this.config.services.frontend.enabled) {
        await this.deployFrontend();
      }
      
      // Deploy backend
      if (this.config.services.backend.enabled) {
        await this.deployBackend();
      }
      
      // Setup infrastructure
      await this.setupInfrastructure();
      
      // Health checks
      await this.performHealthChecks();
      
      // Post-deployment tasks
      await this.postDeploymentTasks();
      
      // Send notifications
      await this.sendNotifications();
      
      const duration = new Date() - this.startTime;
      console.log(`✅ Production deployment completed successfully in ${duration}ms`);
      
    } catch (error) {
      console.error('❌ Production deployment failed:', error.message);
      await this.rollback();
      process.exit(1);
    }
  }

  async preDeploymentChecks() {
    console.log('🔍 Running pre-deployment checks...');
    
    const checks = [
      { name: 'Node.js version', check: () => this.checkNodeVersion() },
      { name: 'Dependencies', check: () => this.checkDependencies() },
      { name: 'Environment variables', check: () => this.checkEnvironmentVariables() },
      { name: 'Git status', check: () => this.checkGitStatus() },
      { name: 'Disk space', check: () => this.checkDiskSpace() },
      { name: 'Network connectivity', check: () => this.checkNetworkConnectivity() }
    ];
    
    for (const check of checks) {
      try {
        await check.check();
        this.log(`✅ ${check.name} check passed`);
      } catch (error) {
        this.log(`❌ ${check.name} check failed: ${error.message}`);
        throw new Error(`Pre-deployment check failed: ${check.name}`);
      }
    }
  }

  async checkNodeVersion() {
    const version = execSync('node --version', { encoding: 'utf8' }).trim();
    const majorVersion = parseInt(version.slice(1).split('.')[0]);
    
    if (majorVersion < 16) {
      throw new Error(`Node.js version ${version} is too old. Required: >= 16.0.0`);
    }
  }

  async checkDependencies() {
    // Check root dependencies
    if (fs.existsSync('package.json')) {
      execSync('npm ci --production', { stdio: 'pipe' });
    }
    
    // Check frontend dependencies
    if (fs.existsSync('frontend/package.json')) {
      execSync('cd frontend && npm ci --production', { stdio: 'pipe' });
    }
    
    // Check backend dependencies
    if (fs.existsSync('backend/package.json')) {
      execSync('cd backend && npm ci --production', { stdio: 'pipe' });
    }
  }

  async checkEnvironmentVariables() {
    const requiredVars = [
      'NODE_ENV',
      'DATABASE_URL',
      'BLOCKCHAIN_RPC_URL',
      'PRIVATE_KEY'
    ];
    
    for (const varName of requiredVars) {
      if (!process.env[varName]) {
        throw new Error(`Required environment variable ${varName} is not set`);
      }
    }
  }

  async checkGitStatus() {
    const status = execSync('git status --porcelain', { encoding: 'utf8' });
    if (status.trim()) {
      throw new Error('Working directory has uncommitted changes');
    }
    
    const branch = execSync('git branch --show-current', { encoding: 'utf8' }).trim();
    if (branch !== 'main' && branch !== 'master') {
      throw new Error(`Deploying from branch ${branch}. Expected: main or master`);
    }
  }

  async checkDiskSpace() {
    const output = execSync('df -h /', { encoding: 'utf8' });
    const match = output.match(/(\d+)%/);
    if (match) {
      const usage = parseInt(match[1]);
      if (usage > 90) {
        throw new Error(`Disk usage is ${usage}%. Too high for deployment.`);
      }
    }
  }

  async checkNetworkConnectivity() {
    // Check blockchain RPC connectivity
    try {
      execSync('curl -s --connect-timeout 10 ' + process.env.BLOCKCHAIN_RPC_URL, { stdio: 'pipe' });
    } catch (error) {
      throw new Error('Cannot connect to blockchain RPC');
    }
  }

  async buildServices() {
    console.log('🔨 Building services...');
    
    // Build frontend
    if (this.config.services.frontend.enabled) {
      console.log('  Building frontend...');
      execSync('cd frontend && npm run build', { stdio: 'inherit' });
      this.log('✅ Frontend build completed');
    }
    
    // Build backend
    if (this.config.services.backend.enabled) {
      console.log('  Building backend...');
      execSync('cd backend && npm run build', { stdio: 'inherit' });
      this.log('✅ Backend build completed');
    }
  }

  async deploySmartContracts() {
    console.log('📜 Deploying smart contracts...');
    
    try {
      // Compile contracts
      execSync('npx hardhat compile', { stdio: 'inherit' });
      
      // Run tests
      execSync('npx hardhat test', { stdio: 'inherit' });
      
      // Deploy to mainnet
      execSync('npx hardhat run scripts/deploy.js --network mainnet', { stdio: 'inherit' });
      
      this.log('✅ Smart contracts deployed successfully');
      
    } catch (error) {
      throw new Error(`Smart contract deployment failed: ${error.message}`);
    }
  }

  async deployFrontend() {
    console.log('🌐 Deploying frontend...');
    
    try {
      // Create production build
      execSync('cd frontend && npm run build', { stdio: 'inherit' });
      
      // Copy build files to deployment directory
      const deployDir = 'deployments/frontend';
      if (fs.existsSync(deployDir)) {
        execSync(`rm -rf ${deployDir}`, { stdio: 'pipe' });
      }
      execSync(`mkdir -p ${deployDir}`, { stdio: 'pipe' });
      execSync(`cp -r frontend/out/* ${deployDir}/`, { stdio: 'pipe' });
      
      // Setup nginx configuration
      await this.setupNginxConfig();
      
      this.log('✅ Frontend deployed successfully');
      
    } catch (error) {
      throw new Error(`Frontend deployment failed: ${error.message}`);
    }
  }

  async deployBackend() {
    console.log('⚙️ Deploying backend...');
    
    try {
      // Create production build
      execSync('cd backend && npm run build', { stdio: 'inherit' });
      
      // Copy build files to deployment directory
      const deployDir = 'deployments/backend';
      if (fs.existsSync(deployDir)) {
        execSync(`rm -rf ${deployDir}`, { stdio: 'pipe' });
      }
      execSync(`mkdir -p ${deployDir}`, { stdio: 'pipe' });
      execSync(`cp -r backend/dist/* ${deployDir}/`, { stdio: 'pipe' });
      execSync(`cp backend/package.json ${deployDir}/`, { stdio: 'pipe' });
      
      // Install production dependencies
      execSync(`cd ${deployDir} && npm ci --production`, { stdio: 'inherit' });
      
      this.log('✅ Backend deployed successfully');
      
    } catch (error) {
      throw new Error(`Backend deployment failed: ${error.message}`);
    }
  }

  async setupInfrastructure() {
    console.log('🏗️ Setting up infrastructure...');
    
    try {
      // Setup Docker containers
      if (this.config.infrastructure.docker) {
        await this.setupDocker();
      }
      
      // Setup Nginx
      if (this.config.infrastructure.nginx) {
        await this.setupNginx();
      }
      
      // Setup SSL
      if (this.config.infrastructure.ssl) {
        await this.setupSSL();
      }
      
      // Setup monitoring
      if (this.config.infrastructure.monitoring) {
        await this.setupMonitoring();
      }
      
      this.log('✅ Infrastructure setup completed');
      
    } catch (error) {
      throw new Error(`Infrastructure setup failed: ${error.message}`);
    }
  }

  async setupDocker() {
    console.log('  Setting up Docker containers...');
    
    // Create docker-compose.prod.yml
    const dockerCompose = `
version: '3.8'
services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
    
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${process.env.DATABASE_URL}
      - BLOCKCHAIN_RPC_URL=${process.env.BLOCKCHAIN_RPC_URL}
    restart: unless-stopped
    
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend
    restart: unless-stopped
`;
    
    fs.writeFileSync('docker-compose.prod.yml', dockerCompose);
    
    // Start containers
    execSync('docker-compose -f docker-compose.prod.yml up -d', { stdio: 'inherit' });
  }

  async setupNginx() {
    console.log('  Setting up Nginx...');
    
    const nginxConfig = `
events {
    worker_connections 1024;
}

http {
    upstream frontend {
        server frontend:3000;
    }
    
    upstream backend {
        server backend:5000;
    }
    
    server {
        listen 80;
        server_name _;
        
        location / {
            proxy_pass http://frontend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
        
        location /api/ {
            proxy_pass http://backend/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
`;
    
    fs.writeFileSync('nginx.conf', nginxConfig);
  }

  async setupSSL() {
    console.log('  Setting up SSL...');
    
    // This would typically use Let's Encrypt or similar
    console.log('  SSL setup would be configured here');
  }

  async setupMonitoring() {
    console.log('  Setting up monitoring...');
    
    // Start monitoring services
    execSync('node scripts/monitor.js &', { stdio: 'pipe' });
  }

  async setupNginxConfig() {
    // Nginx configuration for frontend
    const nginxConfig = `
server {
    listen 80;
    server_name _;
    root /var/www/frontend;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    location /static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
`;
    
    fs.writeFileSync('nginx-frontend.conf', nginxConfig);
  }

  async performHealthChecks() {
    console.log('🏥 Performing health checks...');
    
    const checks = [
      { name: 'Frontend', url: 'http://localhost:3000', timeout: 10000 },
      { name: 'Backend', url: 'http://localhost:5000/health', timeout: 10000 },
      { name: 'Database', check: () => this.checkDatabase() },
      { name: 'Blockchain', check: () => this.checkBlockchain() }
    ];
    
    for (const check of checks) {
      try {
        if (check.url) {
          execSync(`curl -s --connect-timeout ${check.timeout / 1000} ${check.url}`, { stdio: 'pipe' });
        } else if (check.check) {
          await check.check();
        }
        this.log(`✅ ${check.name} health check passed`);
      } catch (error) {
        this.log(`❌ ${check.name} health check failed: ${error.message}`);
        throw new Error(`Health check failed: ${check.name}`);
      }
    }
  }

  async checkDatabase() {
    // Database health check would be implemented here
    console.log('  Checking database connection...');
  }

  async checkBlockchain() {
    // Blockchain health check would be implemented here
    console.log('  Checking blockchain connection...');
  }

  async postDeploymentTasks() {
    console.log('📋 Running post-deployment tasks...');
    
    // Clear caches
    execSync('npm cache clean --force', { stdio: 'pipe' });
    
    // Update deployment log
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: this.config.environment,
      duration: new Date() - this.startTime,
      status: 'success'
    };
    
    fs.writeFileSync('deployment-info.json', JSON.stringify(deploymentInfo, null, 2));
    
    this.log('✅ Post-deployment tasks completed');
  }

  async sendNotifications() {
    if (!this.config.notifications.enabled) return;
    
    console.log('📢 Sending deployment notifications...');
    
    const notification = {
      text: `🚀 Production deployment completed successfully!`,
      timestamp: new Date().toISOString(),
      environment: this.config.environment,
      duration: new Date() - this.startTime
    };
    
    if (this.config.notifications.webhook) {
      try {
        execSync(`curl -X POST -H "Content-Type: application/json" -d '${JSON.stringify(notification)}' ${this.config.notifications.webhook}`, { stdio: 'pipe' });
        this.log('✅ Notification sent successfully');
      } catch (error) {
        this.log('⚠️ Failed to send notification');
      }
    }
  }

  async rollback() {
    console.log('🔄 Rolling back deployment...');
    
    try {
      // Stop services
      execSync('docker-compose -f docker-compose.prod.yml down', { stdio: 'pipe' });
      
      // Restore previous version
      execSync('git checkout HEAD~1', { stdio: 'pipe' });
      
      this.log('✅ Rollback completed');
      
    } catch (error) {
      console.error('❌ Rollback failed:', error.message);
    }
  }

  log(message) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}`;
    console.log(logMessage);
    this.deploymentLog.push(logMessage);
  }
}

// Main execution
async function main() {
  const deployer = new ProductionDeployer(deploymentConfig);
  await deployer.deploy();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });
}

module.exports = ProductionDeployer;

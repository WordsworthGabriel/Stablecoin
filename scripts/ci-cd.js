const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting CI/CD pipeline...');

const ciCdConfig = {
  stages: {
    build: {
      enabled: true,
      parallel: true,
      steps: ['install', 'compile', 'test', 'lint', 'security-scan']
    },
    test: {
      enabled: true,
      parallel: true,
      steps: ['unit-tests', 'integration-tests', 'e2e-tests', 'performance-tests']
    },
    deploy: {
      enabled: true,
      environments: ['staging', 'production'],
      steps: ['build-docker', 'push-registry', 'deploy-k8s', 'health-check']
    }
  },
  environments: {
    staging: {
      url: 'https://staging.stablecoin.com',
      branch: 'develop',
      autoDeploy: true
    },
    production: {
      url: 'https://stablecoin.com',
      branch: 'main',
      autoDeploy: false,
      requiresApproval: true
    }
  },
  notifications: {
    enabled: true,
    channels: ['slack', 'email', 'webhook'],
    events: ['success', 'failure', 'deployment']
  }
};

class CICDPipeline {
  constructor(config) {
    this.config = config;
    this.pipelineResults = {};
    this.startTime = new Date();
  }

  async runPipeline() {
    try {
      console.log('🚀 Starting CI/CD pipeline...');
      
      // Build stage
      if (this.config.stages.build.enabled) {
        await this.runBuildStage();
      }
      
      // Test stage
      if (this.config.stages.test.enabled) {
        await this.runTestStage();
      }
      
      // Deploy stage
      if (this.config.stages.deploy.enabled) {
        await this.runDeployStage();
      }
      
      // Generate pipeline report
      await this.generatePipelineReport();
      
      const duration = new Date() - this.startTime;
      console.log(`✅ CI/CD pipeline completed in ${duration}ms`);
      
    } catch (error) {
      console.error('❌ CI/CD pipeline failed:', error.message);
      await this.handlePipelineFailure(error);
      throw error;
    }
  }

  async runBuildStage() {
    console.log('🔨 Running build stage...');
    
    const results = {
      stage: 'build',
      steps: [],
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Install dependencies
      if (this.config.stages.build.steps.includes('install')) {
        await this.runInstallStep(results);
      }
      
      // Compile contracts
      if (this.config.stages.build.steps.includes('compile')) {
        await this.runCompileStep(results);
      }
      
      // Run tests
      if (this.config.stages.build.steps.includes('test')) {
        await this.runTestStep(results);
      }
      
      // Run linting
      if (this.config.stages.build.steps.includes('lint')) {
        await this.runLintStep(results);
      }
      
      // Run security scan
      if (this.config.stages.build.steps.includes('security-scan')) {
        await this.runSecurityScanStep(results);
      }
      
      results.status = 'success';
      results.endTime = new Date().toISOString();
      this.pipelineResults.build = results;
      
      console.log('✅ Build stage completed');
      
    } catch (error) {
      console.error('❌ Build stage failed:', error.message);
      results.status = 'failed';
      results.error = error.message;
      results.endTime = new Date().toISOString();
      this.pipelineResults.build = results;
      throw error;
    }
  }

  async runInstallStep(results) {
    console.log('  📦 Installing dependencies...');
    
    const step = {
      name: 'install',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Install root dependencies
      execSync('npm ci', { stdio: 'pipe' });
      
      // Install frontend dependencies
      if (fs.existsSync('frontend/package.json')) {
        execSync('cd frontend && npm ci', { stdio: 'pipe' });
      }
      
      // Install backend dependencies
      if (fs.existsSync('backend/package.json')) {
        execSync('cd backend && npm ci', { stdio: 'pipe' });
      }
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Dependencies installed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runCompileStep(results) {
    console.log('  🔨 Compiling contracts...');
    
    const step = {
      name: 'compile',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Compile smart contracts
      execSync('npx hardhat compile', { stdio: 'pipe' });
      
      // Build frontend
      if (fs.existsSync('frontend/package.json')) {
        execSync('cd frontend && npm run build', { stdio: 'pipe' });
      }
      
      // Build backend
      if (fs.existsSync('backend/package.json')) {
        execSync('cd backend && npm run build', { stdio: 'pipe' });
      }
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Compilation completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runTestStep(results) {
    console.log('  🧪 Running tests...');
    
    const step = {
      name: 'test',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run smart contract tests
      execSync('npx hardhat test', { stdio: 'pipe' });
      
      // Run frontend tests
      if (fs.existsSync('frontend/package.json')) {
        execSync('cd frontend && npm test', { stdio: 'pipe' });
      }
      
      // Run backend tests
      if (fs.existsSync('backend/package.json')) {
        execSync('cd backend && npm test', { stdio: 'pipe' });
      }
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Tests completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runLintStep(results) {
    console.log('  🔍 Running linting...');
    
    const step = {
      name: 'lint',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run ESLint
      execSync('npx eslint . --ext .js,.jsx,.ts,.tsx', { stdio: 'pipe' });
      
      // Run Prettier
      execSync('npx prettier --check .', { stdio: 'pipe' });
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Linting completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runSecurityScanStep(results) {
    console.log('  🔒 Running security scan...');
    
    const step = {
      name: 'security-scan',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run npm audit
      execSync('npm audit --audit-level moderate', { stdio: 'pipe' });
      
      // Run security scan script
      execSync('node scripts/security-scan.js', { stdio: 'pipe' });
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Security scan completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runTestStage() {
    console.log('🧪 Running test stage...');
    
    const results = {
      stage: 'test',
      steps: [],
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Unit tests
      if (this.config.stages.test.steps.includes('unit-tests')) {
        await this.runUnitTests(results);
      }
      
      // Integration tests
      if (this.config.stages.test.steps.includes('integration-tests')) {
        await this.runIntegrationTests(results);
      }
      
      // E2E tests
      if (this.config.stages.test.steps.includes('e2e-tests')) {
        await this.runE2ETests(results);
      }
      
      // Performance tests
      if (this.config.stages.test.steps.includes('performance-tests')) {
        await this.runPerformanceTests(results);
      }
      
      results.status = 'success';
      results.endTime = new Date().toISOString();
      this.pipelineResults.test = results;
      
      console.log('✅ Test stage completed');
      
    } catch (error) {
      console.error('❌ Test stage failed:', error.message);
      results.status = 'failed';
      results.error = error.message;
      results.endTime = new Date().toISOString();
      this.pipelineResults.test = results;
      throw error;
    }
  }

  async runUnitTests(results) {
    console.log('  🧪 Running unit tests...');
    
    const step = {
      name: 'unit-tests',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run smart contract unit tests
      execSync('npx hardhat test test/unit/', { stdio: 'pipe' });
      
      // Run frontend unit tests
      if (fs.existsSync('frontend/package.json')) {
        execSync('cd frontend && npm run test:unit', { stdio: 'pipe' });
      }
      
      // Run backend unit tests
      if (fs.existsSync('backend/package.json')) {
        execSync('cd backend && npm run test:unit', { stdio: 'pipe' });
      }
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Unit tests completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runIntegrationTests(results) {
    console.log('  🔗 Running integration tests...');
    
    const step = {
      name: 'integration-tests',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run smart contract integration tests
      execSync('npx hardhat test test/integration/', { stdio: 'pipe' });
      
      // Run API integration tests
      if (fs.existsSync('backend/package.json')) {
        execSync('cd backend && npm run test:integration', { stdio: 'pipe' });
      }
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Integration tests completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runE2ETests(results) {
    console.log('  🌐 Running E2E tests...');
    
    const step = {
      name: 'e2e-tests',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run E2E tests
      if (fs.existsSync('frontend/package.json')) {
        execSync('cd frontend && npm run test:e2e', { stdio: 'pipe' });
      }
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ E2E tests completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runPerformanceTests(results) {
    console.log('  ⚡ Running performance tests...');
    
    const step = {
      name: 'performance-tests',
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Run performance tests
      execSync('node scripts/performance-test.js', { stdio: 'pipe' });
      
      step.status = 'success';
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      
      console.log('  ✅ Performance tests completed');
      
    } catch (error) {
      step.status = 'failed';
      step.error = error.message;
      step.endTime = new Date().toISOString();
      results.steps.push(step);
      throw error;
    }
  }

  async runDeployStage() {
    console.log('🚀 Running deploy stage...');
    
    const results = {
      stage: 'deploy',
      environments: {},
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Deploy to staging
      if (this.config.environments.staging.autoDeploy) {
        await this.deployToEnvironment('staging', results);
      }
      
      // Deploy to production (if approved)
      if (this.config.environments.production.autoDeploy || this.shouldDeployToProduction()) {
        await this.deployToEnvironment('production', results);
      }
      
      results.status = 'success';
      results.endTime = new Date().toISOString();
      this.pipelineResults.deploy = results;
      
      console.log('✅ Deploy stage completed');
      
    } catch (error) {
      console.error('❌ Deploy stage failed:', error.message);
      results.status = 'failed';
      results.error = error.message;
      results.endTime = new Date().toISOString();
      this.pipelineResults.deploy = results;
      throw error;
    }
  }

  async deployToEnvironment(environment, results) {
    console.log(`  🚀 Deploying to ${environment}...`);
    
    const envResults = {
      environment,
      status: 'running',
      startTime: new Date().toISOString()
    };
    
    try {
      // Build Docker images
      if (this.config.stages.deploy.steps.includes('build-docker')) {
        await this.buildDockerImages(envResults);
      }
      
      // Push to registry
      if (this.config.stages.deploy.steps.includes('push-registry')) {
        await this.pushToRegistry(envResults);
      }
      
      // Deploy to Kubernetes
      if (this.config.stages.deploy.steps.includes('deploy-k8s')) {
        await this.deployToKubernetes(envResults);
      }
      
      // Health check
      if (this.config.stages.deploy.steps.includes('health-check')) {
        await this.runHealthCheck(envResults);
      }
      
      envResults.status = 'success';
      envResults.endTime = new Date().toISOString();
      results.environments[environment] = envResults;
      
      console.log(`  ✅ Deployed to ${environment}`);
      
    } catch (error) {
      console.error(`  ❌ Deployment to ${environment} failed:`, error.message);
      envResults.status = 'failed';
      envResults.error = error.message;
      envResults.endTime = new Date().toISOString();
      results.environments[environment] = envResults;
      throw error;
    }
  }

  async buildDockerImages(envResults) {
    console.log('    🐳 Building Docker images...');
    
    // Build frontend image
    if (fs.existsSync('frontend/Dockerfile')) {
      execSync('docker build -t stablecoin-frontend:latest frontend/', { stdio: 'pipe' });
    }
    
    // Build backend image
    if (fs.existsSync('backend/Dockerfile')) {
      execSync('docker build -t stablecoin-backend:latest backend/', { stdio: 'pipe' });
    }
    
    console.log('    ✅ Docker images built');
  }

  async pushToRegistry(envResults) {
    console.log('    📤 Pushing to registry...');
    
    // Push images to registry
    execSync('docker push stablecoin-frontend:latest', { stdio: 'pipe' });
    execSync('docker push stablecoin-backend:latest', { stdio: 'pipe' });
    
    console.log('    ✅ Images pushed to registry');
  }

  async deployToKubernetes(envResults) {
    console.log('    ☸️ Deploying to Kubernetes...');
    
    // Apply Kubernetes manifests
    if (fs.existsSync('k8s/')) {
      execSync('kubectl apply -f k8s/', { stdio: 'pipe' });
    }
    
    console.log('    ✅ Deployed to Kubernetes');
  }

  async runHealthCheck(envResults) {
    console.log('    🏥 Running health check...');
    
    // Run health check script
    execSync('node scripts/health-check.js', { stdio: 'pipe' });
    
    console.log('    ✅ Health check passed');
  }

  shouldDeployToProduction() {
    // Check if production deployment should proceed
    // This would typically check for approvals, branch conditions, etc.
    return false; // For now, don't auto-deploy to production
  }

  async handlePipelineFailure(error) {
    console.log('🚨 Handling pipeline failure...');
    
    // Send notifications
    if (this.config.notifications.enabled) {
      await this.sendNotifications('failure', error.message);
    }
    
    // Rollback if needed
    await this.rollbackDeployment();
  }

  async sendNotifications(event, message) {
    console.log(`📢 Sending ${event} notification...`);
    
    const notification = {
      event,
      message,
      timestamp: new Date().toISOString(),
      pipeline: 'stablecoin-ci-cd'
    };
    
    // Send to Slack
    if (this.config.notifications.channels.includes('slack')) {
      await this.sendSlackNotification(notification);
    }
    
    // Send email
    if (this.config.notifications.channels.includes('email')) {
      await this.sendEmailNotification(notification);
    }
    
    // Send webhook
    if (this.config.notifications.channels.includes('webhook')) {
      await this.sendWebhookNotification(notification);
    }
  }

  async sendSlackNotification(notification) {
    try {
      const webhookUrl = process.env.SLACK_WEBHOOK_URL;
      if (webhookUrl) {
        execSync(`curl -X POST -H 'Content-type: application/json' --data '${JSON.stringify(notification)}' ${webhookUrl}`, { stdio: 'pipe' });
      }
    } catch (error) {
      console.warn('⚠️ Slack notification failed:', error.message);
    }
  }

  async sendEmailNotification(notification) {
    try {
      // This would typically use an email service
      console.log('📧 Email notification would be sent here');
    } catch (error) {
      console.warn('⚠️ Email notification failed:', error.message);
    }
  }

  async sendWebhookNotification(notification) {
    try {
      const webhookUrl = process.env.WEBHOOK_URL;
      if (webhookUrl) {
        execSync(`curl -X POST -H 'Content-type: application/json' --data '${JSON.stringify(notification)}' ${webhookUrl}`, { stdio: 'pipe' });
      }
    } catch (error) {
      console.warn('⚠️ Webhook notification failed:', error.message);
    }
  }

  async rollbackDeployment() {
    console.log('🔄 Rolling back deployment...');
    
    try {
      // Rollback Kubernetes deployment
      execSync('kubectl rollout undo deployment/stablecoin-frontend', { stdio: 'pipe' });
      execSync('kubectl rollout undo deployment/stablecoin-backend', { stdio: 'pipe' });
      
      console.log('✅ Rollback completed');
      
    } catch (error) {
      console.error('❌ Rollback failed:', error.message);
    }
  }

  async generatePipelineReport() {
    console.log('📊 Generating pipeline report...');
    
    try {
      const report = {
        timestamp: new Date().toISOString(),
        duration: new Date() - this.startTime,
        config: this.config,
        results: this.pipelineResults,
        summary: this.generateSummary()
      };
      
      // Save JSON report
      fs.writeFileSync('pipeline-report.json', JSON.stringify(report, null, 2));
      
      // Generate HTML report
      this.generateHTMLReport(report);
      
      console.log('✅ Pipeline report generated');
      
    } catch (error) {
      console.error('❌ Pipeline report generation failed:', error.message);
    }
  }

  generateSummary() {
    const summary = {
      overallStatus: 'success',
      totalStages: Object.keys(this.pipelineResults).length,
      successfulStages: 0,
      failedStages: 0,
      totalSteps: 0,
      successfulSteps: 0,
      failedSteps: 0,
      duration: new Date() - this.startTime
    };
    
    for (const [stageName, stageResults] of Object.entries(this.pipelineResults)) {
      if (stageResults.status === 'success') {
        summary.successfulStages++;
      } else if (stageResults.status === 'failed') {
        summary.failedStages++;
        summary.overallStatus = 'failed';
      }
      
      if (stageResults.steps) {
        summary.totalSteps += stageResults.steps.length;
        summary.successfulSteps += stageResults.steps.filter(step => step.status === 'success').length;
        summary.failedSteps += stageResults.steps.filter(step => step.status === 'failed').length;
      }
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
    <title>Stablecoin Protocol - CI/CD Pipeline Report</title>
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
        .status-section {
            text-align: center;
            margin-bottom: 40px;
        }
        .status-circle {
            width: 150px;
            height: 150px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            color: white;
            font-size: 3em;
            font-weight: 600;
        }
        .status-circle.success {
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
        }
        .status-circle.failed {
            background: linear-gradient(135deg, #dc3545 0%, #e83e8c 100%);
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stat-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            border-left: 4px solid #667eea;
        }
        .stat-card h3 {
            margin: 0 0 10px 0;
            color: #333;
        }
        .stat-value {
            font-size: 2em;
            font-weight: 600;
            color: #667eea;
        }
        .stage-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stage-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #28a745;
        }
        .stage-card.failed {
            border-left-color: #dc3545;
        }
        .stage-card h3 {
            margin: 0 0 15px 0;
            color: #333;
        }
        .step {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            padding: 5px 0;
            border-bottom: 1px solid #e9ecef;
        }
        .step:last-child {
            border-bottom: none;
        }
        .step-name {
            font-weight: 500;
            color: #666;
        }
        .step-status {
            font-weight: 600;
            color: #28a745;
        }
        .step-status.failed {
            color: #dc3545;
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
            <p>CI/CD Pipeline Report - ${report.timestamp}</p>
        </div>
        
        <div class="content">
            <div class="status-section">
                <div class="status-circle ${report.summary.overallStatus}">${report.summary.overallStatus.toUpperCase()}</div>
                <h2>Pipeline Status</h2>
                <p>Duration: ${Math.round(report.summary.duration / 1000)}s</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Total Stages</h3>
                    <div class="stat-value">${report.summary.totalStages}</div>
                </div>
                <div class="stat-card">
                    <h3>Successful</h3>
                    <div class="stat-value">${report.summary.successfulStages}</div>
                </div>
                <div class="stat-card">
                    <h3>Failed</h3>
                    <div class="stat-value">${report.summary.failedStages}</div>
                </div>
                <div class="stat-card">
                    <h3>Total Steps</h3>
                    <div class="stat-value">${report.summary.totalSteps}</div>
                </div>
                <div class="stat-card">
                    <h3>Successful Steps</h3>
                    <div class="stat-value">${report.summary.successfulSteps}</div>
                </div>
                <div class="stat-card">
                    <h3>Failed Steps</h3>
                    <div class="stat-value">${report.summary.failedSteps}</div>
                </div>
            </div>
            
            <div class="stage-grid">
                ${Object.entries(report.results).map(([stageName, stageResults]) => `
                    <div class="stage-card ${stageResults.status}">
                        <h3>${stageName.charAt(0).toUpperCase() + stageName.slice(1)} Stage</h3>
                        <div class="step">
                            <span class="step-name">Status</span>
                            <span class="step-status ${stageResults.status}">${stageResults.status.toUpperCase()}</span>
                        </div>
                        ${stageResults.steps ? stageResults.steps.map(step => `
                            <div class="step">
                                <span class="step-name">${step.name}</span>
                                <span class="step-status ${step.status}">${step.status.toUpperCase()}</span>
                            </div>
                        `).join('') : ''}
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div class="footer">
            <p>Generated on ${new Date(report.timestamp).toLocaleString()}</p>
        </div>
    </div>
</body>
</html>`;

    fs.writeFileSync('pipeline-dashboard.html', html);
  }
}

// Main execution
async function main() {
  const pipeline = new CICDPipeline(ciCdConfig);
  await pipeline.runPipeline();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ CI/CD pipeline failed:', error);
    process.exit(1);
  });
}

module.exports = CICDPipeline;

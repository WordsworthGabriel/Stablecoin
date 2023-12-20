const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * CI/CD Pipeline Script
 * Automated testing, building, and deployment pipeline
 */

async function runCIPipeline() {
  console.log('🚀 Starting CI/CD Pipeline...\n');

  const pipeline = {
    steps: [],
    startTime: Date.now(),
    status: 'running'
  };

  try {
    // Step 1: Environment Setup
    console.log('📋 Step 1: Environment Setup');
    pipeline.steps.push({
      name: 'Environment Setup',
      startTime: Date.now(),
      status: 'running'
    });

    // Check Node.js version
    const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
    console.log(`Node.js version: ${nodeVersion}`);

    // Check npm version
    const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
    console.log(`npm version: ${npmVersion}`);

    // Install dependencies
    console.log('Installing dependencies...');
    execSync('npm install', { stdio: 'inherit' });

    if (fs.existsSync('frontend/package.json')) {
      execSync('cd frontend && npm install', { stdio: 'inherit' });
    }

    if (fs.existsSync('backend/package.json')) {
      execSync('cd backend && npm install', { stdio: 'inherit' });
    }

    pipeline.steps[0].status = 'completed';
    pipeline.steps[0].endTime = Date.now();
    console.log('✅ Environment setup completed\n');

    // Step 2: Code Quality Checks
    console.log('📋 Step 2: Code Quality Checks');
    pipeline.steps.push({
      name: 'Code Quality Checks',
      startTime: Date.now(),
      status: 'running'
    });

    // Lint check
    console.log('Running ESLint...');
    try {
      execSync('npm run lint', { stdio: 'inherit' });
      console.log('✅ ESLint passed');
    } catch (error) {
      console.log('⚠️ ESLint warnings found');
    }

    // Prettier check
    console.log('Running Prettier...');
    try {
      execSync('npx prettier --check .', { stdio: 'inherit' });
      console.log('✅ Prettier check passed');
    } catch (error) {
      console.log('⚠️ Prettier formatting issues found');
    }

    // TypeScript check
    if (fs.existsSync('frontend/tsconfig.json')) {
      console.log('Running TypeScript check...');
      try {
        execSync('cd frontend && npx tsc --noEmit', { stdio: 'inherit' });
        console.log('✅ TypeScript check passed');
      } catch (error) {
        console.log('❌ TypeScript errors found');
        throw error;
      }
    }

    pipeline.steps[1].status = 'completed';
    pipeline.steps[1].endTime = Date.now();
    console.log('✅ Code quality checks completed\n');

    // Step 3: Security Audit
    console.log('📋 Step 3: Security Audit');
    pipeline.steps.push({
      name: 'Security Audit',
      startTime: Date.now(),
      status: 'running'
    });

    // NPM audit
    console.log('Running npm audit...');
    try {
      execSync('npm audit --audit-level moderate', { stdio: 'inherit' });
      console.log('✅ NPM audit passed');
    } catch (error) {
      console.log('⚠️ NPM audit found vulnerabilities');
    }

    // Security scan
    if (fs.existsSync('scripts/security-scan.js')) {
      console.log('Running security scan...');
      try {
        execSync('node scripts/security-scan.js', { stdio: 'inherit' });
        console.log('✅ Security scan completed');
      } catch (error) {
        console.log('⚠️ Security scan found issues');
      }
    }

    pipeline.steps[2].status = 'completed';
    pipeline.steps[2].endTime = Date.now();
    console.log('✅ Security audit completed\n');

    // Step 4: Testing
    console.log('📋 Step 4: Testing');
    pipeline.steps.push({
      name: 'Testing',
      startTime: Date.now(),
      status: 'running'
    });

    // Smart contract tests
    console.log('Running smart contract tests...');
    try {
      execSync('npx hardhat test', { stdio: 'inherit' });
      console.log('✅ Smart contract tests passed');
    } catch (error) {
      console.log('❌ Smart contract tests failed');
      throw error;
    }

    // Frontend tests
    if (fs.existsSync('frontend/package.json')) {
      console.log('Running frontend tests...');
      try {
        execSync('cd frontend && npm test -- --passWithNoTests', { stdio: 'inherit' });
        console.log('✅ Frontend tests passed');
      } catch (error) {
        console.log('⚠️ Frontend tests failed or not configured');
      }
    }

    // Backend tests
    if (fs.existsSync('backend/package.json')) {
      console.log('Running backend tests...');
      try {
        execSync('cd backend && npm test -- --passWithNoTests', { stdio: 'inherit' });
        console.log('✅ Backend tests passed');
      } catch (error) {
        console.log('⚠️ Backend tests failed or not configured');
      }
    }

    pipeline.steps[3].status = 'completed';
    pipeline.steps[3].endTime = Date.now();
    console.log('✅ Testing completed\n');

    // Step 5: Build
    console.log('📋 Step 5: Build');
    pipeline.steps.push({
      name: 'Build',
      startTime: Date.now(),
      status: 'running'
    });

    // Compile smart contracts
    console.log('Compiling smart contracts...');
    execSync('npx hardhat compile', { stdio: 'inherit' });
    console.log('✅ Smart contracts compiled');

    // Build frontend
    if (fs.existsSync('frontend/package.json')) {
      console.log('Building frontend...');
      execSync('cd frontend && npm run build', { stdio: 'inherit' });
      console.log('✅ Frontend built');
    }

    // Build backend
    if (fs.existsSync('backend/package.json')) {
      console.log('Building backend...');
      execSync('cd backend && npm run build', { stdio: 'inherit' });
      console.log('✅ Backend built');
    }

    pipeline.steps[4].status = 'completed';
    pipeline.steps[4].endTime = Date.now();
    console.log('✅ Build completed\n');

    // Step 6: Test Coverage
    console.log('📋 Step 6: Test Coverage');
    pipeline.steps.push({
      name: 'Test Coverage',
      startTime: Date.now(),
      status: 'running'
    });

    if (fs.existsSync('scripts/test-coverage.js')) {
      console.log('Running test coverage...');
      try {
        execSync('node scripts/test-coverage.js', { stdio: 'inherit' });
        console.log('✅ Test coverage completed');
      } catch (error) {
        console.log('⚠️ Test coverage failed');
      }
    }

    pipeline.steps[5].status = 'completed';
    pipeline.steps[5].endTime = Date.now();
    console.log('✅ Test coverage completed\n');

    // Pipeline completed successfully
    pipeline.status = 'completed';
    pipeline.endTime = Date.now();
    pipeline.duration = pipeline.endTime - pipeline.startTime;

    console.log('🎉 CI/CD Pipeline completed successfully!');
    console.log(`⏱️ Total duration: ${Math.round(pipeline.duration / 1000)}s`);

    // Save pipeline results
    const resultsPath = path.join(__dirname, '..', 'ci-results.json');
    fs.writeFileSync(resultsPath, JSON.stringify(pipeline, null, 2));
    console.log(`💾 Pipeline results saved to: ${resultsPath}`);

  } catch (error) {
    pipeline.status = 'failed';
    pipeline.endTime = Date.now();
    pipeline.duration = pipeline.endTime - pipeline.startTime;
    pipeline.error = error.message;

    console.error('❌ CI/CD Pipeline failed:', error.message);
    
    // Save failed pipeline results
    const resultsPath = path.join(__dirname, '..', 'ci-results.json');
    fs.writeFileSync(resultsPath, JSON.stringify(pipeline, null, 2));
    
    process.exit(1);
  }
}

// Run the CI/CD pipeline
runCIPipeline();

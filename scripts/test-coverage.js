const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Test Coverage Script
 * Runs test coverage analysis and generates reports
 */

async function runTestCoverage() {
  console.log('🧪 Running test coverage analysis...\n');

  try {
    // Run Hardhat coverage
    console.log('Running Hardhat coverage...');
    execSync('npx hardhat coverage', { stdio: 'inherit' });

    // Check if coverage report exists
    const coveragePath = path.join(__dirname, '..', 'coverage');
    if (fs.existsSync(coveragePath)) {
      console.log('\n✅ Coverage report generated successfully!');
      console.log(`📊 Coverage report location: ${coveragePath}`);
      
      // Read and display coverage summary
      const coverageSummaryPath = path.join(coveragePath, 'coverage-summary.json');
      if (fs.existsSync(coverageSummaryPath)) {
        const coverageData = JSON.parse(fs.readFileSync(coverageSummaryPath, 'utf8'));
        console.log('\n📈 Coverage Summary:');
        console.log('==================');
        
        Object.entries(coverageData.total).forEach(([key, value]) => {
          if (key !== 'lines' && key !== 'statements' && key !== 'functions' && key !== 'branches') return;
          const percentage = value.pct;
          const status = percentage >= 80 ? '✅' : percentage >= 60 ? '⚠️' : '❌';
          console.log(`${status} ${key.charAt(0).toUpperCase() + key.slice(1)}: ${percentage}%`);
        });
      }
    } else {
      console.log('❌ Coverage report not found');
    }

    // Run frontend tests if they exist
    const frontendPath = path.join(__dirname, '..', 'frontend');
    if (fs.existsSync(path.join(frontendPath, 'package.json'))) {
      console.log('\n🧪 Running frontend tests...');
      try {
        execSync('cd frontend && npm test -- --coverage', { stdio: 'inherit' });
      } catch (error) {
        console.log('⚠️ Frontend tests failed or not configured');
      }
    }

    // Run backend tests if they exist
    const backendPath = path.join(__dirname, '..', 'backend');
    if (fs.existsSync(path.join(backendPath, 'package.json'))) {
      console.log('\n🧪 Running backend tests...');
      try {
        execSync('cd backend && npm test -- --coverage', { stdio: 'inherit' });
      } catch (error) {
        console.log('⚠️ Backend tests failed or not configured');
      }
    }

    console.log('\n🎉 Test coverage analysis completed!');

  } catch (error) {
    console.error('❌ Test coverage analysis failed:', error.message);
    process.exit(1);
  }
}

// Run the coverage analysis
runTestCoverage();

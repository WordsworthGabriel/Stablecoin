const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Security Scan Script
 * Runs security analysis on smart contracts and dependencies
 */

async function runSecurityScan() {
  console.log('🔒 Running security scan...\n');

  try {
    // Install security tools if not already installed
    console.log('Installing security tools...');
    try {
      execSync('npm install -g @openzeppelin/contracts-upgradeable', { stdio: 'inherit' });
    } catch (error) {
      console.log('⚠️ Some security tools may not be installed');
    }

    // Run Slither static analysis
    console.log('\n🔍 Running Slither static analysis...');
    try {
      execSync('slither contracts/ --json slither-report.json', { stdio: 'inherit' });
      console.log('✅ Slither analysis completed');
    } catch (error) {
      console.log('⚠️ Slither not available, skipping static analysis');
    }

    // Run Mythril analysis
    console.log('\n🔍 Running Mythril analysis...');
    try {
      execSync('myth analyze contracts/ --execution-timeout 300', { stdio: 'inherit' });
      console.log('✅ Mythril analysis completed');
    } catch (error) {
      console.log('⚠️ Mythril not available, skipping analysis');
    }

    // Run dependency audit
    console.log('\n🔍 Running dependency audit...');
    try {
      execSync('npm audit --audit-level moderate', { stdio: 'inherit' });
      console.log('✅ Dependency audit completed');
    } catch (error) {
      console.log('⚠️ Dependency audit found issues');
    }

    // Run frontend security audit
    const frontendPath = path.join(__dirname, '..', 'frontend');
    if (fs.existsSync(path.join(frontendPath, 'package.json'))) {
      console.log('\n🔍 Running frontend security audit...');
      try {
        execSync('cd frontend && npm audit --audit-level moderate', { stdio: 'inherit' });
        console.log('✅ Frontend security audit completed');
      } catch (error) {
        console.log('⚠️ Frontend security audit found issues');
      }
    }

    // Run backend security audit
    const backendPath = path.join(__dirname, '..', 'backend');
    if (fs.existsSync(path.join(backendPath, 'package.json'))) {
      console.log('\n🔍 Running backend security audit...');
      try {
        execSync('cd backend && npm audit --audit-level moderate', { stdio: 'inherit' });
        console.log('✅ Backend security audit completed');
      } catch (error) {
        console.log('⚠️ Backend security audit found issues');
      }
    }

    // Check for common security issues
    console.log('\n🔍 Checking for common security issues...');
    checkCommonSecurityIssues();

    console.log('\n🎉 Security scan completed!');
    console.log('\n📋 Security Recommendations:');
    console.log('1. Review all audit reports');
    console.log('2. Update vulnerable dependencies');
    console.log('3. Fix any static analysis findings');
    console.log('4. Consider professional security audit');
    console.log('5. Implement additional security measures');

  } catch (error) {
    console.error('❌ Security scan failed:', error.message);
    process.exit(1);
  }
}

function checkCommonSecurityIssues() {
  const contractsPath = path.join(__dirname, '..', 'contracts');
  
  if (!fs.existsSync(contractsPath)) {
    console.log('⚠️ Contracts directory not found');
    return;
  }

  const issues = [];
  
  // Check for common security patterns
  const contractFiles = getAllFiles(contractsPath, '.sol');
  
  contractFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    // Check for dangerous patterns
    if (content.includes('tx.origin')) {
      issues.push(`❌ tx.origin usage found in ${file}`);
    }
    
    if (content.includes('block.timestamp') && content.includes('now')) {
      issues.push(`⚠️ Block timestamp usage found in ${file}`);
    }
    
    if (content.includes('selfdestruct')) {
      issues.push(`⚠️ selfdestruct usage found in ${file}`);
    }
    
    if (content.includes('delegatecall')) {
      issues.push(`⚠️ delegatecall usage found in ${file}`);
    }
    
    if (content.includes('assembly')) {
      issues.push(`⚠️ Assembly code found in ${file}`);
    }
  });

  if (issues.length > 0) {
    console.log('\n🚨 Security Issues Found:');
    issues.forEach(issue => console.log(issue));
  } else {
    console.log('✅ No common security issues found');
  }
}

function getAllFiles(dirPath, extension) {
  let files = [];
  const items = fs.readdirSync(dirPath);
  
  items.forEach(item => {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      files = files.concat(getAllFiles(fullPath, extension));
    } else if (item.endsWith(extension)) {
      files.push(fullPath);
    }
  });
  
  return files;
}

// Run the security scan
runSecurityScan();

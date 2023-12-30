const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Security Audit Script
 * Comprehensive security analysis of the project
 */

async function runSecurityAudit() {
  console.log('🔒 Starting comprehensive security audit...\n');

  const auditResults = {
    timestamp: new Date().toISOString(),
    overall: 'healthy',
    checks: [],
    vulnerabilities: [],
    recommendations: []
  };

  try {
    // Step 1: Dependency Audit
    console.log('📦 Checking dependencies for vulnerabilities...');
    await auditDependencies(auditResults);

    // Step 2: Smart Contract Security
    console.log('🔐 Analyzing smart contract security...');
    await auditSmartContracts(auditResults);

    // Step 3: Code Security
    console.log('🛡️ Checking code security patterns...');
    await auditCodeSecurity(auditResults);

    // Step 4: Configuration Security
    console.log('⚙️ Auditing configuration security...');
    await auditConfiguration(auditResults);

    // Step 5: Infrastructure Security
    console.log('🏗️ Checking infrastructure security...');
    await auditInfrastructure(auditResults);

    // Step 6: Generate Report
    console.log('📊 Generating security report...');
    await generateSecurityReport(auditResults);

    console.log('\n✅ Security audit completed!');

  } catch (error) {
    console.error('❌ Security audit failed:', error.message);
    process.exit(1);
  }
}

async function auditDependencies(auditResults) {
  const checks = [];

  try {
    // NPM audit
    console.log('  Running npm audit...');
    try {
      execSync('npm audit --audit-level moderate', { stdio: 'pipe' });
      checks.push({
        name: 'NPM Audit',
        status: 'passed',
        details: 'No vulnerabilities found'
      });
    } catch (error) {
      checks.push({
        name: 'NPM Audit',
        status: 'failed',
        details: 'Vulnerabilities found',
        error: error.message
      });
      auditResults.vulnerabilities.push({
        type: 'dependency',
        severity: 'medium',
        description: 'NPM packages have known vulnerabilities',
        recommendation: 'Update vulnerable packages'
      });
    }

    // Frontend dependencies
    if (fs.existsSync('frontend/package.json')) {
      console.log('  Auditing frontend dependencies...');
      try {
        execSync('cd frontend && npm audit --audit-level moderate', { stdio: 'pipe' });
        checks.push({
          name: 'Frontend Dependencies',
          status: 'passed',
          details: 'No vulnerabilities found'
        });
      } catch (error) {
        checks.push({
          name: 'Frontend Dependencies',
          status: 'failed',
          details: 'Vulnerabilities found'
        });
      }
    }

    // Backend dependencies
    if (fs.existsSync('backend/package.json')) {
      console.log('  Auditing backend dependencies...');
      try {
        execSync('cd backend && npm audit --audit-level moderate', { stdio: 'pipe' });
        checks.push({
          name: 'Backend Dependencies',
          status: 'passed',
          details: 'No vulnerabilities found'
        });
      } catch (error) {
        checks.push({
          name: 'Backend Dependencies',
          status: 'failed',
          details: 'Vulnerabilities found'
        });
      }
    }

    auditResults.checks.push({
      category: 'Dependencies',
      checks: checks
    });

  } catch (error) {
    console.log('  ⚠️ Dependency audit failed:', error.message);
  }
}

async function auditSmartContracts(auditResults) {
  const checks = [];

  try {
    // Check for common vulnerabilities
    console.log('  Checking for common smart contract vulnerabilities...');
    
    const contractsDir = path.join(__dirname, '..', 'contracts');
    const contractFiles = getAllFiles(contractsDir, '.sol');

    contractFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');

      lines.forEach((line, index) => {
        const lineNumber = index + 1;

        // Check for dangerous patterns
        if (line.includes('tx.origin')) {
          checks.push({
            name: 'tx.origin usage',
            status: 'warning',
            file: path.basename(file),
            line: lineNumber,
            details: 'tx.origin should be avoided'
          });
        }

        if (line.includes('selfdestruct')) {
          checks.push({
            name: 'selfdestruct usage',
            status: 'warning',
            file: path.basename(file),
            line: lineNumber,
            details: 'selfdestruct should be used carefully'
          });
        }

        if (line.includes('delegatecall')) {
          checks.push({
            name: 'delegatecall usage',
            status: 'warning',
            file: path.basename(file),
            line: lineNumber,
            details: 'delegatecall should be used carefully'
          });
        }

        if (line.includes('assembly')) {
          checks.push({
            name: 'Assembly code',
            status: 'info',
            file: path.basename(file),
            line: lineNumber,
            details: 'Assembly code requires careful review'
          });
        }

        if (line.includes('block.timestamp') && line.includes('now')) {
          checks.push({
            name: 'Block timestamp usage',
            status: 'warning',
            file: path.basename(file),
            line: lineNumber,
            details: 'Block timestamp can be manipulated'
          });
        }
      });
    });

    // Check for access control
    console.log('  Checking access control patterns...');
    checkAccessControl(contractFiles, checks);

    // Check for reentrancy protection
    console.log('  Checking reentrancy protection...');
    checkReentrancyProtection(contractFiles, checks);

    auditResults.checks.push({
      category: 'Smart Contracts',
      checks: checks
    });

  } catch (error) {
    console.log('  ⚠️ Smart contract audit failed:', error.message);
  }
}

async function auditCodeSecurity(auditResults) {
  const checks = [];

  try {
    // Check for hardcoded secrets
    console.log('  Checking for hardcoded secrets...');
    checkHardcodedSecrets(checks);

    // Check for SQL injection patterns
    console.log('  Checking for SQL injection patterns...');
    checkSQLInjection(checks);

    // Check for XSS patterns
    console.log('  Checking for XSS patterns...');
    checkXSS(checks);

    // Check for CSRF protection
    console.log('  Checking CSRF protection...');
    checkCSRFProtection(checks);

    auditResults.checks.push({
      category: 'Code Security',
      checks: checks
    });

  } catch (error) {
    console.log('  ⚠️ Code security audit failed:', error.message);
  }
}

async function auditConfiguration(auditResults) {
  const checks = [];

  try {
    // Check environment variables
    console.log('  Checking environment configuration...');
    checkEnvironmentConfig(checks);

    // Check Docker security
    console.log('  Checking Docker configuration...');
    checkDockerSecurity(checks);

    // Check nginx configuration
    console.log('  Checking nginx configuration...');
    checkNginxSecurity(checks);

    auditResults.checks.push({
      category: 'Configuration',
      checks: checks
    });

  } catch (error) {
    console.log('  ⚠️ Configuration audit failed:', error.message);
  }
}

async function auditInfrastructure(auditResults) {
  const checks = [];

  try {
    // Check for exposed ports
    console.log('  Checking for exposed ports...');
    checkExposedPorts(checks);

    // Check for SSL/TLS configuration
    console.log('  Checking SSL/TLS configuration...');
    checkSSLConfiguration(checks);

    // Check for security headers
    console.log('  Checking security headers...');
    checkSecurityHeaders(checks);

    auditResults.checks.push({
      category: 'Infrastructure',
      checks: checks
    });

  } catch (error) {
    console.log('  ⚠️ Infrastructure audit failed:', error.message);
  }
}

function checkAccessControl(contractFiles, checks) {
  contractFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    if (content.includes('onlyOwner') && !content.includes('Ownable')) {
      checks.push({
        name: 'Access Control',
        status: 'warning',
        file: path.basename(file),
        details: 'onlyOwner modifier used without Ownable import'
      });
    }
  });
}

function checkReentrancyProtection(contractFiles, checks) {
  contractFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    if (content.includes('external') && content.includes('payable') && !content.includes('ReentrancyGuard')) {
      checks.push({
        name: 'Reentrancy Protection',
        status: 'warning',
        file: path.basename(file),
        details: 'External payable functions should use ReentrancyGuard'
      });
    }
  });
}

function checkHardcodedSecrets(checks) {
  const patterns = [
    /private.*key/i,
    /secret.*key/i,
    /password.*=/i,
    /api.*key.*=/i,
    /token.*=/i
  ];

  const files = getAllFiles(path.join(__dirname, '..'), ['.js', '.ts', '.json', '.env']);
  
  files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    patterns.forEach(pattern => {
      if (pattern.test(content)) {
        checks.push({
          name: 'Hardcoded Secrets',
          status: 'warning',
          file: path.basename(file),
          details: 'Potential hardcoded secret found'
        });
      }
    });
  });
}

function checkSQLInjection(checks) {
  const patterns = [
    /query.*\+.*req\./i,
    /sql.*\+.*req\./i,
    /SELECT.*\+.*req\./i
  ];

  const files = getAllFiles(path.join(__dirname, '..'), ['.js', '.ts']);
  
  files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    patterns.forEach(pattern => {
      if (pattern.test(content)) {
        checks.push({
          name: 'SQL Injection',
          status: 'critical',
          file: path.basename(file),
          details: 'Potential SQL injection vulnerability'
        });
      }
    });
  });
}

function checkXSS(checks) {
  const patterns = [
    /innerHTML.*req\./i,
    /document\.write.*req\./i,
    /eval.*req\./i
  ];

  const files = getAllFiles(path.join(__dirname, '..'), ['.js', '.ts', '.jsx', '.tsx']);
  
  files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    
    patterns.forEach(pattern => {
      if (pattern.test(content)) {
        checks.push({
          name: 'XSS',
          status: 'critical',
          file: path.basename(file),
          details: 'Potential XSS vulnerability'
        });
      }
    });
  });
}

function checkCSRFProtection(checks) {
  const serverFile = path.join(__dirname, '..', 'backend', 'src', 'server.js');
  
  if (fs.existsSync(serverFile)) {
    const content = fs.readFileSync(serverFile, 'utf8');
    
    if (!content.includes('csurf') && !content.includes('csrf')) {
      checks.push({
        name: 'CSRF Protection',
        status: 'warning',
        file: 'server.js',
        details: 'CSRF protection not implemented'
      });
    }
  }
}

function checkEnvironmentConfig(checks) {
  const envFile = path.join(__dirname, '..', '.env');
  
  if (fs.existsSync(envFile)) {
    const content = fs.readFileSync(envFile, 'utf8');
    
    if (content.includes('password') || content.includes('secret')) {
      checks.push({
        name: 'Environment Security',
        status: 'warning',
        file: '.env',
        details: 'Sensitive data in .env file'
      });
    }
  }
}

function checkDockerSecurity(checks) {
  const dockerfile = path.join(__dirname, '..', 'Dockerfile');
  
  if (fs.existsSync(dockerfile)) {
    const content = fs.readFileSync(dockerfile, 'utf8');
    
    if (content.includes('USER root')) {
      checks.push({
        name: 'Docker Security',
        status: 'warning',
        file: 'Dockerfile',
        details: 'Running as root user'
      });
    }
  }
}

function checkNginxSecurity(checks) {
  const nginxConf = path.join(__dirname, '..', 'nginx.conf');
  
  if (fs.existsSync(nginxConf)) {
    const content = fs.readFileSync(nginxConf, 'utf8');
    
    if (!content.includes('X-Frame-Options')) {
      checks.push({
        name: 'Nginx Security',
        status: 'warning',
        file: 'nginx.conf',
        details: 'Missing security headers'
      });
    }
  }
}

function checkExposedPorts(checks) {
  const dockerCompose = path.join(__dirname, '..', 'docker-compose.yml');
  
  if (fs.existsSync(dockerCompose)) {
    const content = fs.readFileSync(dockerCompose, 'utf8');
    
    if (content.includes('0.0.0.0:')) {
      checks.push({
        name: 'Exposed Ports',
        status: 'info',
        file: 'docker-compose.yml',
        details: 'Ports exposed to all interfaces'
      });
    }
  }
}

function checkSSLConfiguration(checks) {
  const nginxConf = path.join(__dirname, '..', 'nginx.conf');
  
  if (fs.existsSync(nginxConf)) {
    const content = fs.readFileSync(nginxConf, 'utf8');
    
    if (!content.includes('ssl_certificate')) {
      checks.push({
        name: 'SSL Configuration',
        status: 'warning',
        file: 'nginx.conf',
        details: 'SSL not configured'
      });
    }
  }
}

function checkSecurityHeaders(checks) {
  const nginxConf = path.join(__dirname, '..', 'nginx.conf');
  
  if (fs.existsSync(nginxConf)) {
    const content = fs.readFileSync(nginxConf, 'utf8');
    
    const requiredHeaders = [
      'X-Frame-Options',
      'X-Content-Type-Options',
      'X-XSS-Protection',
      'Strict-Transport-Security'
    ];
    
    requiredHeaders.forEach(header => {
      if (!content.includes(header)) {
        checks.push({
          name: 'Security Headers',
          status: 'warning',
          file: 'nginx.conf',
          details: `Missing ${header} header`
        });
      }
    });
  }
}

function getAllFiles(dirPath, extensions) {
  let files = [];
  
  if (!fs.existsSync(dirPath)) {
    return files;
  }
  
  const items = fs.readdirSync(dirPath);
  
  items.forEach(item => {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
      files = files.concat(getAllFiles(fullPath, extensions));
    } else {
      const ext = path.extname(item).toLowerCase();
      if (Array.isArray(extensions) ? extensions.includes(ext) : ext === extensions) {
        files.push(fullPath);
      }
    }
  });
  
  return files;
}

async function generateSecurityReport(auditResults) {
  // Calculate overall status
  const allChecks = auditResults.checks.flatMap(category => category.checks);
  const criticalIssues = allChecks.filter(check => check.status === 'critical').length;
  const warnings = allChecks.filter(check => check.status === 'warning').length;
  
  if (criticalIssues > 0) {
    auditResults.overall = 'critical';
  } else if (warnings > 0) {
    auditResults.overall = 'warning';
  } else {
    auditResults.overall = 'healthy';
  }

  // Add recommendations
  auditResults.recommendations = [
    'Implement automated security scanning in CI/CD',
    'Regular dependency updates',
    'Code review for security patterns',
    'Penetration testing',
    'Security monitoring and alerting'
  ];

  const reportPath = path.join(__dirname, '..', 'security-audit-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(auditResults, null, 2));

  console.log(`  📊 Security report saved to: ${reportPath}`);
  console.log(`  🎯 Overall status: ${auditResults.overall.toUpperCase()}`);
  console.log(`  ⚠️ Critical issues: ${criticalIssues}`);
  console.log(`  ⚠️ Warnings: ${warnings}`);
}

// Run security audit
runSecurityAudit();

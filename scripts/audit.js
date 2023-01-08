const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Starting security audit...');

const auditResults = {
  timestamp: new Date().toISOString(),
  smartContracts: {},
  frontend: {},
  backend: {},
  dependencies: {},
  overall: {
    score: 0,
    issues: [],
    recommendations: []
  }
};

try {
  // Smart Contract Audit
  console.log('\n📋 Auditing smart contracts...');
  auditResults.smartContracts = await auditSmartContracts();
  
  // Frontend Audit
  console.log('\n🌐 Auditing frontend...');
  auditResults.frontend = await auditFrontend();
  
  // Backend Audit
  console.log('\n⚙️ Auditing backend...');
  auditResults.backend = await auditBackend();
  
  // Dependencies Audit
  console.log('\n📦 Auditing dependencies...');
  auditResults.dependencies = await auditDependencies();
  
  // Generate overall score
  auditResults.overall = generateOverallScore(auditResults);
  
  // Save audit report
  fs.writeFileSync('audit-report.json', JSON.stringify(auditResults, null, 2));
  
  // Generate HTML report
  generateAuditHTMLReport(auditResults);
  
  console.log('\n✅ Security audit completed successfully!');
  console.log('📊 Audit report saved to audit-report.json');
  console.log('🌐 HTML report saved to audit-report.html');
  console.log(`🎯 Overall Security Score: ${auditResults.overall.score}/100`);
  
} catch (error) {
  console.error('❌ Security audit failed:', error.message);
  process.exit(1);
}

async function auditSmartContracts() {
  const results = {
    score: 0,
    issues: [],
    recommendations: [],
    tools: {}
  };
  
  try {
    // Slither static analysis
    console.log('  Running Slither analysis...');
    try {
      execSync('slither contracts/ --exclude-dependencies --exclude-informational --exclude-low', { stdio: 'pipe' });
      results.tools.slither = { status: 'passed', issues: 0 };
    } catch (error) {
      const output = error.stdout?.toString() || error.stderr?.toString() || '';
      const issues = output.split('\n').filter(line => line.includes('INFO:')).length;
      results.tools.slither = { status: 'issues_found', issues, output };
      results.issues.push(`Slither found ${issues} potential issues`);
    }
    
    // Manual checks
    console.log('  Running manual security checks...');
    const manualChecks = await performManualChecks();
    results.manualChecks = manualChecks;
    
    // Calculate score
    results.score = calculateSmartContractScore(results);
    
  } catch (error) {
    results.error = error.message;
  }
  
  return results;
}

async function auditFrontend() {
  const results = {
    score: 0,
    issues: [],
    recommendations: [],
    tools: {}
  };
  
  try {
    // ESLint security rules
    console.log('  Running ESLint security analysis...');
    try {
      execSync('cd frontend && npm run lint', { stdio: 'pipe' });
      results.tools.eslint = { status: 'passed', issues: 0 };
    } catch (error) {
      const output = error.stdout?.toString() || error.stderr?.toString() || '';
      const issues = output.split('\n').filter(line => line.includes('error')).length;
      results.tools.eslint = { status: 'issues_found', issues, output };
      results.issues.push(`ESLint found ${issues} issues`);
    }
    
    // Calculate score
    results.score = calculateFrontendScore(results);
    
  } catch (error) {
    results.error = error.message;
  }
  
  return results;
}

async function auditBackend() {
  const results = {
    score: 0,
    issues: [],
    recommendations: [],
    tools: {}
  };
  
  try {
    // ESLint security rules
    console.log('  Running ESLint security analysis...');
    try {
      execSync('cd backend && npm run lint', { stdio: 'pipe' });
      results.tools.eslint = { status: 'passed', issues: 0 };
    } catch (error) {
      const output = error.stdout?.toString() || error.stderr?.toString() || '';
      const issues = output.split('\n').filter(line => line.includes('error')).length;
      results.tools.eslint = { status: 'issues_found', issues, output };
      results.issues.push(`ESLint found ${issues} issues`);
    }
    
    // Calculate score
    results.score = calculateBackendScore(results);
    
  } catch (error) {
    results.error = error.message;
  }
  
  return results;
}

async function auditDependencies() {
  const results = {
    score: 0,
    issues: [],
    recommendations: [],
    vulnerabilities: []
  };
  
  try {
    // Root dependencies
    console.log('  Auditing root dependencies...');
    try {
      execSync('npm audit --audit-level moderate', { stdio: 'pipe' });
    } catch (error) {
      const output = error.stdout?.toString() || error.stderr?.toString() || '';
      results.vulnerabilities.push('Root dependencies have vulnerabilities');
    }
    
    // Calculate score
    results.score = results.vulnerabilities.length === 0 ? 100 : Math.max(0, 100 - (results.vulnerabilities.length * 20));
    
  } catch (error) {
    results.error = error.message;
  }
  
  return results;
}

async function performManualChecks() {
  const checks = {
    reentrancy: false,
    accessControl: false,
    inputValidation: false,
    errorHandling: false,
    gasOptimization: false
  };
  
  // Check for reentrancy guards
  const contractFiles = fs.readdirSync('contracts').filter(file => file.endsWith('.sol'));
  for (const file of contractFiles) {
    const content = fs.readFileSync(path.join('contracts', file), 'utf8');
    if (content.includes('ReentrancyGuard')) {
      checks.reentrancy = true;
    }
    if (content.includes('Ownable') || content.includes('AccessControl')) {
      checks.accessControl = true;
    }
    if (content.includes('require(') || content.includes('revert')) {
      checks.inputValidation = true;
    }
    if (content.includes('try') && content.includes('catch')) {
      checks.errorHandling = true;
    }
  }
  
  return checks;
}

function calculateSmartContractScore(results) {
  let score = 100;
  
  // Deduct points for issues
  if (results.tools.slither?.issues > 0) score -= results.tools.slither.issues * 5;
  
  // Add points for good practices
  if (results.manualChecks?.reentrancy) score += 10;
  if (results.manualChecks?.accessControl) score += 10;
  if (results.manualChecks?.inputValidation) score += 10;
  if (results.manualChecks?.errorHandling) score += 10;
  if (results.manualChecks?.gasOptimization) score += 10;
  
  return Math.max(0, Math.min(100, score));
}

function calculateFrontendScore(results) {
  let score = 100;
  
  // Deduct points for issues
  if (results.tools.eslint?.issues > 0) score -= results.tools.eslint.issues * 2;
  
  return Math.max(0, Math.min(100, score));
}

function calculateBackendScore(results) {
  let score = 100;
  
  // Deduct points for issues
  if (results.tools.eslint?.issues > 0) score -= results.tools.eslint.issues * 2;
  
  return Math.max(0, Math.min(100, score));
}

function generateOverallScore(auditResults) {
  const scores = [
    auditResults.smartContracts.score,
    auditResults.frontend.score,
    auditResults.backend.score,
    auditResults.dependencies.score
  ].filter(score => !isNaN(score));
  
  const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  
  const issues = [
    ...auditResults.smartContracts.issues,
    ...auditResults.frontend.issues,
    ...auditResults.backend.issues,
    ...auditResults.dependencies.vulnerabilities
  ];
  
  const recommendations = generateRecommendations(auditResults);
  
  return {
    score: Math.round(overallScore),
    issues,
    recommendations
  };
}

function generateRecommendations(auditResults) {
  const recommendations = [];
  
  if (auditResults.smartContracts.score < 80) {
    recommendations.push('Improve smart contract security by addressing static analysis issues');
  }
  
  if (auditResults.frontend.score < 80) {
    recommendations.push('Enhance frontend security by fixing ESLint issues and updating dependencies');
  }
  
  if (auditResults.backend.score < 80) {
    recommendations.push('Strengthen backend security by implementing proper input validation and error handling');
  }
  
  if (auditResults.dependencies.score < 80) {
    recommendations.push('Update vulnerable dependencies to latest secure versions');
  }
  
  return recommendations;
}

function generateAuditHTMLReport(auditResults) {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Stablecoin Protocol - Security Audit Report</title>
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
        .section {
            margin-bottom: 40px;
        }
        .section h2 {
            color: #333;
            border-bottom: 2px solid #667eea;
            padding-bottom: 10px;
            margin-bottom: 20px;
        }
        .audit-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .audit-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #667eea;
        }
        .audit-card h3 {
            margin: 0 0 15px 0;
            color: #333;
        }
        .score {
            font-size: 2em;
            font-weight: 600;
            color: #667eea;
            margin-bottom: 10px;
        }
        .issues {
            margin-top: 15px;
        }
        .issue {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 4px;
            padding: 10px;
            margin-bottom: 10px;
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
            <p>Security Audit Report - ${auditResults.timestamp}</p>
        </div>
        
        <div class="content">
            <div class="score-section">
                <div class="score-circle">${auditResults.overall.score}</div>
                <h2>Overall Security Score</h2>
                <p>Based on comprehensive analysis of smart contracts, frontend, backend, and dependencies</p>
            </div>
            
            <div class="section">
                <h2>Component Analysis</h2>
                <div class="audit-grid">
                    ${generateAuditCard('Smart Contracts', auditResults.smartContracts)}
                    ${generateAuditCard('Frontend', auditResults.frontend)}
                    ${generateAuditCard('Backend', auditResults.backend)}
                    ${generateAuditCard('Dependencies', auditResults.dependencies)}
                </div>
            </div>
            
            ${auditResults.overall.recommendations.length > 0 ? `
            <div class="recommendations">
                <h3>Recommendations</h3>
                ${auditResults.overall.recommendations.map(rec => `
                    <div class="recommendation">${rec}</div>
                `).join('')}
            </div>
            ` : ''}
        </div>
        
        <div class="footer">
            <p>Generated on ${new Date(auditResults.timestamp).toLocaleString()}</p>
        </div>
    </div>
</body>
</html>`;

  fs.writeFileSync('audit-report.html', html);
}

function generateAuditCard(title, results) {
  const issues = results.issues || results.vulnerabilities || [];
  const score = results.score || 0;
  
  return `
    <div class="audit-card">
      <h3>${title}</h3>
      <div class="score">${score}/100</div>
      ${issues.length > 0 ? `
        <div class="issues">
          <h4>Issues Found:</h4>
          ${issues.map(issue => `
            <div class="issue">${issue}</div>
          `).join('')}
        </div>
      ` : '<p>No issues found</p>'}
    </div>
  `;
}

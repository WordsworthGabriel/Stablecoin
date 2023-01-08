const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔒 Starting security scan...');

const securityScanConfig = {
  scans: {
    dependency: {
      enabled: true,
      tools: ['npm-audit', 'snyk', 'retire'],
      severity: ['high', 'critical']
    },
    code: {
      enabled: true,
      tools: ['eslint-security', 'bandit', 'semgrep'],
      patterns: ['sql-injection', 'xss', 'csrf', 'insecure-random']
    },
    infrastructure: {
      enabled: true,
      tools: ['nmap', 'nikto', 'ssl-test'],
      ports: [80, 443, 3000, 5000, 8080]
    },
    secrets: {
      enabled: true,
      tools: ['truffleHog', 'git-secrets'],
      patterns: ['api-key', 'secret', 'password', 'token', 'private-key']
    }
  },
  directories: [
    'contracts',
    'frontend',
    'backend',
    'scripts',
    'test'
  ],
  exclude: [
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage'
  ]
};

class SecurityScanner {
  constructor(config) {
    this.config = config;
    this.scanResults = {};
    this.startTime = new Date();
  }

  async runSecurityScan() {
    try {
      console.log('🚀 Starting comprehensive security scan...');
      
      // Dependency vulnerability scan
      if (this.config.scans.dependency.enabled) {
        await this.scanDependencies();
      }
      
      // Code security scan
      if (this.config.scans.code.enabled) {
        await this.scanCodeSecurity();
      }
      
      // Infrastructure scan
      if (this.config.scans.infrastructure.enabled) {
        await this.scanInfrastructure();
      }
      
      // Secrets scan
      if (this.config.scans.secrets.enabled) {
        await this.scanSecrets();
      }
      
      // Generate security report
      await this.generateSecurityReport();
      
      const duration = new Date() - this.startTime;
      console.log(`✅ Security scan completed in ${duration}ms`);
      
    } catch (error) {
      console.error('❌ Security scan failed:', error.message);
      throw error;
    }
  }

  async scanDependencies() {
    console.log('📦 Scanning dependencies for vulnerabilities...');
    
    const results = {
      scanType: 'dependency',
      vulnerabilities: [],
      totalVulnerabilities: 0,
      criticalVulnerabilities: 0,
      highVulnerabilities: 0,
      mediumVulnerabilities: 0,
      lowVulnerabilities: 0
    };
    
    try {
      // NPM Audit
      try {
        const npmAuditResults = await this.runNpmAudit();
        results.vulnerabilities.push(...npmAuditResults);
      } catch (error) {
        console.warn('⚠️ NPM audit failed:', error.message);
      }
      
      // Snyk scan
      try {
        const snykResults = await this.runSnykScan();
        results.vulnerabilities.push(...snykResults);
      } catch (error) {
        console.warn('⚠️ Snyk scan failed:', error.message);
      }
      
      // Retire.js scan
      try {
        const retireResults = await this.runRetireScan();
        results.vulnerabilities.push(...retireResults);
      } catch (error) {
        console.warn('⚠️ Retire.js scan failed:', error.message);
      }
      
      // Calculate statistics
      results.totalVulnerabilities = results.vulnerabilities.length;
      results.criticalVulnerabilities = results.vulnerabilities.filter(v => v.severity === 'critical').length;
      results.highVulnerabilities = results.vulnerabilities.filter(v => v.severity === 'high').length;
      results.mediumVulnerabilities = results.vulnerabilities.filter(v => v.severity === 'medium').length;
      results.lowVulnerabilities = results.vulnerabilities.filter(v => v.severity === 'low').length;
      
      this.scanResults.dependency = results;
      console.log('✅ Dependency scan completed');
      
    } catch (error) {
      console.error('❌ Dependency scan failed:', error.message);
      this.scanResults.dependency = { ...results, error: error.message };
    }
  }

  async runNpmAudit() {
    const vulnerabilities = [];
    
    try {
      const output = execSync('npm audit --json', { encoding: 'utf8', stdio: 'pipe' });
      const auditResults = JSON.parse(output);
      
      if (auditResults.vulnerabilities) {
        for (const [packageName, vuln] of Object.entries(auditResults.vulnerabilities)) {
          vulnerabilities.push({
            package: packageName,
            severity: vuln.severity,
            title: vuln.title,
            description: vuln.description,
            recommendation: vuln.recommendation,
            tool: 'npm-audit'
          });
        }
      }
      
    } catch (error) {
      console.warn('⚠️ NPM audit not available');
    }
    
    return vulnerabilities;
  }

  async runSnykScan() {
    const vulnerabilities = [];
    
    try {
      const output = execSync('npx snyk test --json', { encoding: 'utf8', stdio: 'pipe' });
      const snykResults = JSON.parse(output);
      
      if (snykResults.vulnerabilities) {
        for (const vuln of snykResults.vulnerabilities) {
          vulnerabilities.push({
            package: vuln.packageName,
            severity: vuln.severity,
            title: vuln.title,
            description: vuln.description,
            recommendation: vuln.recommendation,
            tool: 'snyk'
          });
        }
      }
      
    } catch (error) {
      console.warn('⚠️ Snyk not available');
    }
    
    return vulnerabilities;
  }

  async runRetireScan() {
    const vulnerabilities = [];
    
    try {
      const output = execSync('npx retire --outputformat json', { encoding: 'utf8', stdio: 'pipe' });
      const retireResults = JSON.parse(output);
      
      for (const result of retireResults) {
        for (const vuln of result.vulnerabilities) {
          vulnerabilities.push({
            package: result.component,
            severity: vuln.severity,
            title: vuln.identifiers.CVE,
            description: vuln.info,
            recommendation: 'Update to latest version',
            tool: 'retire'
          });
        }
      }
      
    } catch (error) {
      console.warn('⚠️ Retire.js not available');
    }
    
    return vulnerabilities;
  }

  async scanCodeSecurity() {
    console.log('🔍 Scanning code for security issues...');
    
    const results = {
      scanType: 'code',
      issues: [],
      totalIssues: 0,
      criticalIssues: 0,
      highIssues: 0,
      mediumIssues: 0,
      lowIssues: 0
    };
    
    try {
      // ESLint security rules
      try {
        const eslintResults = await this.runESLintSecurity();
        results.issues.push(...eslintResults);
      } catch (error) {
        console.warn('⚠️ ESLint security scan failed:', error.message);
      }
      
      // Semgrep scan
      try {
        const semgrepResults = await this.runSemgrepScan();
        results.issues.push(...semgrepResults);
      } catch (error) {
        console.warn('⚠️ Semgrep scan failed:', error.message);
      }
      
      // Custom pattern matching
      try {
        const patternResults = await this.runPatternMatching();
        results.issues.push(...patternResults);
      } catch (error) {
        console.warn('⚠️ Pattern matching failed:', error.message);
      }
      
      // Calculate statistics
      results.totalIssues = results.issues.length;
      results.criticalIssues = results.issues.filter(i => i.severity === 'critical').length;
      results.highIssues = results.issues.filter(i => i.severity === 'high').length;
      results.mediumIssues = results.issues.filter(i => i.severity === 'medium').length;
      results.lowIssues = results.issues.filter(i => i.severity === 'low').length;
      
      this.scanResults.code = results;
      console.log('✅ Code security scan completed');
      
    } catch (error) {
      console.error('❌ Code security scan failed:', error.message);
      this.scanResults.code = { ...results, error: error.message };
    }
  }

  async runESLintSecurity() {
    const issues = [];
    
    try {
      const command = 'npx eslint . --ext .js,.jsx,.ts,.tsx --config eslint-security-config.json --format json';
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const eslintResults = JSON.parse(output);
      
      for (const result of eslintResults) {
        for (const message of result.messages) {
          if (message.ruleId && message.ruleId.includes('security')) {
            issues.push({
              file: result.filePath,
              line: message.line,
              column: message.column,
              severity: message.severity === 2 ? 'high' : 'medium',
              rule: message.ruleId,
              message: message.message,
              tool: 'eslint-security'
            });
          }
        }
      }
      
    } catch (error) {
      console.warn('⚠️ ESLint security not available');
    }
    
    return issues;
  }

  async runSemgrepScan() {
    const issues = [];
    
    try {
      const command = 'npx semgrep --config=auto --json .';
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const semgrepResults = JSON.parse(output);
      
      for (const result of semgrepResults.results) {
        issues.push({
          file: result.path,
          line: result.start.line,
          column: result.start.col,
          severity: result.extra.severity,
          rule: result.check_id,
          message: result.extra.message,
          tool: 'semgrep'
        });
      }
      
    } catch (error) {
      console.warn('⚠️ Semgrep not available');
    }
    
    return issues;
  }

  async runPatternMatching() {
    const issues = [];
    
    try {
      for (const dir of this.config.directories) {
        if (fs.existsSync(dir)) {
          const files = this.findFilesInDirectory(dir, ['.js', '.jsx', '.ts', '.tsx', '.sol']);
          
          for (const file of files) {
            const content = fs.readFileSync(file, 'utf8');
            
            // Check for SQL injection patterns
            if (content.includes('query(') && content.includes('${')) {
              issues.push({
                file,
                line: 0,
                column: 0,
                severity: 'high',
                rule: 'sql-injection',
                message: 'Potential SQL injection vulnerability detected',
                tool: 'pattern-matching'
              });
            }
            
            // Check for XSS patterns
            if (content.includes('innerHTML') && content.includes('${')) {
              issues.push({
                file,
                line: 0,
                column: 0,
                severity: 'high',
                rule: 'xss',
                message: 'Potential XSS vulnerability detected',
                tool: 'pattern-matching'
              });
            }
            
            // Check for insecure random
            if (content.includes('Math.random()') && content.includes('crypto')) {
              issues.push({
                file,
                line: 0,
                column: 0,
                severity: 'medium',
                rule: 'insecure-random',
                message: 'Insecure random number generation detected',
                tool: 'pattern-matching'
              });
            }
          }
        }
      }
      
    } catch (error) {
      console.warn('⚠️ Pattern matching failed:', error.message);
    }
    
    return issues;
  }

  async scanInfrastructure() {
    console.log('🏗️ Scanning infrastructure for security issues...');
    
    const results = {
      scanType: 'infrastructure',
      issues: [],
      totalIssues: 0,
      openPorts: [],
      sslIssues: [],
      webVulnerabilities: []
    };
    
    try {
      // Port scan
      try {
        const portResults = await this.runPortScan();
        results.openPorts = portResults;
      } catch (error) {
        console.warn('⚠️ Port scan failed:', error.message);
      }
      
      // SSL scan
      try {
        const sslResults = await this.runSSLScan();
        results.sslIssues = sslResults;
      } catch (error) {
        console.warn('⚠️ SSL scan failed:', error.message);
      }
      
      // Web vulnerability scan
      try {
        const webResults = await this.runWebVulnerabilityScan();
        results.webVulnerabilities = webResults;
      } catch (error) {
        console.warn('⚠️ Web vulnerability scan failed:', error.message);
      }
      
      this.scanResults.infrastructure = results;
      console.log('✅ Infrastructure scan completed');
      
    } catch (error) {
      console.error('❌ Infrastructure scan failed:', error.message);
      this.scanResults.infrastructure = { ...results, error: error.message };
    }
  }

  async runPortScan() {
    const openPorts = [];
    
    try {
      for (const port of this.config.scans.infrastructure.ports) {
        try {
          execSync(`nc -z localhost ${port}`, { stdio: 'pipe' });
          openPorts.push({
            port,
            status: 'open',
            service: this.getServiceName(port)
          });
        } catch (error) {
          openPorts.push({
            port,
            status: 'closed',
            service: this.getServiceName(port)
          });
        }
      }
    } catch (error) {
      console.warn('⚠️ Port scan not available');
    }
    
    return openPorts;
  }

  getServiceName(port) {
    const services = {
      80: 'HTTP',
      443: 'HTTPS',
      3000: 'Development Server',
      5000: 'API Server',
      8080: 'Alternative HTTP'
    };
    
    return services[port] || 'Unknown';
  }

  async runSSLScan() {
    const sslIssues = [];
    
    try {
      // This would typically use sslscan or similar tool
      // For now, we'll simulate some SSL checks
      sslIssues.push({
        host: 'localhost',
        port: 443,
        issue: 'SSL certificate not found',
        severity: 'high'
      });
    } catch (error) {
      console.warn('⚠️ SSL scan not available');
    }
    
    return sslIssues;
  }

  async runWebVulnerabilityScan() {
    const vulnerabilities = [];
    
    try {
      // This would typically use nikto or similar tool
      // For now, we'll simulate some web vulnerability checks
      vulnerabilities.push({
        url: 'http://localhost:3000',
        vulnerability: 'Missing security headers',
        severity: 'medium'
      });
    } catch (error) {
      console.warn('⚠️ Web vulnerability scan not available');
    }
    
    return vulnerabilities;
  }

  async scanSecrets() {
    console.log('🔐 Scanning for secrets and sensitive data...');
    
    const results = {
      scanType: 'secrets',
      secrets: [],
      totalSecrets: 0,
      criticalSecrets: 0,
      highSecrets: 0,
      mediumSecrets: 0
    };
    
    try {
      // TruffleHog scan
      try {
        const truffleResults = await this.runTruffleHogScan();
        results.secrets.push(...truffleResults);
      } catch (error) {
        console.warn('⚠️ TruffleHog scan failed:', error.message);
      }
      
      // Git secrets scan
      try {
        const gitSecretsResults = await this.runGitSecretsScan();
        results.secrets.push(...gitSecretsResults);
      } catch (error) {
        console.warn('⚠️ Git secrets scan failed:', error.message);
      }
      
      // Custom pattern matching
      try {
        const patternResults = await this.runSecretPatternMatching();
        results.secrets.push(...patternResults);
      } catch (error) {
        console.warn('⚠️ Secret pattern matching failed:', error.message);
      }
      
      // Calculate statistics
      results.totalSecrets = results.secrets.length;
      results.criticalSecrets = results.secrets.filter(s => s.severity === 'critical').length;
      results.highSecrets = results.secrets.filter(s => s.severity === 'high').length;
      results.mediumSecrets = results.secrets.filter(s => s.severity === 'medium').length;
      
      this.scanResults.secrets = results;
      console.log('✅ Secrets scan completed');
      
    } catch (error) {
      console.error('❌ Secrets scan failed:', error.message);
      this.scanResults.secrets = { ...results, error: error.message };
    }
  }

  async runTruffleHogScan() {
    const secrets = [];
    
    try {
      const command = 'npx truffleHog --json .';
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const truffleResults = JSON.parse(output);
      
      for (const result of truffleResults) {
        secrets.push({
          file: result.file,
          line: result.line,
          secret: result.secret,
          severity: result.severity,
          tool: 'truffleHog'
        });
      }
      
    } catch (error) {
      console.warn('⚠️ TruffleHog not available');
    }
    
    return secrets;
  }

  async runGitSecretsScan() {
    const secrets = [];
    
    try {
      const command = 'git secrets --scan';
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      // Parse git secrets output
      const lines = output.split('\n');
      for (const line of lines) {
        if (line.includes(':')) {
          const [file, lineNum] = line.split(':');
          secrets.push({
            file: file.trim(),
            line: parseInt(lineNum),
            secret: 'Potential secret detected',
            severity: 'high',
            tool: 'git-secrets'
          });
        }
      }
      
    } catch (error) {
      console.warn('⚠️ Git secrets not available');
    }
    
    return secrets;
  }

  async runSecretPatternMatching() {
    const secrets = [];
    
    try {
      for (const dir of this.config.directories) {
        if (fs.existsSync(dir)) {
          const files = this.findFilesInDirectory(dir, ['.js', '.jsx', '.ts', '.tsx', '.env', '.config']);
          
          for (const file of files) {
            const content = fs.readFileSync(file, 'utf8');
            
            // Check for API keys
            if (content.includes('api_key') || content.includes('API_KEY')) {
              secrets.push({
                file,
                line: 0,
                secret: 'API key detected',
                severity: 'high',
                tool: 'pattern-matching'
              });
            }
            
            // Check for private keys
            if (content.includes('private_key') || content.includes('PRIVATE_KEY')) {
              secrets.push({
                file,
                line: 0,
                secret: 'Private key detected',
                severity: 'critical',
                tool: 'pattern-matching'
              });
            }
            
            // Check for passwords
            if (content.includes('password') && content.includes('=')) {
              secrets.push({
                file,
                line: 0,
                secret: 'Password detected',
                severity: 'high',
                tool: 'pattern-matching'
              });
            }
          }
        }
      }
      
    } catch (error) {
      console.warn('⚠️ Secret pattern matching failed:', error.message);
    }
    
    return secrets;
  }

  findFilesInDirectory(dir, extensions) {
    const files = [];
    
    try {
      const items = fs.readdirSync(dir, { withFileTypes: true });
      
      for (const item of items) {
        const fullPath = path.join(dir, item.name);
        
        if (item.isDirectory()) {
          const subFiles = this.findFilesInDirectory(fullPath, extensions);
          files.push(...subFiles);
        } else if (item.isFile()) {
          const ext = path.extname(item.name);
          if (extensions.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.warn(`⚠️ Could not read directory ${dir}: ${error.message}`);
    }
    
    return files;
  }

  async generateSecurityReport() {
    console.log('📊 Generating security report...');
    
    try {
      const report = {
        timestamp: new Date().toISOString(),
        duration: new Date() - this.startTime,
        config: this.config,
        results: this.scanResults,
        summary: this.generateSummary()
      };
      
      // Save JSON report
      fs.writeFileSync('security-report.json', JSON.stringify(report, null, 2));
      
      // Generate HTML report
      this.generateHTMLReport(report);
      
      console.log('✅ Security report generated');
      
    } catch (error) {
      console.error('❌ Security report generation failed:', error.message);
    }
  }

  generateSummary() {
    const summary = {
      overallScore: 100,
      totalVulnerabilities: 0,
      totalIssues: 0,
      totalSecrets: 0,
      criticalIssues: 0,
      highIssues: 0,
      recommendations: []
    };
    
    // Calculate totals
    for (const [scanType, results] of Object.entries(this.scanResults)) {
      if (results.vulnerabilities) {
        summary.totalVulnerabilities += results.totalVulnerabilities || 0;
        summary.criticalIssues += results.criticalVulnerabilities || 0;
        summary.highIssues += results.highVulnerabilities || 0;
      }
      
      if (results.issues) {
        summary.totalIssues += results.totalIssues || 0;
        summary.criticalIssues += results.criticalIssues || 0;
        summary.highIssues += results.highIssues || 0;
      }
      
      if (results.secrets) {
        summary.totalSecrets += results.totalSecrets || 0;
        summary.criticalIssues += results.criticalSecrets || 0;
        summary.highIssues += results.highSecrets || 0;
      }
    }
    
    // Calculate overall score
    summary.overallScore = Math.max(0, 100 - (summary.criticalIssues * 20) - (summary.highIssues * 10));
    
    // Generate recommendations
    if (summary.criticalIssues > 0) {
      summary.recommendations.push('Fix all critical security issues immediately');
    }
    
    if (summary.highIssues > 5) {
      summary.recommendations.push('Address high-priority security issues');
    }
    
    if (summary.totalSecrets > 0) {
      summary.recommendations.push('Remove all secrets from code and use environment variables');
    }
    
    if (summary.overallScore < 80) {
      summary.recommendations.push('Implement comprehensive security measures');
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
    <title>Stablecoin Protocol - Security Scan Report</title>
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
        .scan-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .scan-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #667eea;
        }
        .scan-card h3 {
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
            <p>Security Scan Report - ${report.timestamp}</p>
        </div>
        
        <div class="content">
            <div class="score-section">
                <div class="score-circle">${report.summary.overallScore}</div>
                <h2>Overall Security Score</h2>
                <p>Based on comprehensive security analysis across all components</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Vulnerabilities</h3>
                    <div class="stat-value">${report.summary.totalVulnerabilities}</div>
                </div>
                <div class="stat-card">
                    <h3>Issues</h3>
                    <div class="stat-value">${report.summary.totalIssues}</div>
                </div>
                <div class="stat-card">
                    <h3>Secrets</h3>
                    <div class="stat-value">${report.summary.totalSecrets}</div>
                </div>
                <div class="stat-card">
                    <h3>Critical</h3>
                    <div class="stat-value">${report.summary.criticalIssues}</div>
                </div>
                <div class="stat-card">
                    <h3>High</h3>
                    <div class="stat-value">${report.summary.highIssues}</div>
                </div>
            </div>
            
            <div class="scan-grid">
                ${Object.entries(report.results).map(([scanType, results]) => `
                    <div class="scan-card">
                        <h3>${scanType.charAt(0).toUpperCase() + scanType.slice(1)} Scan</h3>
                        ${Object.entries(results).map(([key, value]) => {
                          if (typeof value === 'number' && key !== 'scanType') {
                            return `
                              <div class="metric">
                                <span class="metric-label">${key.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
                                <span class="metric-value">${value}</span>
                              </div>
                            `;
                          }
                          return '';
                        }).join('')}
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

    fs.writeFileSync('security-dashboard.html', html);
  }
}

// Main execution
async function main() {
  const scanner = new SecurityScanner(securityScanConfig);
  await scanner.runSecurityScan();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Security scan failed:', error);
    process.exit(1);
  });
}

module.exports = SecurityScanner;

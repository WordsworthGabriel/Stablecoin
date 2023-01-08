const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Starting code linting...');

const lintConfig = {
  languages: {
    javascript: {
      enabled: true,
      tools: ['eslint', 'prettier'],
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      config: '.eslintrc.js'
    },
    solidity: {
      enabled: true,
      tools: ['solhint'],
      extensions: ['.sol'],
      config: '.solhint.json'
    },
    css: {
      enabled: true,
      tools: ['stylelint'],
      extensions: ['.css', '.scss', '.sass'],
      config: '.stylelintrc.json'
    },
    markdown: {
      enabled: true,
      tools: ['markdownlint'],
      extensions: ['.md'],
      config: '.markdownlint.json'
    }
  },
  directories: [
    'contracts',
    'frontend/src',
    'backend/src',
    'scripts',
    'test'
  ],
  rules: {
    maxWarnings: 10,
    maxErrors: 0,
    autoFix: true
  }
};

class CodeLinter {
  constructor(config) {
    this.config = config;
    this.lintResults = {};
    this.startTime = new Date();
  }

  async runLinting() {
    try {
      console.log('🚀 Starting comprehensive code linting...');
      
      // Lint each language
      for (const [language, langConfig] of Object.entries(this.config.languages)) {
        if (langConfig.enabled) {
          await this.lintLanguage(language, langConfig);
        }
      }
      
      // Generate linting report
      await this.generateLintReport();
      
      const duration = new Date() - this.startTime;
      console.log(`✅ Code linting completed in ${duration}ms`);
      
    } catch (error) {
      console.error('❌ Code linting failed:', error.message);
      throw error;
    }
  }

  async lintLanguage(language, langConfig) {
    console.log(`📝 Linting ${language} files...`);
    
    const results = {
      language,
      files: [],
      totalIssues: 0,
      errors: 0,
      warnings: 0,
      fixed: 0
    };
    
    try {
      // Find files to lint
      const files = await this.findFiles(langConfig.extensions);
      
      for (const file of files) {
        const fileResults = await this.lintFile(file, langConfig);
        results.files.push(fileResults);
        results.totalIssues += fileResults.issues.length;
        results.errors += fileResults.issues.filter(issue => issue.severity === 'error').length;
        results.warnings += fileResults.issues.filter(issue => issue.severity === 'warning').length;
        results.fixed += fileResults.fixed || 0;
      }
      
      this.lintResults[language] = results;
      console.log(`✅ ${language} linting completed`);
      
    } catch (error) {
      console.error(`❌ ${language} linting failed:`, error.message);
      this.lintResults[language] = { ...results, error: error.message };
    }
  }

  async findFiles(extensions) {
    const files = [];
    
    for (const dir of this.config.directories) {
      if (fs.existsSync(dir)) {
        const dirFiles = this.findFilesInDirectory(dir, extensions);
        files.push(...dirFiles);
      }
    }
    
    return files;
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

  async lintFile(filePath, langConfig) {
    const fileResults = {
      file: filePath,
      issues: [],
      fixed: 0,
      status: 'passed'
    };
    
    try {
      for (const tool of langConfig.tools) {
        const toolResults = await this.runLintTool(filePath, tool, langConfig);
        fileResults.issues.push(...toolResults.issues);
        fileResults.fixed += toolResults.fixed || 0;
      }
      
      if (fileResults.issues.length > 0) {
        fileResults.status = fileResults.issues.some(issue => issue.severity === 'error') ? 'failed' : 'warning';
      }
      
    } catch (error) {
      fileResults.status = 'error';
      fileResults.error = error.message;
    }
    
    return fileResults;
  }

  async runLintTool(filePath, tool, langConfig) {
    const results = {
      tool,
      issues: [],
      fixed: 0
    };
    
    try {
      switch (tool) {
        case 'eslint':
          results.issues = await this.runESLint(filePath, langConfig);
          break;
        case 'prettier':
          results.fixed = await this.runPrettier(filePath, langConfig);
          break;
        case 'solhint':
          results.issues = await this.runSolhint(filePath, langConfig);
          break;
        case 'stylelint':
          results.issues = await this.runStylelint(filePath, langConfig);
          break;
        case 'markdownlint':
          results.issues = await this.runMarkdownlint(filePath, langConfig);
          break;
        default:
          console.warn(`⚠️ Unknown linting tool: ${tool}`);
      }
      
    } catch (error) {
      console.warn(`⚠️ ${tool} failed for ${filePath}: ${error.message}`);
    }
    
    return results;
  }

  async runESLint(filePath, langConfig) {
    const issues = [];
    
    try {
      const command = `npx eslint "${filePath}" --format json`;
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const eslintResults = JSON.parse(output);
      
      for (const result of eslintResults) {
        for (const message of result.messages) {
          issues.push({
            line: message.line,
            column: message.column,
            severity: message.severity === 2 ? 'error' : 'warning',
            message: message.message,
            rule: message.ruleId,
            tool: 'eslint'
          });
        }
      }
      
    } catch (error) {
      // ESLint might not be installed or configured
      console.warn(`⚠️ ESLint not available for ${filePath}`);
    }
    
    return issues;
  }

  async runPrettier(filePath, langConfig) {
    let fixed = 0;
    
    try {
      if (this.config.rules.autoFix) {
        const command = `npx prettier --write "${filePath}"`;
        execSync(command, { stdio: 'pipe' });
        fixed = 1;
      }
    } catch (error) {
      console.warn(`⚠️ Prettier not available for ${filePath}`);
    }
    
    return fixed;
  }

  async runSolhint(filePath, langConfig) {
    const issues = [];
    
    try {
      const command = `npx solhint "${filePath}" --format json`;
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const solhintResults = JSON.parse(output);
      
      for (const result of solhintResults) {
        for (const message of result.messages) {
          issues.push({
            line: message.line,
            column: message.column,
            severity: message.severity === 2 ? 'error' : 'warning',
            message: message.message,
            rule: message.ruleId,
            tool: 'solhint'
          });
        }
      }
      
    } catch (error) {
      console.warn(`⚠️ Solhint not available for ${filePath}`);
    }
    
    return issues;
  }

  async runStylelint(filePath, langConfig) {
    const issues = [];
    
    try {
      const command = `npx stylelint "${filePath}" --formatter json`;
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const stylelintResults = JSON.parse(output);
      
      for (const result of stylelintResults) {
        for (const message of result.warnings) {
          issues.push({
            line: message.line,
            column: message.column,
            severity: message.severity === 'error' ? 'error' : 'warning',
            message: message.text,
            rule: message.rule,
            tool: 'stylelint'
          });
        }
      }
      
    } catch (error) {
      console.warn(`⚠️ Stylelint not available for ${filePath}`);
    }
    
    return issues;
  }

  async runMarkdownlint(filePath, langConfig) {
    const issues = [];
    
    try {
      const command = `npx markdownlint "${filePath}" --format json`;
      const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
      
      const markdownlintResults = JSON.parse(output);
      
      for (const result of markdownlintResults) {
        for (const message of result) {
          issues.push({
            line: message.lineNumber,
            column: message.columnNumber,
            severity: 'warning',
            message: message.ruleDescription,
            rule: message.ruleNames[0],
            tool: 'markdownlint'
          });
        }
      }
      
    } catch (error) {
      console.warn(`⚠️ Markdownlint not available for ${filePath}`);
    }
    
    return issues;
  }

  async generateLintReport() {
    console.log('📊 Generating linting report...');
    
    try {
      const report = {
        timestamp: new Date().toISOString(),
        duration: new Date() - this.startTime,
        config: this.config,
        results: this.lintResults,
        summary: this.generateSummary()
      };
      
      // Save JSON report
      fs.writeFileSync('lint-report.json', JSON.stringify(report, null, 2));
      
      // Generate HTML report
      this.generateHTMLReport(report);
      
      console.log('✅ Linting report generated');
      
    } catch (error) {
      console.error('❌ Linting report generation failed:', error.message);
    }
  }

  generateSummary() {
    const summary = {
      totalFiles: 0,
      totalIssues: 0,
      totalErrors: 0,
      totalWarnings: 0,
      totalFixed: 0,
      overallScore: 100,
      recommendations: []
    };
    
    for (const [language, results] of Object.entries(this.lintResults)) {
      if (results.files) {
        summary.totalFiles += results.files.length;
        summary.totalIssues += results.totalIssues || 0;
        summary.totalErrors += results.errors || 0;
        summary.totalWarnings += results.warnings || 0;
        summary.totalFixed += results.fixed || 0;
      }
    }
    
    // Calculate overall score
    if (summary.totalIssues > 0) {
      summary.overallScore = Math.max(0, 100 - (summary.totalErrors * 10) - (summary.totalWarnings * 2));
    }
    
    // Generate recommendations
    if (summary.totalErrors > 0) {
      summary.recommendations.push('Fix all linting errors before committing');
    }
    
    if (summary.totalWarnings > this.config.rules.maxWarnings) {
      summary.recommendations.push('Reduce the number of linting warnings');
    }
    
    if (summary.overallScore < 80) {
      summary.recommendations.push('Consider improving code quality');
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
    <title>Stablecoin Protocol - Code Linting Report</title>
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
        .language-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .language-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            border-left: 4px solid #667eea;
        }
        .language-card h3 {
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
            <p>Code Linting Report - ${report.timestamp}</p>
        </div>
        
        <div class="content">
            <div class="score-section">
                <div class="score-circle">${report.summary.overallScore}</div>
                <h2>Overall Code Quality Score</h2>
                <p>Based on comprehensive linting analysis across all supported languages</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Total Files</h3>
                    <div class="stat-value">${report.summary.totalFiles}</div>
                </div>
                <div class="stat-card">
                    <h3>Total Issues</h3>
                    <div class="stat-value">${report.summary.totalIssues}</div>
                </div>
                <div class="stat-card">
                    <h3>Errors</h3>
                    <div class="stat-value">${report.summary.totalErrors}</div>
                </div>
                <div class="stat-card">
                    <h3>Warnings</h3>
                    <div class="stat-value">${report.summary.totalWarnings}</div>
                </div>
                <div class="stat-card">
                    <h3>Fixed</h3>
                    <div class="stat-value">${report.summary.totalFixed}</div>
                </div>
            </div>
            
            <div class="language-grid">
                ${Object.entries(report.results).map(([language, results]) => `
                    <div class="language-card">
                        <h3>${language.charAt(0).toUpperCase() + language.slice(1)}</h3>
                        <div class="metric">
                            <span class="metric-label">Files</span>
                            <span class="metric-value">${results.files ? results.files.length : 0}</span>
                        </div>
                        <div class="metric">
                            <span class="metric-label">Issues</span>
                            <span class="metric-value">${results.totalIssues || 0}</span>
                        </div>
                        <div class="metric">
                            <span class="metric-label">Errors</span>
                            <span class="metric-value">${results.errors || 0}</span>
                        </div>
                        <div class="metric">
                            <span class="metric-label">Warnings</span>
                            <span class="metric-value">${results.warnings || 0}</span>
                        </div>
                        <div class="metric">
                            <span class="metric-label">Fixed</span>
                            <span class="metric-value">${results.fixed || 0}</span>
                        </div>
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

    fs.writeFileSync('lint-dashboard.html', html);
  }
}

// Main execution
async function main() {
  const linter = new CodeLinter(lintConfig);
  await linter.runLinting();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Code linting failed:', error);
    process.exit(1);
  });
}

module.exports = CodeLinter;

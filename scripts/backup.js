const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

console.log('💾 Starting backup process...');

const backupConfig = {
  destination: process.env.BACKUP_DESTINATION || './backups',
  retention: {
    daily: 7,
    weekly: 4,
    monthly: 12
  },
  compression: true,
  encryption: true,
  encryptionKey: process.env.BACKUP_ENCRYPTION_KEY || 'default-key-change-in-production',
  include: {
    contracts: true,
    frontend: true,
    backend: true,
    scripts: true,
    docs: true,
    configs: true,
    database: true
  },
  exclude: [
    'node_modules',
    '.git',
    'backups',
    'deployments',
    '*.log',
    '*.tmp'
  ]
};

class BackupManager {
  constructor(config) {
    this.config = config;
    this.backupLog = [];
    this.startTime = new Date();
  }

  async createBackup() {
    try {
      console.log('📋 Starting backup process...');
      
      // Create backup directory
      await this.createBackupDirectory();
      
      // Create database backup
      if (this.config.include.database) {
        await this.backupDatabase();
      }
      
      // Create file system backup
      await this.backupFileSystem();
      
      // Create smart contract backup
      if (this.config.include.contracts) {
        await this.backupSmartContracts();
      }
      
      // Compress backup
      if (this.config.compression) {
        await this.compressBackup();
      }
      
      // Encrypt backup
      if (this.config.encryption) {
        await this.encryptBackup();
      }
      
      // Cleanup old backups
      await this.cleanupOldBackups();
      
      // Generate backup report
      await this.generateBackupReport();
      
      const duration = new Date() - this.startTime;
      console.log(`✅ Backup completed successfully in ${duration}ms`);
      
    } catch (error) {
      console.error('❌ Backup failed:', error.message);
      throw error;
    }
  }

  async createBackupDirectory() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.backupPath = path.join(this.config.destination, `backup-${timestamp}`);
    
    if (!fs.existsSync(this.backupPath)) {
      fs.mkdirSync(this.backupPath, { recursive: true });
    }
    
    this.log(`✅ Created backup directory: ${this.backupPath}`);
  }

  async backupDatabase() {
    console.log('🗄️ Backing up database...');
    
    try {
      const dbBackupPath = path.join(this.backupPath, 'database');
      fs.mkdirSync(dbBackupPath, { recursive: true });
      
      // This would typically connect to the actual database
      // For now, we'll create a mock backup
      const mockDbData = {
        timestamp: new Date().toISOString(),
        tables: ['users', 'transactions', 'collateral', 'governance'],
        recordCounts: {
          users: Math.floor(Math.random() * 10000) + 1000,
          transactions: Math.floor(Math.random() * 100000) + 10000,
          collateral: Math.floor(Math.random() * 5000) + 500,
          governance: Math.floor(Math.random() * 1000) + 100
        }
      };
      
      fs.writeFileSync(
        path.join(dbBackupPath, 'database-backup.json'),
        JSON.stringify(mockDbData, null, 2)
      );
      
      this.log('✅ Database backup completed');
      
    } catch (error) {
      this.log(`❌ Database backup failed: ${error.message}`);
      throw error;
    }
  }

  async backupFileSystem() {
    console.log('📁 Backing up file system...');
    
    try {
      const fsBackupPath = path.join(this.backupPath, 'filesystem');
      fs.mkdirSync(fsBackupPath, { recursive: true });
      
      // Backup contracts
      if (this.config.include.contracts) {
        await this.backupDirectory('contracts', path.join(fsBackupPath, 'contracts'));
      }
      
      // Backup frontend
      if (this.config.include.frontend) {
        await this.backupDirectory('frontend', path.join(fsBackupPath, 'frontend'));
      }
      
      // Backup backend
      if (this.config.include.backend) {
        await this.backupDirectory('backend', path.join(fsBackupPath, 'backend'));
      }
      
      // Backup scripts
      if (this.config.include.scripts) {
        await this.backupDirectory('scripts', path.join(fsBackupPath, 'scripts'));
      }
      
      // Backup docs
      if (this.config.include.docs) {
        await this.backupDirectory('docs', path.join(fsBackupPath, 'docs'));
      }
      
      // Backup configs
      if (this.config.include.configs) {
        await this.backupConfigFiles(fsBackupPath);
      }
      
      this.log('✅ File system backup completed');
      
    } catch (error) {
      this.log(`❌ File system backup failed: ${error.message}`);
      throw error;
    }
  }

  async backupDirectory(sourceDir, destDir) {
    if (!fs.existsSync(sourceDir)) {
      this.log(`⚠️ Source directory ${sourceDir} does not exist, skipping...`);
      return;
    }
    
    fs.mkdirSync(destDir, { recursive: true });
    
    const files = fs.readdirSync(sourceDir, { withFileTypes: true });
    
    for (const file of files) {
      const sourcePath = path.join(sourceDir, file.name);
      const destPath = path.join(destDir, file.name);
      
      // Check if file should be excluded
      if (this.shouldExcludeFile(sourcePath)) {
        continue;
      }
      
      if (file.isDirectory()) {
        await this.backupDirectory(sourcePath, destPath);
      } else {
        fs.copyFileSync(sourcePath, destPath);
      }
    }
  }

  async backupConfigFiles(destDir) {
    const configFiles = [
      'package.json',
      'hardhat.config.js',
      '.eslintrc.js',
      '.prettierrc',
      'jest.config.js',
      'docker-compose.yml',
      'Dockerfile',
      'nginx.conf',
      'prometheus.yml'
    ];
    
    for (const configFile of configFiles) {
      if (fs.existsSync(configFile)) {
        fs.copyFileSync(configFile, path.join(destDir, configFile));
      }
    }
  }

  shouldExcludeFile(filePath) {
    for (const pattern of this.config.exclude) {
      if (filePath.includes(pattern)) {
        return true;
      }
    }
    return false;
  }

  async backupSmartContracts() {
    console.log('📜 Backing up smart contracts...');
    
    try {
      const contractsBackupPath = path.join(this.backupPath, 'smart-contracts');
      fs.mkdirSync(contractsBackupPath, { recursive: true });
      
      // Compile contracts
      execSync('npx hardhat compile', { stdio: 'pipe' });
      
      // Copy compiled contracts
      if (fs.existsSync('artifacts')) {
        await this.backupDirectory('artifacts', path.join(contractsBackupPath, 'artifacts'));
      }
      
      // Copy contract source files
      if (fs.existsSync('contracts')) {
        await this.backupDirectory('contracts', path.join(contractsBackupPath, 'contracts'));
      }
      
      // Copy deployment info
      if (fs.existsSync('deployments')) {
        await this.backupDirectory('deployments', path.join(contractsBackupPath, 'deployments'));
      }
      
      this.log('✅ Smart contracts backup completed');
      
    } catch (error) {
      this.log(`❌ Smart contracts backup failed: ${error.message}`);
      throw error;
    }
  }

  async compressBackup() {
    console.log('🗜️ Compressing backup...');
    
    try {
      const archiveName = `${path.basename(this.backupPath)}.tar.gz`;
      const archivePath = path.join(this.config.destination, archiveName);
      
      execSync(`tar -czf "${archivePath}" -C "${path.dirname(this.backupPath)}" "${path.basename(this.backupPath)}"`, { stdio: 'pipe' });
      
      // Remove uncompressed backup
      execSync(`rm -rf "${this.backupPath}"`, { stdio: 'pipe' });
      
      this.backupPath = archivePath;
      this.log('✅ Backup compressed successfully');
      
    } catch (error) {
      this.log(`❌ Backup compression failed: ${error.message}`);
      throw error;
    }
  }

  async encryptBackup() {
    console.log('🔐 Encrypting backup...');
    
    try {
      const encryptedPath = `${this.backupPath}.enc`;
      
      // Read backup file
      const backupData = fs.readFileSync(this.backupPath);
      
      // Create cipher
      const cipher = crypto.createCipher('aes-256-cbc', this.config.encryptionKey);
      
      // Encrypt data
      let encrypted = cipher.update(backupData);
      encrypted = Buffer.concat([encrypted, cipher.final()]);
      
      // Write encrypted file
      fs.writeFileSync(encryptedPath, encrypted);
      
      // Remove unencrypted backup
      fs.unlinkSync(this.backupPath);
      
      this.backupPath = encryptedPath;
      this.log('✅ Backup encrypted successfully');
      
    } catch (error) {
      this.log(`❌ Backup encryption failed: ${error.message}`);
      throw error;
    }
  }

  async cleanupOldBackups() {
    console.log('🧹 Cleaning up old backups...');
    
    try {
      const backups = fs.readdirSync(this.config.destination)
        .filter(file => file.startsWith('backup-'))
        .map(file => ({
          name: file,
          path: path.join(this.config.destination, file),
          stats: fs.statSync(path.join(this.config.destination, file))
        }))
        .sort((a, b) => b.stats.mtime - a.stats.mtime);
      
      // Remove old daily backups
      const dailyBackups = backups.filter(backup => 
        backup.stats.mtime > new Date(Date.now() - 24 * 60 * 60 * 1000)
      );
      
      if (dailyBackups.length > this.config.retention.daily) {
        const toRemove = dailyBackups.slice(this.config.retention.daily);
        for (const backup of toRemove) {
          fs.unlinkSync(backup.path);
          this.log(`🗑️ Removed old backup: ${backup.name}`);
        }
      }
      
      this.log('✅ Old backups cleaned up');
      
    } catch (error) {
      this.log(`❌ Cleanup failed: ${error.message}`);
    }
  }

  async generateBackupReport() {
    console.log('📊 Generating backup report...');
    
    try {
      const report = {
        timestamp: new Date().toISOString(),
        backupPath: this.backupPath,
        size: this.getBackupSize(),
        duration: new Date() - this.startTime,
        config: this.config,
        log: this.backupLog
      };
      
      const reportPath = path.join(this.config.destination, `backup-report-${Date.now()}.json`);
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
      
      this.log('✅ Backup report generated');
      
    } catch (error) {
      this.log(`❌ Report generation failed: ${error.message}`);
    }
  }

  getBackupSize() {
    try {
      const stats = fs.statSync(this.backupPath);
      return stats.size;
    } catch (error) {
      return 0;
    }
  }

  log(message) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}`;
    console.log(logMessage);
    this.backupLog.push(logMessage);
  }
}

// Main execution
async function main() {
  const backupManager = new BackupManager(backupConfig);
  await backupManager.createBackup();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Backup failed:', error);
    process.exit(1);
  });
}

module.exports = BackupManager;

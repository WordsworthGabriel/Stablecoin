const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Backup Script
 * Creates comprehensive backups of the project
 */

const backupDir = path.join(__dirname, '..', 'backups');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

async function createBackup() {
  console.log('💾 Starting backup process...\n');

  try {
    // Create backup directory
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const backupPath = path.join(backupDir, `backup-${timestamp}`);
    fs.mkdirSync(backupPath, { recursive: true });

    console.log(`📁 Backup directory: ${backupPath}`);

    // Backup source code
    console.log('📦 Backing up source code...');
    const sourceBackup = path.join(backupPath, 'source');
    fs.mkdirSync(sourceBackup, { recursive: true });

    // Copy important directories
    const dirsToBackup = [
      'contracts',
      'frontend/src',
      'backend/src',
      'test',
      'scripts',
      'docs'
    ];

    for (const dir of dirsToBackup) {
      const sourceDir = path.join(__dirname, '..', dir);
      if (fs.existsSync(sourceDir)) {
        const destDir = path.join(sourceBackup, dir);
        execSync(`cp -r "${sourceDir}" "${destDir}"`, { stdio: 'inherit' });
        console.log(`✅ Backed up ${dir}`);
      }
    }

    // Copy important files
    const filesToBackup = [
      'package.json',
      'hardhat.config.js',
      'docker-compose.yml',
      'README.md',
      'LICENSE'
    ];

    for (const file of filesToBackup) {
      const sourceFile = path.join(__dirname, '..', file);
      if (fs.existsSync(sourceFile)) {
        const destFile = path.join(sourceBackup, file);
        fs.copyFileSync(sourceFile, destFile);
        console.log(`✅ Backed up ${file}`);
      }
    }

    // Backup configuration files
    console.log('⚙️ Backing up configuration files...');
    const configBackup = path.join(backupPath, 'config');
    fs.mkdirSync(configBackup, { recursive: true });

    const configFiles = [
      '.eslintrc.js',
      '.prettierrc',
      'prometheus.yml',
      'nginx.conf'
    ];

    for (const file of configFiles) {
      const sourceFile = path.join(__dirname, '..', file);
      if (fs.existsSync(sourceFile)) {
        const destFile = path.join(configBackup, file);
        fs.copyFileSync(sourceFile, destFile);
        console.log(`✅ Backed up ${file}`);
      }
    }

    // Backup deployment info
    console.log('🚀 Backing up deployment information...');
    const deploymentsDir = path.join(__dirname, '..', 'deployments');
    if (fs.existsSync(deploymentsDir)) {
      const destDeployments = path.join(backupPath, 'deployments');
      execSync(`cp -r "${deploymentsDir}" "${destDeployments}"`, { stdio: 'inherit' });
      console.log('✅ Backed up deployment information');
    }

    // Create git archive
    console.log('📚 Creating git archive...');
    const gitArchivePath = path.join(backupPath, 'git-archive.tar.gz');
    try {
      execSync(`git archive --format=tar.gz HEAD -o "${gitArchivePath}"`, { stdio: 'inherit' });
      console.log('✅ Created git archive');
    } catch (error) {
      console.log('⚠️ Git archive creation failed:', error.message);
    }

    // Create database backup (if applicable)
    console.log('🗄️ Creating database backup...');
    const dbBackup = path.join(backupPath, 'database');
    fs.mkdirSync(dbBackup, { recursive: true });

    // MongoDB backup
    try {
      execSync('mongodump --out ' + dbBackup, { stdio: 'inherit' });
      console.log('✅ MongoDB backup created');
    } catch (error) {
      console.log('⚠️ MongoDB backup failed:', error.message);
    }

    // Create backup manifest
    const manifest = {
      timestamp: new Date().toISOString(),
      version: require('../package.json').version || '1.0.0',
      gitCommit: getGitCommit(),
      gitBranch: getGitBranch(),
      backupType: 'full',
      contents: {
        sourceCode: true,
        configuration: true,
        deployments: true,
        gitArchive: true,
        database: true
      },
      size: getDirectorySize(backupPath)
    };

    const manifestPath = path.join(backupPath, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    // Create compressed archive
    console.log('🗜️ Creating compressed archive...');
    const archivePath = path.join(backupDir, `backup-${timestamp}.tar.gz`);
    execSync(`tar -czf "${archivePath}" -C "${backupPath}" .`, { stdio: 'inherit' });

    // Clean up temporary directory
    execSync(`rm -rf "${backupPath}"`, { stdio: 'inherit' });

    console.log('\n✅ Backup completed successfully!');
    console.log(`📦 Archive created: ${archivePath}`);
    console.log(`📊 Archive size: ${formatBytes(getFileSize(archivePath))}`);

    // Clean up old backups (keep last 10)
    console.log('🧹 Cleaning up old backups...');
    const backupFiles = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('backup-') && file.endsWith('.tar.gz'))
      .sort()
      .reverse();

    if (backupFiles.length > 10) {
      const filesToDelete = backupFiles.slice(10);
      for (const file of filesToDelete) {
        fs.unlinkSync(path.join(backupDir, file));
        console.log(`🗑️ Deleted old backup: ${file}`);
      }
    }

    console.log('🎉 Backup process completed!');

  } catch (error) {
    console.error('❌ Backup failed:', error.message);
    process.exit(1);
  }
}

function getGitCommit() {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch (error) {
    return 'unknown';
  }
}

function getGitBranch() {
  try {
    return execSync('git branch --show-current', { encoding: 'utf8' }).trim();
  } catch (error) {
    return 'unknown';
  }
}

function getDirectorySize(dirPath) {
  let totalSize = 0;
  
  function calculateSize(itemPath) {
    const stats = fs.statSync(itemPath);
    if (stats.isDirectory()) {
      const files = fs.readdirSync(itemPath);
      for (const file of files) {
        calculateSize(path.join(itemPath, file));
      }
    } else {
      totalSize += stats.size;
    }
  }
  
  calculateSize(dirPath);
  return totalSize;
}

function getFileSize(filePath) {
  return fs.statSync(filePath).size;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Run backup
createBackup();

#!/usr/bin/env node

/**
 * Script to sync shared-database to each backend service
 * This ensures each backend has its own copy for deployment
 * 
 * Usage: node scripts/sync-shared-database.js
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const sharedDbPath = path.join(rootDir, 'shared-database');

// Backend services that need shared-database copies
const backendServices = [
  'client/backend',
  'admin/backend',
];

// Files/directories to copy from shared-database
const filesToCopy = [
  'prisma/schema.prisma',
  'prisma/migrations',
  'package.json',
  'package-lock.json', // Required for npm ci
];

// Optional files (warn but don't fail if missing)
const optionalFiles = [
  'prisma/migration_lock.toml',
];

// Files/directories to exclude from copying
const excludePatterns = [
  'node_modules',
  'prisma/generated',
  'docs',
  '.git',
  '.DS_Store',
];

/**
 * Check if a path should be excluded
 */
function shouldExclude(filePath) {
  return excludePatterns.some(pattern => filePath.includes(pattern));
}

/**
 * Copy a file or directory recursively
 */
function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  
  if (stat.isDirectory()) {
    // Create destination directory
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    // Copy contents
    const entries = fs.readdirSync(src);
    for (const entry of entries) {
      const srcPath = path.join(src, entry);
      const destPath = path.join(dest, entry);
      
      // Skip excluded patterns
      if (shouldExclude(srcPath)) {
        continue;
      }
      
      copyRecursive(srcPath, destPath);
    }
  } else {
    // Copy file
    const destDir = path.dirname(dest);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    fs.copyFileSync(src, dest);
  }
}

/**
 * Sync shared-database to a backend service
 */
function syncToBackend(backendPath) {
  const backendFullPath = path.join(rootDir, backendPath);
  const targetPath = path.join(backendFullPath, 'shared-database');
  
  if (!fs.existsSync(backendFullPath)) {
    console.warn(`⚠️  Backend service not found: ${backendPath}`);
    return false;
  }
  
  // Remove existing copy if it exists
  if (fs.existsSync(targetPath)) {
    fs.rmSync(targetPath, { recursive: true, force: true });
  }
  
  // Create target directory
  fs.mkdirSync(targetPath, { recursive: true });
  
  // Copy each file/directory
  let copiedCount = 0;
  for (const item of filesToCopy) {
    const srcPath = path.join(sharedDbPath, item);
    const destPath = path.join(targetPath, item);
    
    if (!fs.existsSync(srcPath)) {
      console.warn(`⚠️  Source not found: ${item}`);
      continue;
    }
    
    try {
      copyRecursive(srcPath, destPath);
      copiedCount++;
    } catch (error) {
      console.error(`❌ Failed to copy ${item}:`, error.message);
      return false;
    }
  }
  
  // Copy optional files (warn but don't fail if missing)
  for (const item of optionalFiles) {
    const srcPath = path.join(sharedDbPath, item);
    const destPath = path.join(targetPath, item);
    
    if (fs.existsSync(srcPath)) {
      try {
        copyRecursive(srcPath, destPath);
        copiedCount++;
      } catch (error) {
        console.warn(`⚠️  Failed to copy optional file ${item}:`, error.message);
      }
    }
  }
  
  console.log(`✅ Synced shared-database to ${backendPath} (${copiedCount} items)`);
  return true;
}

/**
 * Main execution
 */
function main() {
  console.log('🔄 Syncing shared-database to backend services...\n');
  
  if (!fs.existsSync(sharedDbPath)) {
    console.error('❌ shared-database directory not found!');
    process.exit(1);
  }
  
  let successCount = 0;
  for (const backend of backendServices) {
    if (syncToBackend(backend)) {
      successCount++;
    }
  }
  
  console.log(`\n✨ Sync complete: ${successCount}/${backendServices.length} services updated`);
  
  // Exit successfully even if some backend services are missing
  // Only fail if shared-database itself doesn't exist (checked earlier)
  process.exit(0);
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { syncToBackend, main };


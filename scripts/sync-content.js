#!/usr/bin/env node

/**
 * Sync content files from source to frontend projects
 * This script copies content files from content/ directory to each frontend's src/content/ directory
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT_DIR, 'content');
const FRONTENDS = [
  {
    name: 'client',
    source: path.join(CONTENT_DIR, 'frontend'),
    destination: path.join(ROOT_DIR, 'client', 'frontend', 'src', 'content'),
  },
  {
    name: 'admin',
    source: path.join(CONTENT_DIR, 'backend'),
    destination: path.join(ROOT_DIR, 'admin', 'frontend', 'src', 'content'),
  },
  {
    name: 'website',
    source: path.join(CONTENT_DIR, 'website'),
    destination: path.join(ROOT_DIR, 'client', 'website', 'src', 'content'),
  },
];

function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`Created directory: ${dirPath}`);
  }
}

function copyFile(source, destination) {
  try {
    fs.copyFileSync(source, destination);
    console.log(`✓ Copied: ${path.basename(source)}`);
    return true;
  } catch (error) {
    console.error(`✗ Failed to copy ${source}:`, error.message);
    return false;
  }
}

function syncContent(frontend) {
  console.log(`\n📦 Syncing content for ${frontend.name} frontend...`);
  
  if (!fs.existsSync(frontend.source)) {
    console.warn(`⚠ Warning: Source directory does not exist: ${frontend.source}`);
    return false;
  }

  // Ensure destination directory exists
  ensureDirectoryExists(frontend.destination);

  // Read all JSON files from source
  const files = fs.readdirSync(frontend.source).filter(file => file.endsWith('.json'));

  if (files.length === 0) {
    console.warn(`⚠ Warning: No JSON files found in ${frontend.source}`);
    return false;
  }

  let successCount = 0;
  files.forEach(file => {
    const sourceFile = path.join(frontend.source, file);
    const destFile = path.join(frontend.destination, file);
    
    if (copyFile(sourceFile, destFile)) {
      successCount++;
    }
  });

  console.log(`✓ Synced ${successCount}/${files.length} files for ${frontend.name}`);
  return successCount === files.length;
}

function main() {
  console.log('🔄 Starting content sync...\n');
  console.log(`Root directory: ${ROOT_DIR}`);
  console.log(`Content directory: ${CONTENT_DIR}\n`);

  let allSuccess = true;
  FRONTENDS.forEach(frontend => {
    const success = syncContent(frontend);
    if (!success) {
      allSuccess = false;
    }
  });

  console.log('\n' + '='.repeat(50));
  if (allSuccess) {
    console.log('✅ Content sync completed successfully!');
    process.exit(0);
  } else {
    console.log('❌ Content sync completed with errors');
    process.exit(1);
  }
}

// Run the sync
main();


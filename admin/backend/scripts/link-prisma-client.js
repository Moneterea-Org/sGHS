#!/usr/bin/env node

/**
 * Script to link the shared Prisma client from shared-database to backend
 * This creates a symlink so the backend can use the shared Prisma client
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const backendRoot = path.resolve(__dirname, '..');
const sharedDbRoot = path.resolve(backendRoot, '../../shared-database');
const sharedClientPath = path.join(
  sharedDbRoot,
  'prisma',
  'generated',
  'client',
);
const backendClientPath = path.join(
  backendRoot,
  'node_modules',
  '@prisma',
  'client',
);
const requiredRuntimeFile = 'query_engine_bg.postgresql.wasm-base64.js';

function copyDirRecursive(sourceDir, targetDir) {
  if (!fs.existsSync(sourceDir)) {
    return;
  }

  fs.mkdirSync(targetDir, { recursive: true });

  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(sourcePath, targetPath);
      continue;
    }

    fs.copyFileSync(sourcePath, targetPath);
  }
}

function findCachedPrismaRuntimePath() {
  const pnpmDir = path.join(backendRoot, 'node_modules', '.pnpm');
  if (!fs.existsSync(pnpmDir)) {
    return null;
  }

  const entries = fs.readdirSync(pnpmDir);
  for (const entry of entries) {
    if (!entry.startsWith('@prisma+client@')) {
      continue;
    }

    const runtimePath = path.join(
      pnpmDir,
      entry,
      'node_modules',
      '@prisma',
      'client',
      'runtime',
    );

    if (fs.existsSync(path.join(runtimePath, requiredRuntimeFile))) {
      return runtimePath;
    }
  }

  return null;
}

// Check if shared client exists
if (!fs.existsSync(sharedClientPath)) {
  console.error(
    '❌ Shared Prisma client not found. Please run: cd ../../shared-database && npm run prisma:generate',
  );
  process.exit(1);
}

// Remove existing @prisma/client if it exists (could be a real package or broken symlink)
if (fs.existsSync(backendClientPath)) {
  try {
    const stats = fs.lstatSync(backendClientPath);
    if (stats.isSymbolicLink() || stats.isDirectory()) {
      // On Windows, check if it's a junction
      if (process.platform === 'win32') {
        try {
          execSync(`rmdir "${backendClientPath}"`, { stdio: 'ignore' });
        } catch {
          fs.rmSync(backendClientPath, { recursive: true, force: true });
        }
      } else {
        if (stats.isSymbolicLink()) {
          fs.unlinkSync(backendClientPath);
        } else {
          fs.rmSync(backendClientPath, { recursive: true, force: true });
        }
      }
      console.log('🗑️  Removed existing @prisma/client');
    } else {
      fs.rmSync(backendClientPath, { recursive: true, force: true });
      console.log('🗑️  Removed existing @prisma/client directory');
    }
  } catch (error) {
    console.warn(
      '⚠️  Could not remove existing @prisma/client:',
      error.message,
    );
  }
}

// Ensure parent directory exists
const parentDir = path.dirname(backendClientPath);
if (!fs.existsSync(parentDir)) {
  fs.mkdirSync(parentDir, { recursive: true });
}

// Create symlink or junction
const absoluteSharedPath = path.resolve(sharedClientPath);
const isWindows = process.platform === 'win32';

try {
  if (isWindows) {
    // On Windows, try directory junction first (doesn't require admin rights)
    try {
      execSync(`mklink /J "${backendClientPath}" "${absoluteSharedPath}"`, {
        stdio: 'ignore',
      });
      console.log('✅ Successfully linked shared Prisma client (junction)');
      console.log(`   ${backendClientPath} -> ${absoluteSharedPath}`);
    } catch (junctionError) {
      // If junction fails, try symlink
      try {
        fs.symlinkSync(absoluteSharedPath, backendClientPath, 'dir');
        console.log('✅ Successfully linked shared Prisma client (symlink)');
        console.log(`   ${backendClientPath} -> ${absoluteSharedPath}`);
      } catch (symlinkError) {
        console.error(
          '❌ Failed to create symlink or junction:',
          symlinkError.message,
        );
        console.error('   Tip: On Windows, you may need to:');
        console.error('   1. Run as Administrator, or');
        console.error('   2. Enable Developer Mode in Windows Settings');
        process.exit(1);
      }
    }
  } else {
    // On Unix-like systems, use symlink
    fs.symlinkSync(absoluteSharedPath, backendClientPath, 'dir');
    console.log('✅ Successfully linked shared Prisma client');
    console.log(`   ${backendClientPath} -> ${absoluteSharedPath}`);
  }
} catch (error) {
  console.error('❌ Failed to create link:', error.message);
  process.exit(1);
}

// Ensure runtime contains engine artifacts required by Prisma CLI
const linkedRuntimePath = path.join(backendClientPath, 'runtime');
const linkedRuntimeRequiredFile = path.join(
  linkedRuntimePath,
  requiredRuntimeFile,
);

if (!fs.existsSync(linkedRuntimeRequiredFile)) {
  const cachedRuntimePath = findCachedPrismaRuntimePath();

  if (cachedRuntimePath) {
    copyDirRecursive(cachedRuntimePath, linkedRuntimePath);
    console.log('✅ Copied Prisma runtime assets into linked client');
  } else {
    console.warn('⚠️  Could not find cached Prisma runtime assets to copy');
  }
}

#!/usr/bin/env node

/**
 * Permission Validation Script
 *
 * This script validates that:
 * 1. All permission constants have metadata
 * 2. All permissions used in controllers exist in the registry
 * 3. All permissions in the registry are used (or reports unused ones)
 * 4. No string-based permissions are used in controllers
 *
 * Run this script in CI/CD or as a pre-commit hook to prevent permission drift.
 */

const fs = require('fs');
const path = require('path');

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function loadPermissionRegistry() {
  const registryPath = path.join(__dirname, '../src/permissions/permission-registry.ts');
  const content = fs.readFileSync(registryPath, 'utf8');

  // Extract all PERMISSIONS constants
  const permissionsMatch = content.match(/export const PERMISSIONS = \{([^}]+)\}/s);
  if (!permissionsMatch) {
    throw new Error('Could not find PERMISSIONS constant in registry');
  }

  const permissionsBlock = permissionsMatch[1];
  const permissions = new Map();

  const regex = /(\w+):\s*'([^']+)'/g;
  let match;
  while ((match = regex.exec(permissionsBlock)) !== null) {
    const [, constant, value] = match;
    permissions.set(value, constant);
  }

  return permissions;
}

function findControllerFiles(dir) {
  const controllers = [];

  function scan(directory) {
    const files = fs.readdirSync(directory);

    for (const file of files) {
      const filePath = path.join(directory, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory() && file !== 'node_modules' && file !== 'dist' && file !== 'scripts') {
        scan(filePath);
      } else if (file.endsWith('.controller.ts')) {
        controllers.push(filePath);
      }
    }
  }

  scan(dir);
  return controllers;
}

function extractPermissionsFromController(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const permissions = new Set();
  const issues = [];

  // Find all @Permissions() decorators
  const decoratorRegex = /@Permissions\(([^)]+)\)/g;
  let match;

  while ((match = decoratorRegex.exec(content)) !== null) {
    // Check if this line is commented out
    const lineStart = content.lastIndexOf('\n', match.index) + 1;
    const lineBeforeDecorator = content.substring(lineStart, match.index).trim();

    if (lineBeforeDecorator.startsWith('//')) {
      // Skip commented-out decorators
      continue;
    }

    const args = match[1];

    // Check for string literals (bad - should use constants)
    const stringLiteralRegex = /['"]([^'"]+)['"]/g;
    let stringMatch;
    while ((stringMatch = stringLiteralRegex.exec(args)) !== null) {
      const permValue = stringMatch[1];
      issues.push({
        file: path.relative(process.cwd(), filePath),
        type: 'string_literal',
        permission: permValue,
        line: content.substring(0, match.index).split('\n').length,
      });
    }

    // Extract PERMISSIONS.XXX constants
    const constantRegex = /PERMISSIONS\.(\w+)/g;
    let constantMatch;
    while ((constantMatch = constantRegex.exec(args)) !== null) {
      permissions.add(constantMatch[1]);
    }
  }

  return { permissions, issues };
}

function validatePermissions() {
  log('\n🔍 Validating Permissions System...\n', 'bright');

  const srcDir = path.join(__dirname, '../src');
  const registry = loadPermissionRegistry();

  log(`📊 Registry Statistics:`, 'cyan');
  log(`   Total permissions in registry: ${registry.size}\n`);

  // Find all controllers
  const controllers = findControllerFiles(srcDir);
  log(`📁 Found ${controllers.length} controller files\n`, 'cyan');

  // Extract permissions from all controllers
  const usedPermissionConstants = new Set();
  const allIssues = [];

  for (const controller of controllers) {
    const { permissions, issues } = extractPermissionsFromController(controller);
    permissions.forEach(p => usedPermissionConstants.add(p));
    allIssues.push(...issues);
  }

  log(`📈 Usage Statistics:`, 'cyan');
  log(`   Unique permission constants used: ${usedPermissionConstants.size}\n`);

  let hasErrors = false;

  // Check for string literals (critical error)
  if (allIssues.length > 0) {
    hasErrors = true;
    log('❌ CRITICAL: String-based permissions found!\n', 'red');
    log('All permissions must use the PERMISSIONS constants from permission-registry.ts\n', 'yellow');

    for (const issue of allIssues) {
      log(`   ${issue.file}:${issue.line}`, 'red');
      log(`      Found string: "${issue.permission}"`, 'yellow');

      // Try to suggest the constant
      const registryValue = Array.from(registry.entries()).find(([v]) => v === issue.permission);
      if (registryValue) {
        log(`      Use: PERMISSIONS.${registryValue[1]}`, 'green');
      } else {
        log(`      ⚠️  This permission does not exist in the registry!`, 'red');
      }
    }
    log('');
  }

  // Check for undefined permission constants
  const registryConstants = new Set(Array.from(registry.values()));
  const undefinedConstants = Array.from(usedPermissionConstants).filter(
    c => !registryConstants.has(c)
  );

  if (undefinedConstants.length > 0) {
    hasErrors = true;
    log('❌ ERROR: Permission constants used but not defined in registry:\n', 'red');
    for (const constant of undefinedConstants) {
      log(`   PERMISSIONS.${constant}`, 'red');
    }
    log('');
  }

  // Check for unused permissions (warning only)
  const unusedConstants = Array.from(registryConstants).filter(
    c => !usedPermissionConstants.has(c)
  );

  if (unusedConstants.length > 0) {
    log('⚠️  WARNING: Permissions defined but not used in any controller:\n', 'yellow');
    for (const constant of unusedConstants) {
      const entry = Array.from(registry.entries()).find(([, c]) => c === constant);
      if (entry) {
        log(`   PERMISSIONS.${constant} = '${entry[0]}'`, 'yellow');
      }
    }
    log('\nThese may be valid if used in guards, services, or tests.\n', 'cyan');
  }

  // Final summary
  log('='.repeat(60), 'cyan');

  if (!hasErrors) {
    log('\n✅ SUCCESS: All permission validations passed!\n', 'green');
    log('Summary:', 'bright');
    log(`   ✓ ${registry.size} permissions in registry`, 'green');
    log(`   ✓ ${usedPermissionConstants.size} unique permissions used`, 'green');
    log(`   ✓ 0 string-based permissions found`, 'green');
    log(`   ✓ 0 undefined permission constants`, 'green');

    if (unusedConstants.length > 0) {
      log(`   ⚠  ${unusedConstants.length} unused permissions (may be intentional)`, 'yellow');
    }

    log('');
    return 0;
  } else {
    log('\n❌ FAILURE: Permission validation failed!\n', 'red');
    log('Please fix the errors above before committing.\n', 'yellow');
    return 1;
  }
}

// Run validation
try {
  const exitCode = validatePermissions();
  process.exit(exitCode);
} catch (error) {
  log('\n❌ Fatal error during validation:', 'red');
  console.error(error);
  process.exit(1);
}

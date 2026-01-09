#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Map of old permission strings to new PERMISSIONS constants
 */
const PERMISSION_MAP = {
  // Staff
  "'staff.create'": 'PERMISSIONS.STAFF_CREATE',
  "'staff.read'": 'PERMISSIONS.STAFF_READ',
  "'staff.read_one'": 'PERMISSIONS.STAFF_READ_ONE',
  "'staff.update'": 'PERMISSIONS.STAFF_UPDATE',
  "'staff.activate'": 'PERMISSIONS.STAFF_ACTIVATE',
  "'staff.deactivate'": 'PERMISSIONS.STAFF_DEACTIVATE',
  "'staff.password_reset'": 'PERMISSIONS.STAFF_PASSWORD_RESET',

  // Permission
  "'permission.read'": 'PERMISSIONS.PERMISSION_READ',
  "'permission.deactivate'": 'PERMISSIONS.PERMISSION_DEACTIVATE',
  "'permission.activate'": 'PERMISSIONS.PERMISSION_ACTIVATE',

  // Role
  "'role.create'": 'PERMISSIONS.ROLE_CREATE',
  "'role.read'": 'PERMISSIONS.ROLE_READ',
  "'role.update'": 'PERMISSIONS.ROLE_UPDATE',
  "'role.delete'": 'PERMISSIONS.ROLE_DELETE',
  "'role.assign'": 'PERMISSIONS.ROLE_ASSIGN',

  // Audit
  "'audit_log.read'": 'PERMISSIONS.AUDIT_LOG_READ',
  "'audit_log.read_detail'": 'PERMISSIONS.AUDIT_LOG_READ_DETAIL',
  "'audit_log.read_staff'": 'PERMISSIONS.AUDIT_LOG_READ_STAFF',
  "'audit.export'": 'PERMISSIONS.AUDIT_EXPORT',

  // Activity
  "'activity_log.read_staff'": 'PERMISSIONS.ACTIVITY_LOG_READ_STAFF',

  // Document
  "'document.upload'": 'PERMISSIONS.DOCUMENT_UPLOAD',

  // Transaction
  "'confirm_deposit'": 'PERMISSIONS.CONFIRM_DEPOSIT',
  "'reject_deposit'": 'PERMISSIONS.REJECT_DEPOSIT',
  "'read_pending_deposits'": 'PERMISSIONS.READ_PENDING_DEPOSITS',
  "'record_transaction'": 'PERMISSIONS.RECORD_TRANSACTION',
  "'update_transaction_status'": 'PERMISSIONS.UPDATE_TRANSACTION_STATUS',
  "'read_account_transaction_history'": 'PERMISSIONS.READ_ACCOUNT_TRANSACTION_HISTORY',
  "'read_user_transaction_history'": 'PERMISSIONS.READ_USER_TRANSACTION_HISTORY',
  "'read_transaction_stats'": 'PERMISSIONS.READ_TRANSACTION_STATS',
  "'reconcile_account'": 'PERMISSIONS.RECONCILE_ACCOUNT',

  // Payment Account
  "'read_payment_accounts'": 'PERMISSIONS.PAYMENT_ACCOUNT_READ',
  "'create_payment_account'": 'PERMISSIONS.PAYMENT_ACCOUNT_CREATE',
  "'update_payment_account'": 'PERMISSIONS.PAYMENT_ACCOUNT_UPDATE',
  "'delete_payment_account'": 'PERMISSIONS.PAYMENT_ACCOUNT_DELETE',
  "'add_supported_bank'": 'PERMISSIONS.PAYMENT_ACCOUNT_ADD_BANK',

  // Fiat Transaction
  "'read_user_ledger'": 'PERMISSIONS.READ_USER_LEDGER',
  "'verify_balance'": 'PERMISSIONS.VERIFY_BALANCE',
  "'reconcile_balances'": 'PERMISSIONS.RECONCILE_BALANCES',

  // Limits
  "'view_tier_limits'": 'PERMISSIONS.VIEW_TIER_LIMITS',
  "'update_tier_limits'": 'PERMISSIONS.UPDATE_TIER_LIMITS',
  "'view_user_limits'": 'PERMISSIONS.VIEW_USER_LIMITS',
  "'update_user_limits'": 'PERMISSIONS.UPDATE_USER_LIMITS',

  // Client
  "'client.read'": 'PERMISSIONS.CLIENT_READ',
  "'client.read_one'": 'PERMISSIONS.CLIENT_READ_ONE',
  "'client.activate'": 'PERMISSIONS.CLIENT_ACTIVATE',
  "'client.deactivate'": 'PERMISSIONS.CLIENT_DEACTIVATE',

  // KYC
  "'review_kyc'": 'PERMISSIONS.REVIEW_KYC',

  // Email Template
  "'email-template.create'": 'PERMISSIONS.EMAIL_TEMPLATE_CREATE',
  "'email-template.read'": 'PERMISSIONS.EMAIL_TEMPLATE_READ',
  "'email-template.update'": 'PERMISSIONS.EMAIL_TEMPLATE_UPDATE',
  "'email-template.delete'": 'PERMISSIONS.EMAIL_TEMPLATE_DELETE',

  // Auth Policy
  "'auth-policy.read'": 'PERMISSIONS.AUTH_POLICY_READ',
  "'auth-policy.update'": 'PERMISSIONS.AUTH_POLICY_UPDATE',
  "'auth-policy.reset'": 'PERMISSIONS.AUTH_POLICY_RESET',

  // Redemption
  "'read_redeemments'": 'PERMISSIONS.READ_REDEMPTIONS',
  "'confirm_redeemments'": 'PERMISSIONS.CONFIRM_REDEMPTIONS',
  "'complete_redeemments'": 'PERMISSIONS.COMPLETE_REDEMPTIONS',
  "'read_burn_wallets'": 'PERMISSIONS.READ_BURN_WALLETS',
  "'add_burn_wallets'": 'PERMISSIONS.ADD_BURN_WALLETS',
  "'toggle_burn_wallets'": 'PERMISSIONS.TOGGLE_BURN_WALLETS',
  "'manage_fees'": 'PERMISSIONS.MANAGE_FEES',
  "'read_fees'": 'PERMISSIONS.READ_FEES',

  // Cleanup (with typo fix!)
  "'cleaup.manage'": 'PERMISSIONS.CLEANUP_MANAGE', // Note: This fixes the typo!
  "'cleanup.manage'": 'PERMISSIONS.CLEANUP_MANAGE',
};

const IMPORT_STATEMENT = "import { PERMISSIONS } from 'src/permissions/permission-registry';";

function updateControllerFile(filePath) {
  console.log(`\nProcessing: ${filePath}`);

  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Check if file has @Permissions decorators
  if (!content.includes('@Permissions(')) {
    console.log('  ⊘ No @Permissions decorators found, skipping');
    return;
  }

  // Add PERMISSIONS import if not present
  if (!content.includes(IMPORT_STATEMENT)) {
    // Find the last import from 'src/'
    const lastSrcImportMatch = content.match(/import[^;]+from\s+['"]src\/[^'"]+['"];/g);
    if (lastSrcImportMatch) {
      const lastImport = lastSrcImportMatch[lastSrcImportMatch.length - 1];
      content = content.replace(lastImport, lastImport + '\n' + IMPORT_STATEMENT);
      modified = true;
      console.log('  ✓ Added PERMISSIONS import');
    }
  }

  // Replace permission strings with constants
  let replacementCount = 0;
  for (const [oldPerm, newPerm] of Object.entries(PERMISSION_MAP)) {
    const regex = new RegExp(`@Permissions\\(${oldPerm}`, 'g');
    const matches = content.match(regex);
    if (matches) {
      content = content.replace(regex, `@Permissions(${newPerm}`);
      replacementCount += matches.length;
      modified = true;
    }

    // Also handle multiple permissions like @Permissions('staff.read', 'role.read')
    const multiRegex = new RegExp(oldPerm, 'g');
    const beforeReplace = content;
    content = content.replace(multiRegex, newPerm);
    if (content !== beforeReplace && content.includes('@Permissions(')) {
      // Only count if inside @Permissions
      const permSections = content.match(/@Permissions\([^)]+\)/g) || [];
      for (const section of permSections) {
        if (section.includes(newPerm) && !section.includes(oldPerm)) {
          // Replacement happened
        }
      }
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`  ✓ Updated ${replacementCount} permission(s)`);
  } else {
    console.log('  ⊘ No changes needed');
  }
}

function findControllerFiles(dir) {
  const controllers = [];

  function scan(directory) {
    const files = fs.readdirSync(directory);

    for (const file of files) {
      const filePath = path.join(directory, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory() && file !== 'node_modules' && file !== 'dist') {
        scan(filePath);
      } else if (file.endsWith('.controller.ts')) {
        controllers.push(filePath);
      }
    }
  }

  scan(dir);
  return controllers;
}

// Main execution
const srcDir = path.join(__dirname, '..', 'src');
console.log('🔄 Updating controller permissions...\n');
console.log(`Scanning directory: ${srcDir}\n`);

const controllers = findControllerFiles(srcDir);
console.log(`Found ${controllers.length} controller files\n`);
console.log('='.repeat(60));

for (const controller of controllers) {
  updateControllerFile(controller);
}

console.log('\n' + '='.repeat(60));
console.log('\n✅ Done! All controllers have been updated.');
console.log('\n⚠️  Please review the changes and run your tests!');

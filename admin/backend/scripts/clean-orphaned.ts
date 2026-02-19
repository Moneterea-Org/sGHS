import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanOrphanedRecords() {
  console.log('🔍 Checking for orphaned records...\n');

  // Find transactions with depositId that don't exist in deposit_transactions
  const orphanedTransactions = await prisma.$queryRaw<
    Array<{ id: string; depositId: string }>
  >`
    SELECT t.id, t."depositId"
    FROM transactions t
    LEFT JOIN deposit_transactions d ON t."depositId" = d.id
    WHERE d.id IS NULL
  `;

  if (orphanedTransactions.length > 0) {
    console.log(
      `❌ Found ${orphanedTransactions.length} orphaned transactions`,
    );

    for (const tx of orphanedTransactions) {
      console.log(`   Orphaned: ${tx.id} (depositId: ${tx.depositId})`);
      await prisma.tokenTransaction.delete({ where: { id: tx.id } });
      console.log(`   ✓ Deleted orphaned transaction: ${tx.id}`);
    }
  } else {
    console.log('✅ No orphaned transactions found');
  }

  // Find cleanup_settings with createdBy that don't exist in staff table
  const orphanedCleanupSettings = await prisma.$queryRaw<
    Array<{ id: string; createdBy: string }>
  >`
    SELECT c.id, c."createdBy"
    FROM cleanup_settings c
    LEFT JOIN staff s ON c."createdBy" = s.id
    WHERE s.id IS NULL
  `;

  if (orphanedCleanupSettings.length > 0) {
    console.log(
      `\n❌ Found ${orphanedCleanupSettings.length} orphaned cleanup_settings`,
    );

    for (const setting of orphanedCleanupSettings) {
      console.log(
        `   Orphaned: ${setting.id} (createdBy: ${setting.createdBy})`,
      );
      await prisma.cleanupSettings.delete({ where: { id: setting.id } });
      console.log(`   ✓ Deleted orphaned cleanup_settings: ${setting.id}`);
    }
  } else {
    console.log('✅ No orphaned cleanup_settings found');
  }

  console.log('\n✅ Cleanup completed!');
}

cleanOrphanedRecords()
  .catch((e) => {
    console.error('Error during cleanup:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanDuplicates() {
  console.log('🔍 Checking for duplicates...\n');

  // Check burn_wallets duplicates
  const burnWalletDuplicates = await prisma.$queryRaw<
    Array<{ address: string; count: bigint }>
  >`
    SELECT address, COUNT(*) as count 
    FROM burn_wallets 
    GROUP BY address 
    HAVING COUNT(*) > 1
  `;

  if (burnWalletDuplicates.length > 0) {
    console.log('❌ Duplicate addresses in burn_wallets:');
    burnWalletDuplicates.forEach((dup) => {
      console.log(`   ${dup.address}: ${dup.count} occurrences`);
    });

    // Keep only the first occurrence of each duplicate
    for (const dup of burnWalletDuplicates) {
      const records = await prisma.burnWallet.findMany({
        where: { address: dup.address },
        orderBy: { createdAt: 'asc' },
      });

      // Delete all except the first one
      const toDelete = records.slice(1);
      for (const record of toDelete) {
        await prisma.burnWallet.delete({ where: { id: record.id } });
        console.log(`   ✓ Deleted duplicate burn_wallet: ${record.id}`);
      }
    }
  } else {
    console.log('✅ No duplicates in burn_wallets');
  }

  // Check wallet duplicates
  const walletDuplicates = await prisma.$queryRaw<
    Array<{ address: string; count: bigint }>
  >`
    SELECT address, COUNT(*) as count 
    FROM wallets 
    GROUP BY address 
    HAVING COUNT(*) > 1
  `;

  if (walletDuplicates.length > 0) {
    console.log('\n❌ Duplicate addresses in wallets:');
    walletDuplicates.forEach((dup) => {
      console.log(`   ${dup.address}: ${dup.count} occurrences`);
    });

    // Keep only the first occurrence of each duplicate
    for (const dup of walletDuplicates) {
      const records = await prisma.wallet.findMany({
        where: { address: dup.address },
        orderBy: { createdAt: 'asc' },
      });

      // Keep the first one, update any references to point to it
      const keepWallet = records[0];
      const toDelete = records.slice(1);

      for (const record of toDelete) {
        // Update all token transactions referencing this wallet to use the kept wallet
        await prisma.tokenTransaction.updateMany({
          where: { walletId: record.id },
          data: { walletId: keepWallet.id },
        });
        console.log(
          `   ✓ Updated token transactions from wallet ${record.id} to ${keepWallet.id}`,
        );

        // Update all redeem transactions referencing this wallet
        await prisma.redeemTransaction.updateMany({
          where: { walletId: record.id },
          data: { walletId: keepWallet.id },
        });
        console.log(
          `   ✓ Updated redeem transactions from wallet ${record.id} to ${keepWallet.id}`,
        );

        // Now safe to delete
        await prisma.wallet.delete({ where: { id: record.id } });
        console.log(`   ✓ Deleted duplicate wallet: ${record.id}`);
      }
    }
  } else {
    console.log('✅ No duplicates in wallets');
  }

  // Check token transactions depositId duplicates
  const transactionDuplicates = await prisma.$queryRaw<
    Array<{ depositId: string; count: bigint }>
  >`
    SELECT "depositId", COUNT(*) as count 
    FROM transactions 
    WHERE "depositId" IS NOT NULL
    GROUP BY "depositId" 
    HAVING COUNT(*) > 1
  `;

  if (transactionDuplicates.length > 0) {
    console.log('\n❌ Duplicate depositIds in transactions:');
    transactionDuplicates.forEach((dup) => {
      console.log(`   ${dup.depositId}: ${dup.count} occurrences`);
    });

    // Keep only the first occurrence of each duplicate
    for (const dup of transactionDuplicates) {
      const records = await prisma.tokenTransaction.findMany({
        where: { depositId: dup.depositId },
        orderBy: { createdAt: 'asc' },
      });

      // Delete all except the first one
      const toDelete = records.slice(1);
      for (const record of toDelete) {
        await prisma.tokenTransaction.delete({ where: { id: record.id } });
        console.log(`   ✓ Deleted duplicate token transaction: ${record.id}`);
      }
    }
  } else {
    console.log('✅ No duplicate depositIds in transactions');
  }

  console.log('\n✅ Cleanup completed!');
}

cleanDuplicates()
  .catch((e) => {
    console.error('Error during cleanup:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

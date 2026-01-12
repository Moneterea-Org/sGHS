#!/usr/bin/env node

/**
 * Initialize Burn Wallets Script
 *
 * This script properly initializes burn wallets for all active chains.
 * Run this after starting the backend to ensure burn wallets are ready.
 */

import { PrismaClient } from '@prisma/client';
import 'dotenv/config';

const prisma = new PrismaClient();

async function initializeBurnWallets() {
  try {
    console.log('🔥 Initializing burn wallets...\n');

    // Get all active burn wallets
    const burnWallets = await prisma.burnWallet.findMany({
      where: { isActive: true },
      orderBy: { chainId: 'asc' }
    });

    console.log(`Found ${burnWallets.length} active burn wallet(s)\n`);

    for (const wallet of burnWallets) {
      console.log(`\n📍 Chain ${wallet.chainId} (${wallet.chainName})`);
      console.log(`   Address: ${wallet.address}`);

      // Check if private key exists in environment
      const envVarName = `BURN_WALLET_PRIVATE_KEY_${wallet.chainId}`;
      const privateKey = process.env[envVarName];

      if (!privateKey) {
        console.log(`   ❌ Missing private key in .env: ${envVarName}`);
        console.log(`   → Add this to your .env file to enable burns on chain ${wallet.chainId}`);
        continue;
      }

      console.log(`   ✅ Private key found: ${envVarName}`);
      console.log(`   → Wallet ready for burning tokens`);
    }

    console.log('\n✅ Burn wallet initialization check complete!');
    console.log('\nTo initialize wallets in the backend:');
    console.log('   - The backend will auto-initialize on startup');
    console.log('   - Or use the admin API endpoint to reinitialize');

  } catch (error) {
    console.error('❌ Error initializing burn wallets:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the initialization
initializeBurnWallets();

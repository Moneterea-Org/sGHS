#!/usr/bin/env node

/**
 * Diagnostic script for burn wallet initialization issues
 *
 * Usage:
 *   node scripts/diagnose-burn-wallet.mjs <chainId>
 *
 * Example:
 *   node scripts/diagnose-burn-wallet.mjs 84532
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function diagnoseBurnWallet(chainId) {
  console.log(`\n🔍 Diagnosing burn wallet initialization for chain ${chainId}...\n`);

  try {
    // Check 1: Chain configuration
    console.log('1️⃣ Checking chain configuration...');
    const chainConfig = await prisma.chainConfiguration.findFirst({
      where: { chainId },
    });

    if (!chainConfig) {
      console.log(`   ❌ Chain ${chainId} NOT found in chain_configurations table`);
      console.log(`   💡 Fix: Add chain configuration to the database`);
    } else {
      console.log(`   ✅ Chain found: ${chainConfig.name}`);
      console.log(`      - Active: ${chainConfig.isActive}`);
      console.log(`      - RPC URL: ${chainConfig.rpcUrl}`);
      console.log(`      - Testnet: ${chainConfig.isTestnet}`);

      if (!chainConfig.isActive) {
        console.log(`   ⚠️  Chain is INACTIVE - burn wallet won't initialize`);
        console.log(`   💡 Fix: Update chain_configurations SET "isActive"=true WHERE "chainId"='${chainId}'`);
      }
    }

    // Check 2: Burn wallet record
    console.log('\n2️⃣ Checking burn wallet record...');
    const burnWallet = await prisma.burnWallet.findFirst({
      where: { chainId, isActive: true },
    });

    if (!burnWallet) {
      console.log(`   ❌ No active burn wallet found for chain ${chainId}`);
      console.log(`   💡 Fix: Create a burn wallet record via the API or database`);
    } else {
      console.log(`   ✅ Burn wallet found:`);
      console.log(`      - ID: ${burnWallet.id}`);
      console.log(`      - Address: ${burnWallet.address}`);
      console.log(`      - Active: ${burnWallet.isActive}`);
    }

    // Check 3: Private key environment variable
    console.log('\n3️⃣ Checking private key environment variable...');
    const chainName = chainConfig?.name || '';
    const chainNameKey = chainName
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[^A-Z0-9_]/g, '');

    const privateKeyEnvVar1 = `BURN_WALLET_PRIVATE_KEY_${chainId}`;
    const privateKeyEnvVar2 = `BURN_WALLET_PRIVATE_KEY_${chainNameKey}`;

    const privateKey1 = process.env[privateKeyEnvVar1];
    const privateKey2 = process.env[privateKeyEnvVar2];

    if (privateKey1) {
      console.log(`   ✅ Private key found: ${privateKeyEnvVar1}`);
      console.log(`      - Value: ${privateKey1.substring(0, 10)}...${privateKey1.substring(privateKey1.length - 4)}`);
    } else if (privateKey2) {
      console.log(`   ✅ Private key found: ${privateKeyEnvVar2}`);
      console.log(`      - Value: ${privateKey2.substring(0, 10)}...${privateKey2.substring(privateKey2.length - 4)}`);
    } else {
      console.log(`   ❌ Private key NOT found`);
      console.log(`      - Expected: ${privateKeyEnvVar1}`);
      console.log(`      - Or: ${privateKeyEnvVar2}`);
      console.log(`   💡 Fix: Add to .env file: ${privateKeyEnvVar1}=<your_private_key>`);
    }

    // Check 4: Smart contract configuration
    console.log('\n4️⃣ Checking smart contract configuration...');
    const smartContract = await prisma.smartContract.findFirst({
      where: { chainId, isActive: true },
    });

    if (!smartContract) {
      console.log(`   ❌ No active smart contract found for chain ${chainId}`);
      console.log(`   💡 Fix: Add smart contract record to the database`);
    } else {
      console.log(`   ✅ Smart contract found:`);
      console.log(`      - ID: ${smartContract.id}`);
      console.log(`      - Address: ${smartContract.contractAddress}`);
      console.log(`      - Active: ${smartContract.isActive}`);
    }

    // Summary
    console.log('\n📊 Summary:');
    const checks = [
      { name: 'Chain Configuration', passed: chainConfig?.isActive },
      { name: 'Burn Wallet Record', passed: burnWallet?.isActive },
      { name: 'Private Key', passed: !!(privateKey1 || privateKey2) },
      { name: 'Smart Contract', passed: smartContract?.isActive },
    ];

    const allPassed = checks.every(c => c.passed);

    checks.forEach(check => {
      console.log(`   ${check.passed ? '✅' : '❌'} ${check.name}`);
    });

    if (allPassed) {
      console.log('\n✅ All checks passed! The burn wallet should initialize successfully.');
      console.log('   If it still fails, check server logs for RPC connection issues.');
      console.log(`\n   To reinitialize, call: POST /api/staff/blockchain-config/burn-wallets/${burnWallet.id}/reinitialize`);
    } else {
      console.log('\n❌ Some checks failed. Fix the issues above and restart the server.');
    }

  } catch (error) {
    console.error('\n❌ Error during diagnosis:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Parse command line arguments
const chainId = process.argv[2];

if (!chainId) {
  console.error('Usage: node scripts/diagnose-burn-wallet.mjs <chainId>');
  console.error('Example: node scripts/diagnose-burn-wallet.mjs 84532');
  process.exit(1);
}

diagnoseBurnWallet(chainId);

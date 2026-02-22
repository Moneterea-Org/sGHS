// scripts/setupWallets.ts
/**
 * Setup Mint and Burn Wallets for sGHS Contract
 * 
 * This script configures two separate wallets per chain:
 * 1. MINT WALLET: Can mint new tokens (has mint allowance > 0)
 * 2. BURN WALLET: Can only burn tokens (has mint allowance = 0)
 * 
 * Usage:
 *   CONTRACT_ADDRESS=0x... \
 *   MINT_WALLET=0x... \
 *   BURN_WALLET=0x... \
 *   MINT_ALLOWANCE=1000000000 \
 *   npx hardhat run scripts/setupWallets.ts --network bsc-testnet
 */

import { ethers } from 'hardhat';
import * as dotenv from 'dotenv';

dotenv.config();

interface WalletConfig {
    address: string;
    name: string;
    allowance: string;
    purpose: 'mint' | 'burn';
}

async function main() {
    // ==========================================
    // Configuration from Environment Variables
    // ==========================================
    const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || process.argv[2];
    const MINT_WALLET_ADDRESS = process.env.MINT_WALLET || process.argv[3];
    const BURN_WALLET_ADDRESS = process.env.BURN_WALLET || process.argv[4];
    const MINT_ALLOWANCE = process.env.MINT_ALLOWANCE || '1000000000'; // 10M sGHS with 2 decimals
    const BURN_ALLOWANCE = '0'; // Always 0 for burn wallets

    // Validation
    if (!CONTRACT_ADDRESS) {
        throw new Error('❌ CONTRACT_ADDRESS must be provided as environment variable or argument');
    }
    if (!MINT_WALLET_ADDRESS) {
        throw new Error('❌ MINT_WALLET must be provided as environment variable or argument');
    }
    if (!BURN_WALLET_ADDRESS) {
        throw new Error('❌ BURN_WALLET must be provided as environment variable or argument');
    }

    // Get network info
    const network = await ethers.provider.getNetwork();
    const networkName = network.name || `chain-${network.chainId}`;

    // ==========================================
    // Display Configuration
    // ==========================================
    console.log('');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║     sGHS Wallet Configuration Script                       ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log('📋 Configuration:');
    console.log('   Network:', networkName);
    console.log('   Contract:', CONTRACT_ADDRESS);
    console.log('');
    console.log('🔷 MINT WALLET (Can mint new tokens):');
    console.log('   Address:', MINT_WALLET_ADDRESS);
    console.log('   Allowance:', parseFloat(MINT_ALLOWANCE).toLocaleString(), 'sGHS');
    console.log('');
    console.log('🔶 BURN WALLET (Can only burn tokens):');
    console.log('   Address:', BURN_WALLET_ADDRESS);
    console.log('   Allowance: 0 sGHS (burn-only)');
    console.log('');

    // ==========================================
    // Get Signers
    // ==========================================
    const accounts = await ethers.getSigners();
    const masterMinter = accounts[0]; // Must be the master minter

    console.log('👤 Master Minter Account:', masterMinter.address);
    console.log('');

    // ==========================================
    // Contract Setup
    // ==========================================
    const tokenAbi = [
        'function masterMinter() external view returns (address)',
        'function configureMinter(address minter, uint256 minterAllowedAmount) external returns (bool)',
        'function isMinter(address account) external view returns (bool)',
        'function minterAllowance(address minter) external view returns (uint256)',
        'function owner() external view returns (address)',
    ];

    const token = new ethers.Contract(CONTRACT_ADDRESS, tokenAbi, masterMinter);

    // ==========================================
    // Verify Master Minter
    // ==========================================
    console.log('🔍 Step 1: Verifying master minter...');
    const currentMasterMinter = await token.masterMinter();
    const isCorrectMasterMinter = currentMasterMinter.toLowerCase() === masterMinter.address.toLowerCase();

    if (!isCorrectMasterMinter) {
        console.log('❌ Error: Current account is not the master minter!');
        console.log('   Expected:', masterMinter.address);
        console.log('   Found:', currentMasterMinter);
        console.log('');
        console.log('💡 Solution:');
        console.log('   1. Use the master minter private key as DEPLOYER_PRIVATE_KEY_ONE');
        console.log('   2. Or transfer master minter role to this account first');
        throw new Error('Account is not the master minter');
    }
    console.log('✅ Master minter verified:', currentMasterMinter);
    console.log('');

    // ==========================================
    // Define Wallets to Configure
    // ==========================================
    const wallets: WalletConfig[] = [
        {
            address: MINT_WALLET_ADDRESS,
            name: 'MINT WALLET',
            allowance: MINT_ALLOWANCE,
            purpose: 'mint',
        },
        {
            address: BURN_WALLET_ADDRESS,
            name: 'BURN WALLET',
            allowance: BURN_ALLOWANCE,
            purpose: 'burn',
        },
    ];

    // ==========================================
    // Configure Each Wallet
    // ==========================================
    for (let i = 0; i < wallets.length; i++) {
        const wallet = wallets[i];
        const stepNumber = i + 2; // Step 2 and 3

        console.log(`🔧 Step ${stepNumber}: Configuring ${wallet.name}...`);
        console.log('   Address:', wallet.address);
        console.log('   Purpose:', wallet.purpose === 'mint' ? 'Mint new tokens' : 'Burn tokens only');
        console.log('   Allowance:', parseFloat(wallet.allowance).toLocaleString(), 'sGHS');
        console.log('');

        // Check current status
        const isCurrentlyMinter = await token.isMinter(wallet.address);
        const currentAllowance = await token.minterAllowance(wallet.address);
        const expectedAllowance = ethers.parseUnits(wallet.allowance, 2);

        if (isCurrentlyMinter && currentAllowance.toString() === expectedAllowance.toString()) {
            console.log('   ✅ Already configured correctly. Skipping...');
            console.log('');
            continue;
        }

        if (isCurrentlyMinter) {
            console.log('   ⚠️  Wallet is already a minter but with different allowance.');
            console.log('   Current allowance:', ethers.formatUnits(currentAllowance, 2), 'sGHS');
            console.log('   Updating to:', parseFloat(wallet.allowance).toLocaleString(), 'sGHS');
        }

        // Configure the wallet
        console.log('   📝 Calling configureMinter...');
        const tx = await token.configureMinter(wallet.address, expectedAllowance);
        console.log('   Transaction hash:', tx.hash);
        console.log('   Waiting for confirmation...');

        const receipt = await tx.wait();
        console.log('   ✅ Confirmed in block:', receipt.blockNumber);

        // Verify
        const isMinter = await token.isMinter(wallet.address);
        const newAllowance = await token.minterAllowance(wallet.address);

        if (isMinter && newAllowance.toString() === expectedAllowance.toString()) {
            console.log('   ✅ Successfully configured!');
            console.log('   Minter status:', isMinter);
            console.log('   Allowance:', ethers.formatUnits(newAllowance, 2), 'sGHS');
        } else {
            console.log('   ❌ Configuration failed!');
            throw new Error(`Failed to configure ${wallet.name}`);
        }
        console.log('');
    }

    // ==========================================
    // Final Summary
    // ==========================================
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                    ✅ Setup Complete!                      ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log('📊 Final Status:');
    console.log('');

    for (const wallet of wallets) {
        const isMinter = await token.isMinter(wallet.address);
        const allowance = await token.minterAllowance(wallet.address);
        const status = isMinter ? '✅ Configured' : '❌ Not Configured';

        console.log(`   ${wallet.name}:`);
        console.log(`   Address: ${wallet.address}`);
        console.log(`   Status: ${status}`);
        console.log(`   Allowance: ${ethers.formatUnits(allowance, 2)} sGHS`);
        console.log(`   Can Mint: ${wallet.purpose === 'mint' ? 'Yes' : 'No'}`);
        console.log(`   Can Burn: Yes`);
        console.log('');
    }

    console.log('🎉 All wallets configured successfully!');
    console.log('');
    console.log('💡 Next Steps:');
    console.log('   1. Add these wallet addresses to your database');
    console.log('   2. Set the private keys in your .env file:');
    console.log('      MINT_WALLET_PRIVATE_KEY_<CHAIN_ID>=<private_key>');
    console.log('      BURN_WALLET_PRIVATE_KEY_<CHAIN_ID>=<private_key>');
    console.log('   3. Initialize the wallets in your backend service');
    console.log('');
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('');
        console.error('❌ Error:', error.message);
        console.error('');
        process.exit(1);
    });


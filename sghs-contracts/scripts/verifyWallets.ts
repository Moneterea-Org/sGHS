// scripts/verifyWallets.ts
/**
 * Verify Mint and Burn Wallet Configuration
 * 
 * This script checks the current configuration of mint and burn wallets
 * to verify they are set up correctly.
 * 
 * Usage:
 *   CONTRACT_ADDRESS=0x... \
 *   MINT_WALLET=0x... \
 *   BURN_WALLET=0x... \
 *   npx hardhat run scripts/verifyWallets.ts --network bsc-testnet
 */

import { ethers } from 'hardhat';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || process.argv[2];
  const MINT_WALLET_ADDRESS = process.env.MINT_WALLET || process.argv[3];
  const BURN_WALLET_ADDRESS = process.env.BURN_WALLET || process.argv[4];

  if (!CONTRACT_ADDRESS) {
    throw new Error('❌ CONTRACT_ADDRESS must be provided');
  }
  if (!MINT_WALLET_ADDRESS) {
    throw new Error('❌ MINT_WALLET must be provided');
  }
  if (!BURN_WALLET_ADDRESS) {
    throw new Error('❌ BURN_WALLET must be provided');
  }

  const network = await ethers.provider.getNetwork();
  const networkName = network.name || `chain-${network.chainId}`;

  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║         sGHS Wallet Verification                         ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
  console.log('Network:', networkName);
  console.log('Contract:', CONTRACT_ADDRESS);
  console.log('');

  const tokenAbi = [
    'function masterMinter() external view returns (address)',
    'function isMinter(address account) external view returns (bool)',
    'function minterAllowance(address minter) external view returns (uint256)',
    'function balanceOf(address account) external view returns (uint256)',
  ];

  const provider = ethers.provider;
  const token = new ethers.Contract(CONTRACT_ADDRESS, tokenAbi, provider);

  // Check master minter
  const masterMinter = await token.masterMinter();
  console.log('📋 Master Minter:', masterMinter);
  console.log('');

  // Check wallets
  const wallets = [
    { address: MINT_WALLET_ADDRESS, name: 'MINT WALLET', type: 'mint' },
    { address: BURN_WALLET_ADDRESS, name: 'BURN WALLET', type: 'burn' },
  ];

  for (const wallet of wallets) {
    console.log(`🔍 Checking ${wallet.name}...`);
    console.log('   Address:', wallet.address);

    const isMinter = await token.isMinter(wallet.address);
    const allowance = await token.minterAllowance(wallet.address);
    const balance = await token.balanceOf(wallet.address);

    console.log('   Is Minter:', isMinter ? '✅ Yes' : '❌ No');
    console.log('   Allowance:', ethers.formatUnits(allowance, 2), 'sGHS');
    console.log('   Balance:', ethers.formatUnits(balance, 2), 'sGHS');

    // Validation
    if (!isMinter) {
      console.log('   ⚠️  WARNING: Wallet is not configured as a minter!');
    } else if (wallet.type === 'mint' && allowance.toString() === '0') {
      console.log('   ⚠️  WARNING: Mint wallet has 0 allowance (cannot mint)!');
    } else if (wallet.type === 'burn' && allowance.toString() !== '0') {
      console.log('   ⚠️  WARNING: Burn wallet has non-zero allowance (can mint)!');
    } else {
      console.log('   ✅ Configuration is correct!');
    }
    console.log('');
  }

  console.log('✅ Verification complete!');
  console.log('');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Error:', error.message);
    process.exit(1);
  });


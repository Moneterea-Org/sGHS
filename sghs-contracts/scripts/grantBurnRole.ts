// scripts/grantBurnRole.ts
/**
 * Grant burn ability to MAIN_ERC20_BURN_ADDRESS on the sGHS contract.
 *
 * The sGHS contract allows only minters to call burn(). A burn-only wallet
 * is configured by adding it as a minter with allowance 0 (can burn, cannot mint).
 *
 * Prerequisites:
 * - The account that runs this script must be the contract's master minter
 *   (set MASTER_MINTER_PRIVATE_KEY in .env to that key).
 *
 * Usage:
 *   CONTRACT_ADDRESS=0x... \
 *   npx hardhat run scripts/grantBurnRole.ts --network <network>
 *
 * Or use a chain-specific contract from .env:
 *   CONTRACT_ADDRESS is read from .env (or SGHS_CONTRACT_<NETWORK> if you set it).
 *   MAIN_ERC20_BURN_ADDRESS is read from .env.
 */

import { ethers } from 'hardhat';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  const CONTRACT_ADDRESS =
    process.env.CONTRACT_ADDRESS ||
    process.env.SGHS_CONTRACT_ARBITRUM_SEPOLIA ||
    process.env.SGHS_CONTRACT_ARBITRUM ||
    process.env.SGHS_CONTRACT_BASE ||
    process.env.SGHS_CONTRACT_BSC ||
    process.argv[2];

  const BURN_ADDRESS = process.env.MAIN_ERC20_BURN_ADDRESS || process.argv[3];
  const MASTER_MINTER_PK = process.env.MASTER_MINTER_PRIVATE_KEY;

  if (!CONTRACT_ADDRESS) {
    throw new Error(
      '❌ CONTRACT_ADDRESS (or SGHS_CONTRACT_*) and MAIN_ERC20_BURN_ADDRESS must be set in .env, or pass CONTRACT_ADDRESS and burn address as argv[2] and argv[3]'
    );
  }
  if (!BURN_ADDRESS) {
    throw new Error(
      '❌ MAIN_ERC20_BURN_ADDRESS must be set in .env or passed as argument'
    );
  }
  if (!MASTER_MINTER_PK) {
    throw new Error(
      '❌ MASTER_MINTER_PRIVATE_KEY must be set in .env (must be the current master minter of the contract)'
    );
  }

  const network = await ethers.provider.getNetwork();
  const networkName = network.name || `chain-${network.chainId}`;

  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║     Grant Burn Role to MAIN_ERC20_BURN_ADDRESS              ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
  console.log('Network:', networkName);
  console.log('Contract:', CONTRACT_ADDRESS);
  console.log('Burn address:', BURN_ADDRESS);
  console.log('');

  const signer = new ethers.Wallet(MASTER_MINTER_PK, ethers.provider);

  const tokenAbi = [
    'function masterMinter() external view returns (address)',
    'function configureMinter(address minter, uint256 minterAllowedAmount) external returns (bool)',
    'function isMinter(address account) external view returns (bool)',
    'function minterAllowance(address minter) external view returns (uint256)',
  ];

  const token = new ethers.Contract(CONTRACT_ADDRESS, tokenAbi, signer);

  const currentMasterMinter = await token.masterMinter();
  if (currentMasterMinter.toLowerCase() !== signer.address.toLowerCase()) {
    throw new Error(
      `❌ Current account (${signer.address}) is not the master minter (${currentMasterMinter}). Set MASTER_MINTER_PRIVATE_KEY to the master minter key.`
    );
  }
  console.log('✅ Master minter verified:', signer.address);
  console.log('');

  const isCurrentlyMinter = await token.isMinter(BURN_ADDRESS);
  const currentAllowance = await token.minterAllowance(BURN_ADDRESS);
  const zeroAllowance = 0n;

  if (isCurrentlyMinter && currentAllowance === zeroAllowance) {
    console.log('✅ Burn address is already configured as burn-only minter. Nothing to do.');
    console.log('');
    return;
  }

  if (isCurrentlyMinter) {
    console.log('   Updating existing minter to burn-only (allowance 0)...');
  } else {
    console.log('   Adding burn address as minter with allowance 0 (burn-only)...');
  }

  const tx = await token.configureMinter(BURN_ADDRESS, zeroAllowance);
  console.log('   Transaction hash:', tx.hash);
  console.log('   Waiting for confirmation...');

  const receipt = await tx.wait();
  console.log('   ✅ Confirmed in block:', receipt!.blockNumber);
  console.log('');

  const isMinter = await token.isMinter(BURN_ADDRESS);
  const newAllowance = await token.minterAllowance(BURN_ADDRESS);

  if (isMinter && newAllowance === zeroAllowance) {
    console.log('✅ MAIN_ERC20_BURN_ADDRESS can now burn on the sGHS contract (minter with 0 mint allowance).');
  } else {
    console.log('❌ Verification failed after tx. isMinter:', isMinter, 'allowance:', newAllowance.toString());
    process.exit(1);
  }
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

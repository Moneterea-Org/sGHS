// scripts/setupMinter.ts
import { ethers } from 'hardhat';

async function main() {
  const PROXY_ADDRESS = '0x3454964767B40745003aA9B468466a92c817B3e5';
  const PLATFORM_WALLET = '0x2652164707AA3269C83FEAA9923b0e19CacFA906';
  const MINT_ALLOWANCE = ethers.parseUnits('10000000', 2);

  console.log('Setting up platform wallet as master minter...');

  const accounts = await ethers.getSigners();
  const currentAdmin = accounts[0]; // Proxy admin
  const platformWallet = accounts[1]; // Platform wallet

  console.log('Current proxy admin:', currentAdmin.address);
  console.log('Platform wallet:', platformWallet.address);

  // FiatTokenProxy ABI
  const proxyAbi = [
    'function admin() external view returns (address)',
    'function changeAdmin(address newAdmin) external',
    'function implementation() external view returns (address)',
  ];

  // Token ABI
  const tokenAbi = [
    'function updateMasterMinter(address newMasterMinter) external',
    'function configureMinter(address minter, uint256 minterAllowedAmount) external returns (bool)',
    'function isMinter(address account) external view returns (bool)',
    'function minterAllowance(address minter) external view returns (uint256)',
    'function masterMinter() external view returns (address)',
  ];

  // Step 1: Change proxy admin to platform wallet
  console.log('\n📝 Step 1: Changing proxy admin to platform wallet...');
  const proxy = new ethers.Contract(PROXY_ADDRESS, proxyAbi, currentAdmin);
  
  const currentProxyAdmin = await proxy.admin();
  console.log('Current proxy admin:', currentProxyAdmin);

  const changeAdminTx = await proxy.changeAdmin(PLATFORM_WALLET);
  console.log('Transaction hash:', changeAdminTx.hash);
  await changeAdminTx.wait();
  console.log('✅ Proxy admin changed to platform wallet!');

  // Step 2: Now current admin (no longer proxy admin) can transfer master minter
  console.log('\n📝 Step 2: Transferring master minter to platform wallet...');
  const sGHSAsOldAdmin = new ethers.Contract(PROXY_ADDRESS, tokenAbi, currentAdmin);
  
  const transferTx = await sGHSAsOldAdmin.updateMasterMinter(PLATFORM_WALLET);
  console.log('Transaction hash:', transferTx.hash);
  await transferTx.wait();
  console.log('✅ Master minter transferred!');

  // Step 3: Platform wallet configures itself as minter
  console.log('\n📝 Step 3: Configuring platform wallet as minter...');
  const sGHSAsPlatform = new ethers.Contract(PROXY_ADDRESS, tokenAbi, platformWallet);

  const configureTx = await sGHSAsPlatform.configureMinter(PLATFORM_WALLET, MINT_ALLOWANCE);
  console.log('Transaction hash:', configureTx.hash);
  await configureTx.wait();
  console.log('✅ Minter configured!');

  // Final verification
  console.log('\n✅ Setup complete!');
  const allowance = await sGHSAsPlatform.minterAllowance(PLATFORM_WALLET);
  const masterMinter = await sGHSAsPlatform.masterMinter();
  console.log('Master minter:', masterMinter);
  console.log('Minter allowance:', ethers.formatUnits(allowance, 2), 'sGHS');
  console.log('Proxy admin:', await proxy.admin());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
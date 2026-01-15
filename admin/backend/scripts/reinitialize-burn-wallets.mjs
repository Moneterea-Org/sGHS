import { PrismaClient } from '../node_modules/@prisma/client/index.js';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Fetching burn wallets that need reinitialization...\n');

  const burnWallets = await prisma.burnWallet.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      chainId: true,
      chainName: true,
      address: true,
    },
  });

  if (burnWallets.length === 0) {
    console.log('❌ No active burn wallets found in database');
    return;
  }

  console.log(`Found ${burnWallets.length} active burn wallet(s):\n`);

  for (const wallet of burnWallets) {
    console.log(`📋 Burn Wallet for ${wallet.chainName} (Chain ID: ${wallet.chainId})`);
    console.log(`   ID: ${wallet.id}`);
    console.log(`   Address: ${wallet.address}`);
    
    // Check if private key exists in environment
    const privateKeyByChainId = process.env[`BURN_WALLET_PRIVATE_KEY_${wallet.chainId}`];
    const chainNameKey = wallet.chainName
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[^A-Z0-9_]/g, '');
    const privateKeyByChainName = process.env[`BURN_WALLET_PRIVATE_KEY_${chainNameKey}`];
    
    if (privateKeyByChainId || privateKeyByChainName) {
      console.log(`   ✅ Private key found in environment`);
      console.log(`   🔄 To reinitialize: POST /api/staff/blockchain-config/burn-wallets/${wallet.id}/reinitialize\n`);
    } else {
      console.log(`   ❌ Private key NOT found in environment`);
      console.log(`   Expected: BURN_WALLET_PRIVATE_KEY_${wallet.chainId} or BURN_WALLET_PRIVATE_KEY_${chainNameKey}`);
      console.log(`   Add to .env file, then restart the backend\n`);
    }
  }

  console.log('💡 To reinitialize all burn wallets, simply restart the backend:');
  console.log('   cd admin/backend && pnpm start:dev');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

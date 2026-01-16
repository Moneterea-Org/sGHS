import { PrismaClient } from '../../shared-database/prisma/generated/client/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Updating BSC Testnet RPC configuration...');

  const result = await prisma.chain.updateMany({
    where: {
      chainId: '97',
    },
    data: {
      rpcUrl: 'https://data-seed-prebsc-1-s1.binance.org:8545',
      rpcUrls: [
        'https://data-seed-prebsc-1-s1.binance.org:8545',
        'https://data-seed-prebsc-2-s1.binance.org:8545',
        'https://data-seed-prebsc-1-s2.binance.org:8545',
        'https://bsc-testnet.public.blastapi.io',
      ],
    },
  });

  console.log(`✅ Updated ${result.count} chain(s)`);

  // Verify the update
  const chain = await prisma.chain.findFirst({
    where: { chainId: '97' },
    select: {
      chainId: true,
      name: true,
      rpcUrl: true,
      rpcUrls: true,
    },
  });

  console.log('\n📋 Current BSC Testnet configuration:');
  console.log(JSON.stringify(chain, null, 2));
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

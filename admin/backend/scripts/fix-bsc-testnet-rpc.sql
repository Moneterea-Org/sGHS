-- Fix BSC Testnet RPC URLs to use official Binance endpoints
-- Run this SQL against your database to update the chain configuration

UPDATE "Chain"
SET 
  "rpcUrl" = 'https://data-seed-prebsc-1-s1.binance.org:8545',
  "rpcUrls" = ARRAY[
    'https://data-seed-prebsc-1-s1.binance.org:8545',
    'https://data-seed-prebsc-2-s1.binance.org:8545',
    'https://data-seed-prebsc-1-s2.binance.org:8545',
    'https://bsc-testnet.public.blastapi.io'
  ]::text[]
WHERE "chainId" = '97' AND "name" = 'BSC Testnet';

-- Verify the update
SELECT "chainId", "name", "rpcUrl", "rpcUrls" 
FROM "Chain" 
WHERE "chainId" = '97';

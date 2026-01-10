import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "@nomicfoundation/hardhat-ignition-ethers";
import "@nomicfoundation/hardhat-verify";
import * as dotenv from "dotenv";

dotenv.config();

const ALCHEMY_API_KEY = process.env.ALCHEMY_API_KEY;
<<<<<<< HEAD
const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;

if (!DEPLOYER_PRIVATE_KEY_ONE) {
  throw new Error("DEPLOYER_PRIVATE_KEY_ONE not set in .env");
}

=======
const DEPLOYER_PRIVATE_KEY_ONE = process.env.DEPLOYER_PRIVATE_KEY_ONE;
const DEPLOYER_PRIVATE_KEY_TWO = process.env.DEPLOYER_PRIVATE_KEY_TWO;

if (!DEPLOYER_PRIVATE_KEY_ONE) {
  throw new Error("DEPLOYER_PRIVATE_KEY_ONE not set in .env");
}

if (!DEPLOYER_PRIVATE_KEY_TWO) {
  throw new Error("DEPLOYER_PRIVATE_KEY_TWO not set in .env");
}
  
>>>>>>> 09e64a97 (chore: successful migration)
const config: HardhatUserConfig = {
  solidity: {
    version: "0.6.12",
    settings: {
      optimizer: {
        enabled: true,
        runs: 10000000,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 1337,
    },
    
    // ==========================================
    // ARBITRUM (L2)
    // ==========================================
    "arbitrum-sepolia": {
      url: ALCHEMY_API_KEY
        ? `https://arb-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`
        : "https://sepolia-rollup.arbitrum.io/rpc",
<<<<<<< HEAD
      accounts: [DEPLOYER_PRIVATE_KEY],
=======
      accounts: [DEPLOYER_PRIVATE_KEY_ONE, DEPLOYER_PRIVATE_KEY_TWO],
>>>>>>> 09e64a97 (chore: successful migration)
      chainId: 421614,
      gasPrice: 100000000, // 0.1 gwei
    },
    
    arbitrum: {
      url: ALCHEMY_API_KEY
        ? `https://arb-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`
        : "https://arb1.arbitrum.io/rpc",
<<<<<<< HEAD
      accounts: [DEPLOYER_PRIVATE_KEY],
=======
      accounts: [DEPLOYER_PRIVATE_KEY_ONE, DEPLOYER_PRIVATE_KEY_TWO],
>>>>>>> 09e64a97 (chore: successful migration)
      chainId: 42161,
    },
    
    // ==========================================
    // BASE (L2)
    // ==========================================
    "base-sepolia": {
      url: ALCHEMY_API_KEY
        ? `https://base-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`
<<<<<<< HEAD
        : "https://sepolia.base.org",
      accounts: [DEPLOYER_PRIVATE_KEY],
=======
        : "https://sepolia.base.org", 
      accounts: [DEPLOYER_PRIVATE_KEY_ONE, DEPLOYER_PRIVATE_KEY_TWO],
>>>>>>> 09e64a97 (chore: successful migration)
      chainId: 84532,
      gasPrice: 1000000000, // 1 gwei
    },
    
    base: {
      url: ALCHEMY_API_KEY
        ? `https://base-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`
        : "https://mainnet.base.org",
<<<<<<< HEAD
      accounts: [DEPLOYER_PRIVATE_KEY],
=======
      accounts: [DEPLOYER_PRIVATE_KEY_ONE, DEPLOYER_PRIVATE_KEY_TWO],
>>>>>>> 09e64a97 (chore: successful migration)
      chainId: 8453,
    },
    
    // ==========================================
    // BSC (Binance Smart Chain)
    // Note: Alchemy doesn't support BSC, using public RPC
    // ==========================================
    "bsc-testnet": {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545",
<<<<<<< HEAD
      accounts: [DEPLOYER_PRIVATE_KEY],
=======
      accounts: [DEPLOYER_PRIVATE_KEY_ONE, DEPLOYER_PRIVATE_KEY_TWO],
>>>>>>> 09e64a97 (chore: successful migration)
      chainId: 97,
    },
    
    bsc: {
      url: "https://bsc-dataseed1.binance.org",
<<<<<<< HEAD
      accounts: [DEPLOYER_PRIVATE_KEY],
=======
      accounts: [DEPLOYER_PRIVATE_KEY_ONE, DEPLOYER_PRIVATE_KEY_TWO],
>>>>>>> 09e64a97 (chore: successful migration)
      chainId: 56,
    },
  },
  
  etherscan: {
    apiKey: {
      // Arbitrum
      arbitrumOne: process.env.ARBISCAN_API_KEY || "",
      arbitrumSepolia: process.env.ARBISCAN_API_KEY || "",
      
      // Base
      base: process.env.BASESCAN_API_KEY || "",
      baseSepolia: process.env.BASESCAN_API_KEY || "",
      
      // BSC
      bsc: process.env.BSCSCAN_API_KEY || "",
      bscTestnet: process.env.BSCSCAN_API_KEY || "",
    },
    customChains: [
      {
        network: "base-sepolia",
        chainId: 84532,
        urls: {
          apiURL: "https://api-sepolia.basescan.org/api",
          browserURL: "https://sepolia.basescan.org",
        },
      },
    ],
  },
  
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

export default config;
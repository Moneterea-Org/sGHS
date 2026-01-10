// ignition/modules/deploySGHS.ts
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const StableGhanaCedisModule = buildModule("StableGhanaCedisModule", (m) => {
  // ==========================================
  // Parameters
  // ==========================================
  const tokenName = m.getParameter("tokenName", "Ghana Cedis Stablecoin");
  const tokenSymbol = m.getParameter("tokenSymbol", "sGHS");
  const tokenCurrency = m.getParameter("tokenCurrency", "GHS");
  const tokenDecimals = m.getParameter("tokenDecimals", 2);

  // Account 0: Proxy Admin (can only upgrade, cannot call functions)
  const proxyAdmin = m.getAccount(0);

  // Account 1: Platform wallet (owner, master minter, pauser, blacklister)
  const platformWallet = m.getAccount(1);

  const masterMinter = m.getParameter("masterMinter", platformWallet);
  const pauser = m.getParameter("pauser", platformWallet);
  const blacklister = m.getParameter("blacklister", platformWallet);
  const owner = m.getParameter("owner", platformWallet);

  // ==========================================
  // Deploy SignatureChecker Library
  // ==========================================
  const signatureChecker = m.library("SignatureChecker");

  // ==========================================
  // Deploy Implementation with Library
  // ==========================================
  const implementation = m.contract("StableGhanaCedis", [], {
    id: "StableGhanaCedis_Implementation",
    libraries: {
      SignatureChecker: signatureChecker,
    },
  });

  // ==========================================
  // Deploy Proxy (Account 0 becomes admin)
  // ==========================================
  const proxy = m.contract("FiatTokenProxy", [implementation], {
    id: "FiatTokenProxy",
    from: proxyAdmin,
  });

  // ==========================================
  // Initialize Token (from platform wallet - Account 1)
  // ==========================================
  const tokenAtProxy = m.contractAt("StableGhanaCedis", proxy, {
    id: "StableGhanaCedis_Proxy",
  });

  const initializeCall = m.call(tokenAtProxy, "initialize", [
    tokenName,
    tokenSymbol,
    tokenCurrency,
    tokenDecimals,
    masterMinter,
    pauser,
    blacklister,
    owner,
  ], {
    id: "Initialize_StableGhanaCedis",
    from: platformWallet,
  });

  // ==========================================
  // Configure Platform Wallet as Minter (MINT WALLET)
  // MUST happen AFTER initialization
  // 
  // Note: This configures Account 1 as the MINT WALLET.
  // After deployment, run scripts/setupWallets.ts to configure
  // the BURN WALLET separately.
  // ==========================================
  const mintAllowance = m.getParameter("mintAllowance", "1000000000"); // 10M sGHS with 2 decimals (default)

  m.call(tokenAtProxy, "configureMinter", [
    platformWallet,
    mintAllowance,
  ], {
    id: "Configure_Mint_Wallet",
    from: platformWallet,
    after: [initializeCall], // 👈 Wait for initialization to complete first
  });

  // ==========================================
  // Return Deployed Contracts
  // ==========================================
  return {
    signatureChecker,
    implementation,
    proxy,
    token: tokenAtProxy,
  };
});

export default StableGhanaCedisModule;
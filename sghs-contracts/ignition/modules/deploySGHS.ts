// ignition/modules/deploySGHS.ts
<<<<<<< HEAD

=======
>>>>>>> 09e64a97 (chore: successful migration)
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const StableGhanaCedisModule = buildModule("StableGhanaCedisModule", (m) => {
  // ==========================================
  // Parameters
  // ==========================================
  const tokenName = m.getParameter("tokenName", "Ghana Cedis Stablecoin");
  const tokenSymbol = m.getParameter("tokenSymbol", "sGHS");
  const tokenCurrency = m.getParameter("tokenCurrency", "GHS");
  const tokenDecimals = m.getParameter("tokenDecimals", 2);
  
<<<<<<< HEAD
  const deployer = m.getAccount(0);
  
  const masterMinter = m.getParameter("masterMinter", deployer);
  const pauser = m.getParameter("pauser", deployer);
  const blacklister = m.getParameter("blacklister", deployer);
  const owner = m.getParameter("owner", deployer);
=======
  // Account 0: Proxy Admin (can only upgrade, cannot call functions)
  const proxyAdmin = m.getAccount(0);
  
  // Account 1: Platform wallet (owner, master minter, pauser, blacklister)
  const platformWallet = m.getAccount(1);
  
  const masterMinter = m.getParameter("masterMinter", platformWallet);
  const pauser = m.getParameter("pauser", platformWallet);
  const blacklister = m.getParameter("blacklister", platformWallet);
  const owner = m.getParameter("owner", platformWallet);
>>>>>>> 09e64a97 (chore: successful migration)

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
<<<<<<< HEAD
  // Deploy Proxy
  // ==========================================
  const proxy = m.contract("FiatTokenProxy", [implementation], {
    id: "FiatTokenProxy",
    from: proxyAdmin,
  });

  // ==========================================
  // Initialize Token (attach implementation ABI to proxy address)
=======
  // Deploy Proxy (Account 0 becomes admin)
  // ==========================================
  const proxy = m.contract("FiatTokenProxy", [implementation], {
    id: "FiatTokenProxy",
    from: proxyAdmin,
  });

  // ==========================================
  // Initialize Token (from platform wallet - Account 1)
>>>>>>> 09e64a97 (chore: successful migration)
  // ==========================================
  const tokenAtProxy = m.contractAt("StableGhanaCedis", proxy, {
    id: "StableGhanaCedis_Proxy",
  });

<<<<<<< HEAD
  m.call(tokenAtProxy, "initialize", [
=======
  const initializeCall = m.call(tokenAtProxy, "initialize", [
>>>>>>> 09e64a97 (chore: successful migration)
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
<<<<<<< HEAD
=======
    from: platformWallet,
  });

  // ==========================================
  // Configure Platform Wallet as Minter
  // MUST happen AFTER initialization
  // ==========================================
  const mintAllowance = "1000000000"; // 10M sGHS with 2 decimals
  
  m.call(tokenAtProxy, "configureMinter", [
    platformWallet,
    mintAllowance,
  ], {
    id: "Configure_Platform_Minter",
    from: platformWallet,
    after: [initializeCall], // 👈 Wait for initialization to complete first
>>>>>>> 09e64a97 (chore: successful migration)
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
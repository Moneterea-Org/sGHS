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
  
  const deployer = m.getAccount(0);
  
  const masterMinter = m.getParameter("masterMinter", deployer);
  const pauser = m.getParameter("pauser", deployer);
  const blacklister = m.getParameter("blacklister", deployer);
  const owner = m.getParameter("owner", deployer);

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
  // Deploy Proxy
  // ==========================================
  const proxy = m.contract("FiatTokenProxy", [implementation], {
    id: "FiatTokenProxy",
  });

  // ==========================================
  // Initialize Token (attach implementation ABI to proxy address)
  // ==========================================
  const tokenAtProxy = m.contractAt("StableGhanaCedis", proxy, {
    id: "StableGhanaCedis_Proxy",
  });

  m.call(tokenAtProxy, "initialize", [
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
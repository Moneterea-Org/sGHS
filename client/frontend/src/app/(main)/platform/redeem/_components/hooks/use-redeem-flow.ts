"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import type { Chain } from "@/services/wallet.service";
import type { FiatAccount } from "@/services/fiat-accounts.service";
import type { Wallet } from "@/services/wallet.service";
import type { TokenBalancePerChain } from "@/services/balances.service";

export type RedeemStep = "chain" | "amount" | "wallet" | "fiat-account" | "review" | "confirming";

export interface FeeCalculation {
  amount: number;
  processingFee: number;
  processingFeeRate: number;
  fiatAmount: number;
  currency: string;
}

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export interface RedeemFlowState {
  // Step management
  currentStep: RedeemStep;
  
  // Selection state
  selectedChain: Chain | null;
  selectedWallet: Wallet | null;
  selectedFiatAccount: FiatAccount | null;
  amount: number;
  
  // Data
  perChainBalances: TokenBalancePerChain[];
  
  // Computed values
  availableBalance: number;
  fees: FeeCalculation | null;
  
  // Actions
  setChain: (chain: Chain | null) => void;
  setWallet: (wallet: Wallet | null) => void;
  setFiatAccount: (account: FiatAccount | null) => void;
  setAmount: (amount: number) => void;
  setStep: (step: RedeemStep) => void;
  nextStep: () => void;
  previousStep: () => void;
  validateStep: () => ValidationResult;
  reset: () => void;
}

const STEP_ORDER: RedeemStep[] = ["chain", "amount", "wallet", "fiat-account", "review", "confirming"];

export function useRedeemFlow(
  initialPerChainBalances: TokenBalancePerChain[] = [],
  feeRate: number = 0.01
): RedeemFlowState {
  const [currentStep, setCurrentStep] = useState<RedeemStep>("chain");
  const [selectedChain, setSelectedChain] = useState<Chain | null>(null);
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null);
  const [selectedFiatAccount, setSelectedFiatAccount] = useState<FiatAccount | null>(null);
  const [amount, setAmount] = useState<number>(0);
  
  // Use initialPerChainBalances directly in useMemo - it will update when prop changes
  const perChainBalances = initialPerChainBalances;

  // Get available balance for selected chain
  const availableBalance = useMemo(() => {
    if (!selectedChain) return 0;
    const chainBalance = perChainBalances.find(
      (b) => b.chainId === selectedChain.chainId
    );
    return chainBalance?.balance ?? 0;
  }, [selectedChain, perChainBalances]);

  // Calculate fees
  const fees = useMemo<FeeCalculation | null>(() => {
    if (amount <= 0) return null;
    
    const processingFee = amount * feeRate;
    const fiatAmount = amount - processingFee;
    
    return {
      amount,
      processingFee,
      processingFeeRate: feeRate,
      fiatAmount,
      currency: "GHS",
    };
  }, [amount, feeRate]);

  // Navigation
  const nextStep = useCallback(() => {
    const currentIndex = STEP_ORDER.indexOf(currentStep);
    if (currentIndex < STEP_ORDER.length - 1) {
      setCurrentStep(STEP_ORDER[currentIndex + 1]);
    }
  }, [currentStep]);

  const previousStep = useCallback(() => {
    const currentIndex = STEP_ORDER.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(STEP_ORDER[currentIndex - 1]);
    }
  }, [currentStep]);

  // Validation
  const validateStep = useCallback((): ValidationResult => {
    switch (currentStep) {
      case "chain":
        if (!selectedChain) {
          return { isValid: false, error: "Please select a blockchain network" };
        }
        if (availableBalance <= 0) {
          return { isValid: false, error: "Selected chain has no available balance" };
        }
        return { isValid: true };

      case "amount":
        if (!selectedChain) {
          return { isValid: false, error: "Please select a chain first" };
        }
        if (amount <= 0) {
          return { isValid: false, error: "Please enter a valid amount" };
        }
        if (amount > availableBalance) {
          return {
            isValid: false,
            error: `Amount exceeds available balance. Maximum: ${availableBalance.toFixed(2)} sGHS`,
          };
        }
        return { isValid: true };

      case "wallet":
        if (!selectedWallet) {
          return { isValid: false, error: "Please select a wallet" };
        }
        if (!selectedChain) {
          return { isValid: false, error: "Chain not selected" };
        }
        if (selectedWallet.preferredChainId !== selectedChain.chainId) {
          return { isValid: false, error: "Selected wallet does not match chain" };
        }
        return { isValid: true };

      case "fiat-account":
        if (!selectedFiatAccount) {
          return { isValid: false, error: "Please select a fiat account" };
        }
        return { isValid: true };

      case "review":
        if (!selectedChain || !selectedWallet || !selectedFiatAccount || amount <= 0) {
          return { isValid: false, error: "Missing required information" };
        }
        return { isValid: true };

      default:
        return { isValid: true };
    }
  }, [currentStep, selectedChain, selectedWallet, selectedFiatAccount, amount, availableBalance]);

  // Reset function
  const reset = useCallback(() => {
    setCurrentStep("chain");
    setSelectedChain(null);
    setSelectedWallet(null);
    setSelectedFiatAccount(null);
    setAmount(0);
  }, []);

  return {
    currentStep,
    selectedChain,
    selectedWallet,
    selectedFiatAccount,
    amount,
    perChainBalances,
    availableBalance,
    fees,
    setChain: setSelectedChain,
    setWallet: setSelectedWallet,
    setFiatAccount: setSelectedFiatAccount,
    setAmount,
    setStep: setCurrentStep,
    nextStep,
    previousStep,
    validateStep,
    reset,
  };
}


"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Settings, Wallet, Network, Info, CheckCircle2, ShieldCheck } from "lucide-react";
import { useAllChainsWalletStatus, useSetupWallets, useVerifyWallets } from "@/hooks/use-wallet-setup";
import { useBlockchainSettings } from "@/hooks/use-blockchain-settings";
import { toast } from "sonner";
import { ErrorHandler } from "@/lib/errors/handler";
import type { BlockchainSettingsResponse } from "@/lib/api/blockchain-settings";
import type { WalletStatus } from "@/lib/api/wallet-setup";

interface WalletSetupTabProps {
  initialData?: BlockchainSettingsResponse;
}

export function WalletSetupTab({ initialData }: WalletSetupTabProps) {
  const { data: settings } = useBlockchainSettings(initialData);
  const { data: walletStatuses, isLoading, error, refetch } = useAllChainsWalletStatus();
  const setupWallets = useSetupWallets();
  const verifyWallets = useVerifyWallets();

  const [openReconfigureDialog, setOpenReconfigureDialog] = useState<string | null>(null);
  const [reconfigureData, setReconfigureData] = useState({
    burnWalletAddress: "",
    privateKey: "",
  });
  const [verificationResult, setVerificationResult] = useState<WalletStatus | null>(null);

  const handleReconfigure = (chainId: string) => {
    const status = walletStatuses?.find((s) => s.chainId === chainId);
    setReconfigureData({
      burnWalletAddress: status?.burnWallet?.address || "",
      privateKey: "",
    });
    setVerificationResult(null);
    setOpenReconfigureDialog(chainId);
  };

  const handleSetupWallet = (chainId: string) => {
    if (!reconfigureData.burnWalletAddress.trim()) {
      toast.error("Please enter a burn wallet address");
      return;
    }

    // Validate Ethereum address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(reconfigureData.burnWalletAddress)) {
      toast.error("Invalid Ethereum address format. Must be 0x followed by 40 hex characters.");
      return;
    }

    setupWallets.mutate(
      {
        chainId,
        burnWalletAddress: reconfigureData.burnWalletAddress.trim(),
        privateKey: reconfigureData.privateKey.trim() || undefined,
      },
      {
        onSuccess: () => {
          setOpenReconfigureDialog(null);
          setReconfigureData({
            burnWalletAddress: "",
            privateKey: "",
          });
          setVerificationResult(null);
          refetch();
        },
      },
    );
  };

  const handleVerifyWallet = (chainId: string) => {
    if (!reconfigureData.burnWalletAddress.trim()) {
      toast.error("Please enter a burn wallet address to verify");
      return;
    }

    // Validate Ethereum address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(reconfigureData.burnWalletAddress)) {
      toast.error("Invalid Ethereum address format. Must be 0x followed by 40 hex characters.");
      return;
    }

    verifyWallets.mutate(
      {
        chainId,
        burnWalletAddress: reconfigureData.burnWalletAddress.trim(),
      },
      {
        onSuccess: (data) => {
          setVerificationResult(data.burnWallet);
        },
      },
    );
  };

  const isSubmitting = setupWallets.isPending;
  const isVerifying = verifyWallets.isPending;

  // Get chains from settings and match with wallet statuses
  const chainsWithStatus = settings?.chains.map((chain) => {
    const status = walletStatuses?.find((s) => s.chainId === chain.chainId);
    return {
      chain,
      status,
    };
  }) || [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Wallet Setup</h2>
          <p className="text-muted-foreground text-sm">Configure wallet integrations and settings.</p>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Wallet Setup</h2>
          <p className="text-muted-foreground text-sm">Configure wallet integrations and settings.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
              Unable to load wallet setup. Please try again.
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Wallet Setup</h2>
        <p className="text-muted-foreground text-sm">Configure wallet integrations and settings.</p>
      </div>

      <Alert>
        <Info className="size-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">Burn Wallet Architecture</p>
            <p className="text-sm">
              Each blockchain network requires a burn wallet for processing redemptions.
            </p>
            <ul className="text-sm list-disc list-inside space-y-1 ml-2">
              <li>
                <strong>Master Minter:</strong> A single master minter account (configured in backend .env) is used across all chains for minting operations
              </li>
              <li>
                <strong>Burn Wallet:</strong> Configured per-chain, can only burn sGHS tokens during redemptions (configured as minter with 0 allowance for burn-only)
              </li>
            </ul>
            <p className="text-xs text-muted-foreground mt-2">
              The burn wallet will be configured on-chain (as a minter) and stored in the database. The private key must be set in the backend environment variable: <code className="bg-muted px-1 rounded">BURN_WALLET_PRIVATE_KEY_{`{CHAIN_ID}`}</code>
            </p>
          </div>
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Chain Wallet Configuration</CardTitle>
          <CardDescription>Manage burn wallet configurations for each blockchain network.</CardDescription>
        </CardHeader>
        <CardContent>
          {chainsWithStatus.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No chains configured. Please configure chains first.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {chainsWithStatus.map(({ chain, status }) => {
                const isConfigured = status?.burnWallet?.isMinter === true;
                const contractAddress = status?.contractAddress || 
                  settings?.smartContracts.find((sc) => sc.chainId === chain.chainId)?.contractAddress || 
                  "Not configured";
                const masterMinter = status?.masterMinter || "Not available";
                const burnWallet = status?.burnWallet;

                return (
                  <Card key={chain.id} className="relative">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{chain.name}</h3>
                          {chain.isTestnet && <Badge variant="outline">Testnet</Badge>}
                        </div>
                        {isConfigured && (
                          <Badge variant="default" className="flex items-center gap-1">
                            <CheckCircle2 className="size-3" />
                            Configured
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Network className="size-4" />
                        <span>{chain.shortName}</span>
                        <span>•</span>
                        <span>Chain ID: {chain.chainId}</span>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Contract Address</Label>
                        <Input
                          value={contractAddress}
                          readOnly
                          className="font-mono text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Master Minter</Label>
                        <Input
                          value={masterMinter}
                          readOnly
                          className="font-mono text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Wallet className="size-4 text-muted-foreground" />
                          <Label className="text-xs text-muted-foreground">Burn Wallet</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            value={burnWallet?.address || "Not configured"}
                            readOnly
                            className="font-mono text-sm flex-1"
                          />
                          {isConfigured && (
                            <CheckCircle2 className="size-5 text-green-600 shrink-0" />
                          )}
                        </div>
                        {burnWallet && (
                          <p className="text-xs text-muted-foreground">
                            Allowance: {burnWallet.allowance} sGHS
                          </p>
                        )}
                      </div>

                      <Dialog open={openReconfigureDialog === chain.chainId} onOpenChange={(open) => {
                        if (!open && !isSubmitting) {
                          setOpenReconfigureDialog(null);
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={() => handleReconfigure(chain.chainId)}
                            disabled={isSubmitting}
                          >
                            <Settings className="mr-2 size-4" />
                            {isConfigured ? "Reconfigure" : "Configure"}
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>
                              {isConfigured ? "Reconfigure" : "Configure"} Burn Wallet
                            </DialogTitle>
                            <DialogDescription>
                              Configure the burn wallet for {chain.name} (Chain ID: {chain.chainId}).
                              The private key must be set in the backend environment variable: <code className="bg-muted px-1 rounded">BURN_WALLET_PRIVATE_KEY_{chain.chainId}</code>
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="burn-wallet-address">Burn Wallet Address *</Label>
                              <Input
                                id="burn-wallet-address"
                                value={reconfigureData.burnWalletAddress}
                                onChange={(e) => {
                                  setReconfigureData({
                                    ...reconfigureData,
                                    burnWalletAddress: e.target.value,
                                  });
                                  // Clear verification result when address changes
                                  if (verificationResult) {
                                    setVerificationResult(null);
                                  }
                                }}
                                placeholder="0x..."
                                disabled={isSubmitting || isVerifying}
                                className="font-mono"
                              />
                              <p className="text-xs text-muted-foreground">
                                Ethereum address format (0x followed by 40 hex characters)
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="private-key">Private Key (Optional)</Label>
                              <Input
                                id="private-key"
                                type="password"
                                value={reconfigureData.privateKey}
                                onChange={(e) =>
                                  setReconfigureData({
                                    ...reconfigureData,
                                    privateKey: e.target.value,
                                  })
                                }
                                placeholder="0x..."
                                disabled={isSubmitting}
                                className="font-mono"
                              />
                              <p className="text-xs text-muted-foreground">
                                For validation only. Must be set in backend .env as BURN_WALLET_PRIVATE_KEY_{chain.chainId}
                              </p>
                            </div>
                            {verificationResult && (
                              <div className="rounded-lg border p-4 bg-muted/50 space-y-2">
                                <div className="flex items-center gap-2">
                                  <ShieldCheck className="size-4 text-green-600" />
                                  <Label className="font-medium">Verification Results</Label>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <div>
                                    <span className="text-muted-foreground">Is Minter:</span>
                                    <span className={`ml-2 font-medium ${verificationResult.isMinter ? "text-green-600" : "text-red-600"}`}>
                                      {verificationResult.isMinter ? "Yes" : "No"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Allowance:</span>
                                    <span className="ml-2 font-medium">{verificationResult.allowance} sGHS</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Can Mint:</span>
                                    <span className={`ml-2 font-medium ${verificationResult.canMint ? "text-green-600" : "text-muted-foreground"}`}>
                                      {verificationResult.canMint ? "Yes" : "No"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Can Burn:</span>
                                    <span className={`ml-2 font-medium ${verificationResult.canBurn ? "text-green-600" : "text-red-600"}`}>
                                      {verificationResult.canBurn ? "Yes" : "No"}
                                    </span>
                                  </div>
                                </div>
                                {verificationResult.isMinter && verificationResult.allowance === "0" && (
                                  <p className="text-xs text-green-600 mt-2">
                                    ✓ Burn wallet is correctly configured as minter with 0 allowance (burn-only)
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          <DialogFooter className="flex-col sm:flex-row gap-2">
                            <Button
                              variant="outline"
                              onClick={() => {
                                setOpenReconfigureDialog(null);
                                setVerificationResult(null);
                              }}
                              disabled={isSubmitting || isVerifying}
                              className="w-full sm:w-auto"
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => handleVerifyWallet(chain.chainId)}
                              disabled={isSubmitting || isVerifying || !reconfigureData.burnWalletAddress.trim()}
                              className="w-full sm:w-auto"
                            >
                              {isVerifying ? (
                                <>
                                  <Loader2 className="mr-2 size-4 animate-spin" />
                                  Verifying...
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="mr-2 size-4" />
                                  Verify Configuration
                                </>
                              )}
                            </Button>
                            <Button
                              onClick={() => handleSetupWallet(chain.chainId)}
                              disabled={isSubmitting || isVerifying}
                              className="w-full sm:w-auto"
                            >
                              {isSubmitting ? (
                                <>
                                  <Loader2 className="mr-2 size-4 animate-spin" />
                                  Configuring...
                                </>
                              ) : (
                                "Configure"
                              )}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

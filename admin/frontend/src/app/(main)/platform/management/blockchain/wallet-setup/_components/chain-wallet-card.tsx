"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Network,
  Wallet,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Settings,
} from "lucide-react";
import { ChainWalletStatus } from "@/types/blockchain-wallets";
import { ActiveChain } from "@/types/burn-addresses";
import { cn } from "@/lib/utils";

interface ChainWalletCardProps {
  chain: ActiveChain;
  walletStatus: ChainWalletStatus | null;
  onSetupClick: () => void;
}

export function ChainWalletCard({
  chain,
  walletStatus,
  onSetupClick,
}: ChainWalletCardProps) {
  const mintWallet = walletStatus?.mintWallet;
  const burnWallet = walletStatus?.burnWallet;
  const contractAddress = walletStatus?.contractAddress;
  const masterMinter = walletStatus?.masterMinter;

  // Determine overall status
  const isFullyConfigured =
    mintWallet?.isMinter &&
    burnWallet?.isMinter &&
    contractAddress &&
    masterMinter;

  const isPartiallyConfigured =
    (mintWallet?.isMinter || burnWallet?.isMinter) && !isFullyConfigured;

  const isNotConfigured = !mintWallet?.isMinter && !burnWallet?.isMinter;

  return (
    <Card
      className={cn(
        "transition-all hover:shadow-lg",
        isFullyConfigured && "border-green-200 dark:border-green-900",
        isPartiallyConfigured && "border-yellow-200 dark:border-yellow-900",
        isNotConfigured && "border-red-200 dark:border-red-900"
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Network className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">{chain.chainName}</CardTitle>
              <CardDescription className="text-xs font-mono">
                Chain ID: {chain.chainId}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {chain.isTestnet && (
              <Badge variant="secondary" className="text-xs">
                Testnet
              </Badge>
            )}
            {isFullyConfigured && (
              <Badge variant="default" className="bg-green-500 text-xs">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Configured
              </Badge>
            )}
            {isPartiallyConfigured && (
              <Badge variant="default" className="bg-yellow-500 text-xs">
                <AlertCircle className="h-3 w-3 mr-1" />
                Partial
              </Badge>
            )}
            {isNotConfigured && (
              <Badge variant="destructive" className="text-xs">
                <XCircle className="h-3 w-3 mr-1" />
                Not Setup
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Contract Info */}
        {contractAddress ? (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Contract Address
            </p>
            <p className="text-xs font-mono bg-muted p-2 rounded truncate">
              {contractAddress}
            </p>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">
            Contract not deployed
          </div>
        )}

        {/* Master Minter */}
        {masterMinter && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Master Minter
            </p>
            <p className="text-xs font-mono bg-muted p-2 rounded truncate">
              {masterMinter}
            </p>
          </div>
        )}

        {/* Mint Wallet Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-blue-500" />
              <p className="text-sm font-medium">Mint Wallet</p>
            </div>
            {mintWallet?.isMinter ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="h-4 w-4 text-red-500" />
            )}
          </div>
          {mintWallet ? (
            <div className="space-y-1 pl-6">
              <p className="text-xs font-mono text-muted-foreground truncate">
                {mintWallet.address}
              </p>
              <div className="flex items-center gap-2">
                <Badge
                  variant={mintWallet.canMint ? "default" : "secondary"}
                  className="text-xs"
                >
                  Allowance: {parseFloat(mintWallet.allowance).toLocaleString()} sGHS
                </Badge>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground pl-6">
              Not configured
            </p>
          )}
        </div>

        {/* Burn Wallet Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-orange-500" />
              <p className="text-sm font-medium">Burn Wallet</p>
            </div>
            {burnWallet?.isMinter ? (
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="h-4 w-4 text-red-500" />
            )}
          </div>
          {burnWallet ? (
            <div className="space-y-1 pl-6">
              <p className="text-xs font-mono text-muted-foreground truncate">
                {burnWallet.address}
              </p>
              <div className="flex items-center gap-2">
                <Badge
                  variant={burnWallet.canBurn ? "default" : "secondary"}
                  className="text-xs"
                >
                  Allowance: {parseFloat(burnWallet.allowance).toLocaleString()} sGHS
                </Badge>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground pl-6">
              Not configured
            </p>
          )}
        </div>

        {/* Action Button */}
        <Button
          onClick={onSetupClick}
          className="w-full"
          variant={isFullyConfigured ? "outline" : "default"}
        >
          <Settings className="h-4 w-4 mr-2" />
          {isFullyConfigured ? "Reconfigure" : "Setup Wallets"}
        </Button>
      </CardContent>
    </Card>
  );
}


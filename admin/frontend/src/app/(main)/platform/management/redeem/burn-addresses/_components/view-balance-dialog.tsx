"use client";

import { useState } from "react";
import { Loader2, Wallet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { BurnAddress } from "@/types/burn-addresses";
import { useBurnWalletBalance } from "@/hooks/use-burn-addresses";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

interface ViewBalanceDialogProps {
  address: BurnAddress;
  children: React.ReactNode;
}

export function ViewBalanceDialog({ address, children }: ViewBalanceDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const { data: balance, isLoading, error } = useBurnWalletBalance(
    address.walletId || "",
    isOpen && !!address.walletId // Only fetch when dialog is open and wallet ID is available
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Burn Wallet Balance</DialogTitle>
          <DialogDescription>
            View balance and transaction statistics for this burn wallet.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Chain</span>
              <Badge variant="outline">{address.chainName}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Address</span>
              <code className="text-xs font-mono">{address.address}</code>
            </div>
          </div>

          {!address.walletId && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
              <p className="text-sm text-destructive">
                Wallet ID is missing. Cannot load balance.
              </p>
            </div>
          )}

          {isLoading && address.walletId && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {error && address.walletId && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
              <p className="text-sm text-destructive">
                Failed to load balance. The wallet may not be registered in the system.
              </p>
            </div>
          )}

          {balance && (
            <div className="grid gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Current Balance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">sGHS Balance</span>
                      <span className="text-lg font-semibold">{balance.balance} {balance.currency}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Native Balance</span>
                      <span className="text-sm">{balance.nativeBalance} {balance.nativeCurrency}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Total Received</span>
                      <span className="font-medium">{balance.totalReceived} {balance.currency}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Total Burned</span>
                      <span className="font-medium">{balance.totalBurned} {balance.currency}</span>
                    </div>
                    {balance.lastSyncedAt && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Last Synced</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(balance.lastSyncedAt), "PPp")}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}


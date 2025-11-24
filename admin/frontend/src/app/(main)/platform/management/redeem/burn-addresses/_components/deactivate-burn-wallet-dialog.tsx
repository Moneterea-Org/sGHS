"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, CheckCircle2 } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BurnAddress } from "@/types/burn-addresses";
import { useToggleBurnWalletStatus } from "@/hooks/use-burn-addresses";

interface ToggleBurnWalletDialogProps {
  address: BurnAddress;
  action: "activate" | "deactivate";
  children: React.ReactNode;
}

export function ToggleBurnWalletDialog({
  address,
  action,
  children,
}: ToggleBurnWalletDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const toggleMutation = useToggleBurnWalletStatus(action);
  const isActivate = action === "activate";

  const handleToggle = async () => {
    if (!address.walletId) {
      console.error(`Wallet ID is missing. Cannot ${action}.`);
      return;
    }

    try {
      await toggleMutation.mutateAsync(address.walletId);
      setIsOpen(false);
    } catch (error) {
      // Error is handled by the mutation hook
      console.error(`Error ${action}ing burn wallet:`, error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {isActivate ? "Activate Burn Wallet" : "Deactivate Burn Wallet"}
          </DialogTitle>
          <DialogDescription>
            {isActivate
              ? "Are you sure you want to activate this burn wallet? It will be available for redemptions."
              : "Are you sure you want to deactivate this burn wallet? It will no longer be used for redemptions."}
          </DialogDescription>
        </DialogHeader>
        {!isActivate && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription>
              Deactivating this wallet will prevent it from being used for future redemptions.
              Existing redemptions will not be affected.
            </AlertDescription>
          </Alert>
        )}
        {isActivate && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Activate Wallet</AlertTitle>
            <AlertDescription>
              Activating this wallet will make it available for future redemptions.
            </AlertDescription>
          </Alert>
        )}
        <div className="grid gap-2 py-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Chain</span>
            <span className="text-sm font-medium">{address.chainName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Address</span>
            <code className="text-xs font-mono">{address.address.slice(0, 10)}...</code>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={toggleMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant={isActivate ? "default" : "destructive"}
            onClick={handleToggle}
            disabled={toggleMutation.isPending || !address.walletId}
          >
            {toggleMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isActivate ? "Activating..." : "Deactivating..."}
              </>
            ) : (
              isActivate ? "Activate" : "Deactivate"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Backward compatibility - keep the old component name
export function DeactivateBurnWalletDialog({
  address,
  children,
}: {
  address: BurnAddress;
  children: React.ReactNode;
}) {
  return (
    <ToggleBurnWalletDialog address={address} action="deactivate">
      {children}
    </ToggleBurnWalletDialog>
  );
}


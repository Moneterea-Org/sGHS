"use client";

import React, { useState, useCallback } from "react";
import { Loader2, Plus, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useAddBurnWallet, useActiveChains } from "@/hooks/use-burn-addresses";

const addBurnWalletSchema = z.object({
  chainId: z.string().min(1, "Chain ID is required"),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"),
  // privateKey is optional - only used for validation if provided
  privateKey: z.string().optional(),
});

type FormData = z.infer<typeof addBurnWalletSchema>;

type AddBurnWalletDialogProps = {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
};

export function AddBurnWalletDialog({
  isDialogOpen,
  setIsDialogOpen,
}: AddBurnWalletDialogProps) {
  const [formData, setFormData] = useState<Partial<FormData>>({
    chainId: "",
    address: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  const addBurnWalletMutation = useAddBurnWallet();
  const { data: activeChains = [], isLoading: isLoadingChains } = useActiveChains();

  const resetState = useCallback(() => {
    setFormData({
      chainId: "",
      address: "",
    });
    setErrors({});
  }, []);

  const handleCreateBurnWallet = async () => {
    // Validate form
    const validation = addBurnWalletSchema.safeParse(formData);
    if (!validation.success) {
      const fieldErrors: Partial<Record<keyof FormData, string>> = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0] as keyof FormData] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});

    try {
      // Only send chainId and address - privateKey should be in env vars
      await addBurnWalletMutation.mutateAsync({
        chainId: validation.data.chainId,
        address: validation.data.address,
        // privateKey is optional - only send if provided for validation
        ...(validation.data.privateKey && { privateKey: validation.data.privateKey }),
      });
      setIsDialogOpen(false);
      resetState();
    } catch (error) {
      // Error is handled by the mutation hook
      console.error("Error creating burn wallet:", error);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (addBurnWalletMutation.isPending) return;
    
    if (!open) {
      resetState();
    }
    setIsDialogOpen(open);
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Burn Wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Burn Wallet</DialogTitle>
          <DialogDescription>
            Add a new burn wallet for token redemption. The private key must be configured in the environment variables by the development team.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Alert variant="default" className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertTitle className="text-amber-900 dark:text-amber-100">
              System-Level Configuration Required
            </AlertTitle>
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              <strong>Important:</strong> Burn wallets require system-level configuration by the development team:
              <br />
              <br />
              <strong>1. Private Key:</strong> Must be set in environment variable:{" "}
              <code className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/50 rounded text-xs font-mono">
                BURN_WALLET_PRIVATE_KEY_{formData.chainId || "CHAIN_ID"}
              </code>
              <br />
              <br />
              <strong>2. Contract Minter Role:</strong> The burn wallet address <strong>MUST</strong> be configured as a minter on the sGHS contract. 
              This requires calling <code className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/50 rounded text-xs font-mono">configureMinter(burnWalletAddress, 0)</code> using the master minter role.
              <br />
              <br />
              <strong>⚠️ Without the minter role, burn operations will fail.</strong>
              <br />
              <br />
              Contact the development team to complete both configurations before proceeding.
            </AlertDescription>
          </Alert>
          <div className="grid gap-2">
            <Label htmlFor="chainId">Chain ID *</Label>
            <Select
              value={formData.chainId}
              onValueChange={(value) => {
                setFormData((prev) => ({ ...prev, chainId: value }));
                setErrors((prev) => ({ ...prev, chainId: undefined }));
              }}
              disabled={isLoadingChains}
            >
              <SelectTrigger id="chainId">
                <SelectValue placeholder={isLoadingChains ? "Loading chains..." : "Select a chain"} />
              </SelectTrigger>
              <SelectContent>
                {activeChains.length === 0 && !isLoadingChains ? (
                  <SelectItem value="no-chains" disabled>
                    No active chains available
                  </SelectItem>
                ) : (
                  activeChains.map((chain) => (
                    <SelectItem key={chain.chainId} value={chain.chainId}>
                      {chain.chainName} ({chain.chainId}){chain.isTestnet ? " - Testnet" : ""}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.chainId && (
              <p className="text-sm text-destructive">{errors.chainId}</p>
            )}
            {isLoadingChains && (
              <p className="text-sm text-muted-foreground">Loading available chains...</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address">Wallet Address *</Label>
            <Input
              id="address"
              placeholder="0x..."
              value={formData.address || ""}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, address: e.target.value }));
                setErrors((prev) => ({ ...prev, address: undefined }));
              }}
              className={errors.address ? "border-destructive" : ""}
            />
            {errors.address && (
              <p className="text-sm text-destructive">{errors.address}</p>
            )}
          </div>

        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setIsDialogOpen(false)}
            disabled={addBurnWalletMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateBurnWallet}
            disabled={addBurnWalletMutation.isPending}
          >
            {addBurnWalletMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              "Add Wallet"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


"use client";

import React, { useState, useCallback } from "react";
import { Loader2, Plus } from "lucide-react";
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
import { useAddBurnWallet } from "@/hooks/use-burn-addresses";

const addBurnWalletSchema = z.object({
  chainId: z.string().min(1, "Chain ID is required"),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"),
  privateKey: z.string(), // Allow any private key to pass
});

type FormData = z.infer<typeof addBurnWalletSchema>;

type AddBurnWalletDialogProps = {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
};

// Common blockchain chain IDs
const CHAIN_OPTIONS = [
  { value: "84532", label: "Base Sepolia (84532)" },
  { value: "137", label: "Polygon (137)" },
  { value: "1", label: "Ethereum Mainnet (1)" },
  { value: "11155111", label: "Sepolia (11155111)" },
  { value: "8453", label: "Base Mainnet (8453)" },
  { value: "42161", label: "Arbitrum One (42161)" },
  { value: "10", label: "Optimism (10)" },
  { value: "56", label: "BNB Smart Chain Mainnet (56)" },
  { value: "97", label: "BNB Smart Chain Testnet (97)" },
];

export function AddBurnWalletDialog({
  isDialogOpen,
  setIsDialogOpen,
}: AddBurnWalletDialogProps) {
  const [formData, setFormData] = useState<Partial<FormData>>({
    chainId: "",
    address: "",
    privateKey: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [showPrivateKey, setShowPrivateKey] = useState(false);

  const addBurnWalletMutation = useAddBurnWallet();

  const resetState = useCallback(() => {
    setFormData({
      chainId: "",
      address: "",
      privateKey: "",
    });
    setErrors({});
    setShowPrivateKey(false);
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
      await addBurnWalletMutation.mutateAsync(validation.data);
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
            Add a new burn wallet for token redemption. The private key will be securely stored.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="chainId">Chain ID *</Label>
            <Select
              value={formData.chainId}
              onValueChange={(value) => {
                setFormData((prev) => ({ ...prev, chainId: value }));
                setErrors((prev) => ({ ...prev, chainId: undefined }));
              }}
            >
              <SelectTrigger id="chainId">
                <SelectValue placeholder="Select a chain" />
              </SelectTrigger>
              <SelectContent>
                {CHAIN_OPTIONS.map((chain) => (
                  <SelectItem key={chain.value} value={chain.value}>
                    {chain.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.chainId && (
              <p className="text-sm text-destructive">{errors.chainId}</p>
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

          <div className="grid gap-2">
            <Label htmlFor="privateKey">Private Key *</Label>
            <div className="flex gap-2">
              <Input
                id="privateKey"
                type={showPrivateKey ? "text" : "password"}
                placeholder="0x..."
                value={formData.privateKey || ""}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, privateKey: e.target.value }));
                  setErrors((prev) => ({ ...prev, privateKey: undefined }));
                }}
                className={errors.privateKey ? "border-destructive" : ""}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowPrivateKey(!showPrivateKey)}
              >
                {showPrivateKey ? "Hide" : "Show"}
              </Button>
            </div>
            {errors.privateKey && (
              <p className="text-sm text-destructive">{errors.privateKey}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Private key must be in hex format (0x followed by 64 characters)
            </p>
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


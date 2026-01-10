"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useSetupWallets, useVerifyWallets } from "@/hooks/use-blockchain-wallets";
import { ChainWalletStatus } from "@/types/blockchain-wallets";
import { Loader2, Wallet, CheckCircle2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const setupWalletsSchema = z.object({
  burnWalletAddress: z
    .string()
    .min(1, "Burn wallet address is required")
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"),
  privateKey: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^(0x)?[a-fA-F0-9]{64}$/.test(val),
      "Invalid private key format (must be 64 hex characters)",
    ),
});

type SetupWalletsFormData = z.infer<typeof setupWalletsSchema>;

interface SetupWalletsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  chainId: string;
  chainName: string;
  existingWalletStatus: ChainWalletStatus | null;
  onSuccess?: () => void;
}

export function SetupWalletsDialog({
  isOpen,
  onClose,
  chainId,
  chainName,
  existingWalletStatus,
  onSuccess,
}: SetupWalletsDialogProps) {
  const setupMutation = useSetupWallets();
  const verifyMutation = useVerifyWallets();

  const form = useForm<SetupWalletsFormData>({
    resolver: zodResolver(setupWalletsSchema),
    defaultValues: {
      burnWalletAddress: existingWalletStatus?.burnWallet?.address || "",
      privateKey: "",
    },
  });

  // Update form when existing wallet status changes
  useEffect(() => {
    if (existingWalletStatus) {
      form.reset({
        burnWalletAddress: existingWalletStatus.burnWallet?.address || "",
        privateKey: "",
      });
    }
  }, [existingWalletStatus, form]);

  const handleVerify = async () => {
    const values = form.getValues();
    verifyMutation.mutate({
      chainId,
      burnWalletAddress: values.burnWalletAddress,
    });
  };

  const onSubmit = async (data: SetupWalletsFormData) => {
    try {
      await setupMutation.mutateAsync({
        chainId,
        burnWalletAddress: data.burnWalletAddress,
        ...(data.privateKey && { privateKey: data.privateKey }),
      });
      onSuccess?.();
      onClose();
    } catch {
      // Error is handled by the mutation's onError
    }
  };

  const isLoading = setupMutation.isPending || verifyMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Setup Burn Wallet for {chainName}</DialogTitle>
          <DialogDescription>
            Configure the burn wallet for this blockchain network. The master minter
            account (configured in backend .env) will be used to configure the wallet
            on-chain, and it will be stored in the database for redemption processing.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Current Status */}
            {existingWalletStatus && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">Current Configuration:</p>
                    <div className="text-sm">
                      <p className="font-medium">Burn Wallet:</p>
                      <p className="text-muted-foreground">
                        {existingWalletStatus.burnWallet?.isMinter
                          ? "Configured as minter (on-chain)"
                          : "Not configured"}
                      </p>
                      {existingWalletStatus.burnWallet?.address && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Address: {existingWalletStatus.burnWallet.address}
                        </p>
                      )}
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Contract Address */}
            {existingWalletStatus?.contractAddress && (
              <div className="space-y-2">
                <Label>Contract Address</Label>
                <Input
                  value={existingWalletStatus.contractAddress}
                  disabled
                  className="font-mono text-xs"
                />
                <FormDescription>
                  The sGHS smart contract address on this chain
                </FormDescription>
              </div>
            )}


            {/* Burn Wallet */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-orange-500" />
                <h3 className="text-lg font-semibold">Burn Wallet</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                This wallet will be configured as a minter on-chain (with 0 allowance for burn-only)
                and stored in the database for processing redemptions. The private key must be set
                in the backend environment variable: <code className="text-xs bg-muted px-1 py-0.5 rounded">BURN_WALLET_PRIVATE_KEY_{chainId}</code>
              </p>

              <FormField
                control={form.control}
                name="burnWalletAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Burn Wallet Address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="0x..."
                        className="font-mono"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      The Ethereum address of the burn wallet
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="privateKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Private Key (Optional - for validation only)</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="0x... (optional)"
                        className="font-mono"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional: Provide private key for validation. The actual private key must be
                      set in the backend .env file as <code className="text-xs bg-muted px-1 py-0.5 rounded">BURN_WALLET_PRIVATE_KEY_{chainId}</code>
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Verification Result */}
            {verifyMutation.data && (
              <Alert
                variant={
                  verifyMutation.data.burnWallet.isMinter
                    ? "default"
                    : "destructive"
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">Verification Results:</p>
                    <div className="text-sm">
                      <p className="font-medium">Burn Wallet:</p>
                      <p>
                        {verifyMutation.data.burnWallet.isMinter
                          ? "Configured as minter"
                          : "Not configured"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Address: {verifyMutation.data.burnWallet.address}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Allowance:{" "}
                        {parseFloat(
                          verifyMutation.data.burnWallet.allowance
                        ).toLocaleString()}{" "}
                        sGHS (should be 0 for burn-only)
                      </p>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <DialogFooter className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={handleVerify}
                disabled={isLoading}
              >
                {verifyMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify Configuration"
                )}
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Configuring...
                    </>
                  ) : (
                    "Configure Burn Wallet"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}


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
  mintWalletAddress: z
    .string()
    .min(1, "Mint wallet address is required")
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"),
  burnWalletAddress: z
    .string()
    .min(1, "Burn wallet address is required")
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"),
  mintAllowance: z
    .string()
    .min(1, "Mint allowance is required")
    .regex(/^\d+$/, "Mint allowance must be a positive number")
    .refine(
      (val) => parseFloat(val) > 0,
      "Mint allowance must be greater than 0"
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
      mintWalletAddress: existingWalletStatus?.mintWallet?.address || "",
      burnWalletAddress: existingWalletStatus?.burnWallet?.address || "",
      mintAllowance: existingWalletStatus?.mintWallet?.allowance
        ? parseFloat(existingWalletStatus.mintWallet.allowance).toString()
        : "10000000", // Default 10M sGHS
    },
  });

  // Update form when existing wallet status changes
  useEffect(() => {
    if (existingWalletStatus) {
      form.reset({
        mintWalletAddress: existingWalletStatus.mintWallet?.address || "",
        burnWalletAddress: existingWalletStatus.burnWallet?.address || "",
        mintAllowance: existingWalletStatus.mintWallet?.allowance
          ? parseFloat(existingWalletStatus.mintWallet.allowance).toString()
          : "10000000",
      });
    }
  }, [existingWalletStatus, form]);

  const handleVerify = async () => {
    const values = form.getValues();
    verifyMutation.mutate({
      chainId,
      mintWalletAddress: values.mintWalletAddress,
      burnWalletAddress: values.burnWalletAddress,
    });
  };

  const onSubmit = async (data: SetupWalletsFormData) => {
    try {
      await setupMutation.mutateAsync({
        chainId,
        mintWalletAddress: data.mintWalletAddress,
        burnWalletAddress: data.burnWalletAddress,
        mintAllowance: data.mintAllowance,
      });
      onSuccess?.();
      onClose();
    } catch (error) {
      // Error is handled by the mutation's onError
    }
  };

  const isLoading = setupMutation.isPending || verifyMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Setup Wallets for {chainName}</DialogTitle>
          <DialogDescription>
            Configure mint and burn wallets for this blockchain network. The
            master minter account (configured in backend .env) will be used to
            configure these wallets on the smart contract.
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
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium">Mint Wallet:</p>
                        <p className="text-muted-foreground">
                          {existingWalletStatus.mintWallet?.isMinter
                            ? "✅ Configured"
                            : "❌ Not configured"}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium">Burn Wallet:</p>
                        <p className="text-muted-foreground">
                          {existingWalletStatus.burnWallet?.isMinter
                            ? "✅ Configured"
                            : "❌ Not configured"}
                        </p>
                      </div>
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

            <Separator />

            {/* Mint Wallet */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-blue-500" />
                <h3 className="text-lg font-semibold">Mint Wallet</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                This wallet can mint new sGHS tokens when users deposit fiat.
                It requires a mint allowance greater than 0.
              </p>

              <FormField
                control={form.control}
                name="mintWalletAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mint Wallet Address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="0x..."
                        className="font-mono"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      The Ethereum address of the mint wallet
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            {/* Burn Wallet */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-orange-500" />
                <h3 className="text-lg font-semibold">Burn Wallet</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                This wallet can only burn sGHS tokens during redemptions. It
                will be configured with mint allowance = 0 (burn-only).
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
            </div>

            <Separator />

            {/* Mint Allowance */}
            <FormField
              control={form.control}
              name="mintAllowance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mint Allowance (sGHS)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="10000000"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Maximum amount of sGHS the mint wallet can mint (in sGHS
                    with 2 decimals). Example: 10000000 = 10,000,000 sGHS
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Verification Result */}
            {verifyMutation.data && (
              <Alert
                variant={
                  verifyMutation.data.mintWallet.isMinter &&
                  verifyMutation.data.burnWallet.isMinter
                    ? "default"
                    : "destructive"
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">Verification Results:</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium">Mint Wallet:</p>
                        <p>
                          {verifyMutation.data.mintWallet.isMinter
                            ? "✅ Configured"
                            : "❌ Not configured"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Allowance:{" "}
                          {parseFloat(
                            verifyMutation.data.mintWallet.allowance
                          ).toLocaleString()}{" "}
                          sGHS
                        </p>
                      </div>
                      <div>
                        <p className="font-medium">Burn Wallet:</p>
                        <p>
                          {verifyMutation.data.burnWallet.isMinter
                            ? "✅ Configured"
                            : "❌ Not configured"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Allowance:{" "}
                          {parseFloat(
                            verifyMutation.data.burnWallet.allowance
                          ).toLocaleString()}{" "}
                          sGHS
                        </p>
                      </div>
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
                    "Configure Wallets"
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


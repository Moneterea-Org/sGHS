"use client";

import { ArrowLeft, Wallet, Copy, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import { walletService, type Chain } from "@/services/wallet.service";
import { z } from "zod";
import { useEffect, useState } from "react";

interface WalletAddressInputProps {
  preferredChainId: string;
  walletAddress: string;
  walletLabel?: string;
  onAddressChange: (address: string) => void;
  onLabelChange: (label: string) => void;
  onBack: () => void;
  onSubmit: (address: string, label: string) => void | Promise<void>;
  isLoading: boolean;
  amount: number;
}

// Wallet address validation - Ethereum format (0x followed by 40 hex characters)
const walletAddressSchema = z.object({
  walletAddress: z
    .string()
    .min(1, "Wallet address is required")
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid wallet address format (must be 0x followed by 40 hex characters)"),
  walletLabel: z
    .string()
    .min(1, "Wallet label is required")
    .max(50, "Label must be less than 50 characters"),
});

export function WalletAddressInput({
  preferredChainId,
  walletAddress,
  walletLabel = "",
  onAddressChange,
  onLabelChange,
  onBack,
  onSubmit,
  isLoading,
  amount,
}: WalletAddressInputProps) {
  const [copied, setCopied] = useState(false);
  const [chain, setChain] = useState<Chain | null>(null);

  useEffect(() => {
    const fetchChain = async () => {
      try {
        const response = await walletService.getActiveChains();
        const foundChain = response.chains.find((c) => c.chainId === preferredChainId);
        setChain(foundChain || null);
      } catch (error) {
        console.error("Failed to fetch chain info:", error);
      }
    };

    if (preferredChainId) {
      fetchChain();
    }
  }, [preferredChainId]);

  const form = useForm<{ walletAddress: string; walletLabel: string }>({
    resolver: zodResolver(walletAddressSchema),
    defaultValues: {
      walletAddress: walletAddress || "",
      walletLabel: walletLabel || "",
    },
  });

  const handleCopy = async () => {
    const address = form.getValues("walletAddress");
    if (address) {
      try {
        await navigator.clipboard.writeText(address);
        setCopied(true);
        toast.success("Address copied to clipboard");
        setTimeout(() => setCopied(false), 2000);
      } catch (error) {
        toast.error("Failed to copy address");
      }
    }
  };

  const watchedAddress = form.watch("walletAddress");

  const handleSubmit = async (data: { walletAddress: string; walletLabel: string }) => {
    onAddressChange(data.walletAddress);
    onLabelChange(data.walletLabel);
    await onSubmit(data.walletAddress, data.walletLabel);
  };

  return (
    <Card className="border-none shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <Wallet className="h-6 w-6 text-primary" />
              Enter Wallet Address
            </CardTitle>
            <CardDescription className="mt-1">
              Provide your {chain?.name || "blockchain"} wallet address to receive sGHS tokens
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary */}
        <div className="p-4 rounded-lg bg-muted/50 border border-border/50 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Minting Amount</span>
            <span className="font-semibold">
              {formatCurrency(amount, { currency: "sGHS" })}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Network</span>
            <span className="font-medium">{chain?.name || "Unknown"}</span>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="walletLabel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Label</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., My MetaMask Wallet"
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        onLabelChange(e.target.value);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Give this wallet a name to identify it easily
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="walletAddress"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Address</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        placeholder="0x..."
                        className="font-mono text-sm pr-10"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          onAddressChange(e.target.value);
                        }}
                      />
                      {watchedAddress && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                          onClick={handleCopy}
                        >
                          {copied ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Enter your {chain?.name || "blockchain"} wallet address (0x format)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Alert>
              <Wallet className="h-4 w-4" />
              <AlertDescription className="text-sm">
                <strong>Important:</strong> Ensure you enter the correct wallet address. 
                Transactions cannot be reversed. Double-check the address before confirming.
              </AlertDescription>
            </Alert>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="flex-1"
                disabled={isLoading}
              >
                Back
              </Button>
              <Button
                type="submit"
                className="flex-1"
                size="lg"
                disabled={isLoading || !form.formState.isValid}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Linking wallet...
                  </>
                ) : (
                  <>
                    Link Wallet & Continue
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}


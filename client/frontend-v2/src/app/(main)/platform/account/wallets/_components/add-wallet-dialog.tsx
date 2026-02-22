"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLinkWallet } from "@/hooks/use-link-wallet";
import { useVerifyWallet } from "@/hooks/use-verify-wallet";
import { useActiveChains } from "@/hooks/use-active-chains";
import { useResendWalletVerification } from "@/hooks/use-resend-wallet-verification";
import { useState, useEffect } from "react";

const linkWalletSchema = z.object({
  address: z.string()
    .min(1, "Wallet address is required.")
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format."),
  preferredChainId: z.string().min(1, "Please select a chain."),
  label: z.string().min(1, "Label is required."),
});

const verifySchema = z.object({
  verificationToken: z.string().min(1, "Verification token is required."),
});

type LinkWalletFormData = z.infer<typeof linkWalletSchema>;
type VerifyFormData = z.infer<typeof verifySchema>;

interface AddWalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

export function AddWalletDialog({ open, onOpenChange, onSuccess }: AddWalletDialogProps) {
  const { data: chains, isLoading: chainsLoading } = useActiveChains();
  const linkMutation = useLinkWallet();
  const verifyMutation = useVerifyWallet();
  const resendMutation = useResendWalletVerification();

  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const linkForm = useForm<LinkWalletFormData>({
    resolver: zodResolver(linkWalletSchema),
    defaultValues: {
      address: "",
      preferredChainId: "",
      label: "",
    },
  });

  const verifyForm = useForm<VerifyFormData>({
    resolver: zodResolver(verifySchema),
    defaultValues: { verificationToken: "" },
  });

  const showVerification = linkMutation.isSuccess;
  // Backend returns { message, wallet: { id, ... }, verificationLink? (dev only) }
  const responseData = linkMutation.data as { message?: string; wallet?: { id: string }; verificationLink?: string };
  const walletId = responseData?.wallet?.id;
  const verificationLink = responseData?.verificationLink;

  const handleClose = () => {
    linkForm.reset();
    verifyForm.reset();
    linkMutation.reset();
    verifyMutation.reset();
    resendMutation.reset();
    setResendCooldown(0);
    onOpenChange(false);
  };

  const handleResendCode = async () => {
    if (!walletId || resendCooldown > 0) return;
    try {
      await resendMutation.mutateAsync(walletId);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      // Error handled by mutation
    }
  };

  const onLinkSubmit = async (data: LinkWalletFormData) => {
    await linkMutation.mutateAsync({
      address: data.address.trim(),
      preferredChainId: data.preferredChainId,
      label: data.label.trim(),
    });
  };

  const onVerifySubmit = async (data: VerifyFormData) => {
    if (!walletId) {
      console.error("No wallet ID available for verification", {
        linkMutationData: linkMutation.data,
        walletId,
      });
      return;
    }
    try {
      console.log("Verifying wallet:", { walletId, token: data.verificationToken });
      await verifyMutation.mutateAsync({
        id: walletId,
        verificationToken: data.verificationToken.trim(),
      });
      handleClose();
      onSuccess?.();
    } catch (error) {
      // Error handled by mutation
      console.error("Verification error:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {showVerification ? "Verify Wallet" : "Link Wallet"}
          </DialogTitle>
          <DialogDescription>
            {showVerification 
              ? "Enter the verification token sent to your email to verify wallet ownership."
              : "Link a new blockchain wallet to your account."
            }
          </DialogDescription>
        </DialogHeader>

        {showVerification ? (
          <Form {...verifyForm} key="verify-form">
            <form onSubmit={verifyForm.handleSubmit(onVerifySubmit)} className="space-y-4">
              <FormField
                control={verifyForm.control}
                name="verificationToken"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Verification Token</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter verification token"
                        className="font-mono text-center tracking-wider"
                        autoFocus
                        value={field.value}
                        onChange={(e) => {
                          const value = e.target.value.trim();
                          field.onChange(value);
                        }}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Verify link (when email is not received - dev or fallback) */}
              {verificationLink && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/40">
                  <p className="mb-2 text-amber-800 text-sm dark:text-amber-200">
                    Email not arriving? Click below to verify now:
                  </p>
                  <a
                    href={verificationLink}
                    target="_self"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline break-all text-sm font-medium"
                  >
                    Verify wallet (one-click link)
                  </a>
                </div>
              )}

              {/* Resend Code Section */}
              <div className="flex items-center justify-center">
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || resendMutation.isPending}
                  className="text-muted-foreground"
                >
                  {resendMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 size-3 animate-spin" />
                      Sending...
                    </>
                  ) : resendCooldown > 0 ? (
                    `Resend code in ${resendCooldown}s`
                  ) : (
                    "Didn't receive the code? Resend"
                  )}
                </Button>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={verifyMutation.isPending}
                >
                  Verify Later
                </Button>
                <Button type="submit" disabled={verifyMutation.isPending}>
                  {verifyMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Verify Wallet
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <Form {...linkForm}>
            <form onSubmit={linkForm.handleSubmit(onLinkSubmit)} className="space-y-4">
              <FormField
                control={linkForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wallet Address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="0x..."
                        className="font-mono"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={linkForm.control}
                name="preferredChainId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred Chain</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={chainsLoading}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={chainsLoading ? "Loading chains..." : "Select a chain"}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {chains?.map((chain) => (
                          <SelectItem key={chain.chainId} value={chain.chainId}>
                            {chain.name} ({chain.chainId})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={linkForm.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., My MetaMask Wallet" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={linkMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={linkMutation.isPending}>
                  {linkMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Link Wallet
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
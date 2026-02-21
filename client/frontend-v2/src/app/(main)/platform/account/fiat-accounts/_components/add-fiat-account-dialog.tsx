"use client";

import { useState, useEffect } from "react";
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
import { useCreateFiatAccount } from "@/hooks/use-create-fiat-account";
import { useVerifyFiatAccount } from "@/hooks/use-verify-fiat-account";
import { useSupportedBanks, useSupportedMoMoProviders } from "@/hooks/use-fiat-account-providers";
import { useResendFiatAccountVerification } from "@/hooks/use-resend-fiat-account-verification";

const createFiatAccountSchema = z.object({
  type: z.enum(["BANK", "MOMO"], {
    required_error: "Please select an account type.",
  }),
  accountName: z.string().min(2, "Account name must be at least 2 characters."),
  accountNumber: z.string().min(1, "Account number is required."),
  provider: z.string().min(1, "Please select a provider."),
  currency: z.string().optional(),
  label: z.string().optional(),
  description: z.string().optional(),
});

const verifySchema = z.object({
  verificationCode: z.string().min(8).max(8).regex(/^[0-9a-f]{8}$/i),
});

type CreateFiatAccountFormData = z.infer<typeof createFiatAccountSchema>;
type VerifyFormData = z.infer<typeof verifySchema>;

interface AddFiatAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

export function AddFiatAccountDialog({ open, onOpenChange }: AddFiatAccountDialogProps) {
  const [accountId, setAccountId] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const { data: banks, isLoading: banksLoading } = useSupportedBanks();
  const { data: momoProviders, isLoading: momoLoading } = useSupportedMoMoProviders();
  const createMutation = useCreateFiatAccount();
  const verifyMutation = useVerifyFiatAccount();
  const resendMutation = useResendFiatAccountVerification();

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const form = useForm<CreateFiatAccountFormData>({
    resolver: zodResolver(createFiatAccountSchema),
    defaultValues: {
      type: undefined,
      accountName: "",
      accountNumber: "",
      provider: "",
      currency: "GHS",
      label: "",
      description: "",
    },
  });

  const verifyForm = useForm<VerifyFormData>({
    resolver: zodResolver(verifySchema),
    defaultValues: { verificationCode: "" },
  });

  const selectedType = form.watch("type");
  const showVerification = accountId !== null;

  const normalizePhoneNumber = (number: string) => {
    const cleaned = number.replace(/\s|-/g, "");
    if (cleaned.startsWith("+233")) return `0${cleaned.slice(4)}`;
    return cleaned.startsWith("0") ? cleaned : `0${cleaned}`;
  };

  const handleClose = () => {
    form.reset();
    verifyForm.reset();
    createMutation.reset();
    verifyMutation.reset();
    resendMutation.reset();
    setAccountId(null);
    setResendCooldown(0);
    onOpenChange(false);
  };

  const handleResendCode = async () => {
    if (!accountId || resendCooldown > 0) return;
    try {
      await resendMutation.mutateAsync(accountId);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch {
      // Error handled by mutation
    }
  };

  const handleVerify = async (data: VerifyFormData) => {
    if (!accountId) return;
    try {
      await verifyMutation.mutateAsync({
        id: accountId,
        verificationCode: data.verificationCode.toLowerCase(),
      });
      handleClose();
    } catch {
      // Error handled by mutation
    }
  };

  const handleVerifyLater = () => {
    handleClose();
  };

  const onSubmit = async (data: CreateFiatAccountFormData) => {
    const submitData = {
      type: data.type,
      accountName: data.accountName.trim(),
      accountNumber: data.type === "MOMO" 
        ? normalizePhoneNumber(data.accountNumber) 
        : data.accountNumber.trim(),
      provider: data.provider.trim(),
      ...(data.currency?.trim() && { currency: data.currency }),
      ...(data.label?.trim() && { label: data.label }),
      ...(data.description?.trim() && { description: data.description }),
    };
  
    const response = await createMutation.mutateAsync(submitData);
    if (response?.account?.id) {
      setAccountId(response.account.id);
    }
  };

  const providers: Array<{ name: string; value?: string; code?: string }> = 
    selectedType === "BANK" 
      ? (banks ?? []).map(bank => ({ name: bank.name, value: bank.value }))
      : (momoProviders ?? []).map(momo => ({ name: momo.name, code: momo.code }));
  const providersLoading = selectedType === "BANK" ? banksLoading : momoLoading;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {showVerification ? "Verify Account" : "Add Fiat Account"}
          </DialogTitle>
          <DialogDescription>
            {showVerification 
              ? "Enter the verification code sent to your account to verify ownership."
              : "Add a new bank account or mobile money account to your profile."
            }
          </DialogDescription>
        </DialogHeader>

        {showVerification ? (
          <Form {...verifyForm}>
            <form onSubmit={verifyForm.handleSubmit(handleVerify)} className="space-y-4">
              <FormField
                control={verifyForm.control}
                name="verificationCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Verification Code</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter 8-character code"
                        maxLength={8}
                        className="font-mono text-center tracking-wider lowercase"
                        {...field}
                        onChange={(e) => {
                          const value = e.target.value.toLowerCase().replace(/[^0-9a-f]/g, "");
                          field.onChange(value);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                  onClick={handleVerifyLater}
                  disabled={verifyMutation.isPending}
                >
                  Verify Later
                </Button>
                <Button type="submit" disabled={verifyMutation.isPending}>
                  {verifyMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Verify Account
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div
                className={`grid gap-4 transition-all duration-300 ease-in-out ${
                  selectedType ? "grid-cols-3" : "grid-cols-2"
                }`}
              >
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem className="min-w-0 w-full">
                      <FormLabel>Type</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          form.setValue("provider", "");
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="min-w-0 w-full">
                            <SelectValue placeholder="Select account type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="BANK">Bank Account</SelectItem>
                          <SelectItem value="MOMO">Mobile Money</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="provider"
                  render={({ field }) => (
                    <FormItem
                      className={`min-w-0 w-full transition-all duration-500 ease-out ${
                        selectedType
                          ? "opacity-100 translate-y-0 pointer-events-auto"
                          : "opacity-0 translate-y-4 pointer-events-none hidden"
                      }`}
                    >
                      <FormLabel>
                        {selectedType === "BANK" ? "Bank" : "Provider"}
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={providersLoading || !selectedType}
                      >
                        <FormControl>
                          <SelectTrigger className="min-w-0 w-full">
                            <SelectValue
                              className="truncate"
                              placeholder={
                                !selectedType
                                  ? "Select type first"
                                  : providersLoading
                                    ? "Loading..."
                                    : `Select ${selectedType === "BANK" ? "bank" : "provider"}`
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(providers ?? []).map((provider, index) => {
                            const providerValue = selectedType === "BANK" 
                              ? (provider as { name: string; value: string }).value
                              : (provider as { name: string; code: string }).code;
                            
                            if (!providerValue) return null;
                            
                            return (
                              <SelectItem 
                                key={`provider-${selectedType}-${providerValue}-${index}`} 
                                value={providerValue}
                              >
                                {provider.name}
                              </SelectItem>
                            );
                          }).filter(Boolean)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem className="min-w-0 w-full">
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || "GHS"}>
                        <FormControl>
                          <SelectTrigger className="min-w-0 w-full">
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="GHS">GHS</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="accountName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter account name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="accountNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter account number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Primary Account" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Add a description" {...field} />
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
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Add Account
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
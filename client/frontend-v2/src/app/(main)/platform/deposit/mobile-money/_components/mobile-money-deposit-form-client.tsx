"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Smartphone, Copy, Loader2, Plus } from "lucide-react";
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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { usePaymentAccounts } from "@/hooks/use-payment-accounts";
import { useDefaultFiatAccount } from "@/hooks/use-fiat-accounts";
import { useInitiateDeposit } from "@/hooks/use-initiate-deposit";
import { mobileMoneyDepositSchema, type MobileMoneyDepositFormData } from "./schema";
import type { PaymentAccount } from "@/lib/api/payment-accounts";
import type { FiatAccount } from "@/lib/api/fiat-accounts";
import { toast } from "sonner";
import { AddMobileMoneyAccountDialog } from "./add-mobile-money-account-dialog";

interface MobileMoneyDepositFormClientProps {
  platformAccount?: PaymentAccount | null;
  defaultFiatAccount?: FiatAccount | null;
  initialPaymentAccounts?: PaymentAccount[];
  initialDataUpdatedAt?: number;
}

export function MobileMoneyDepositFormClient({
  platformAccount: initialPlatformAccount,
  defaultFiatAccount,
  initialPaymentAccounts,
  initialDataUpdatedAt,
}: MobileMoneyDepositFormClientProps) {
  const { data: paymentAccounts, isLoading: paymentAccountsLoading } = usePaymentAccounts(
    "MOBILE_MONEY",
    initialPaymentAccounts,
    initialDataUpdatedAt
  );
  const {
    data: defaultFiatAccountData,
    isLoading: defaultFiatAccountLoading,
  } = useDefaultFiatAccount("MOMO", defaultFiatAccount, initialDataUpdatedAt);

  const platformAccount = useMemo(() => {
    return paymentAccounts?.[0] || initialPlatformAccount || null;
  }, [paymentAccounts, initialPlatformAccount]);

  const resolvedDefaultFiatAccount = defaultFiatAccountData ?? defaultFiatAccount ?? null;
  
  // Check if we have a verified default fiat account
  const hasVerifiedDefaultFiatAccount = resolvedDefaultFiatAccount?.isVerified === true;

  // Only show loading if we don't have initial data AND we're still loading
  // If defaultFiatAccount is explicitly null (not undefined), we already know there's no account
  const hasInitialFiatAccountData = defaultFiatAccount !== undefined || initialDataUpdatedAt !== undefined;
  const isBootstrapping =
    (paymentAccountsLoading && !paymentAccounts && initialPaymentAccounts === undefined) ||
    (defaultFiatAccountLoading && !hasInitialFiatAccountData);

  const depositMutation = useInitiateDeposit();
  const [addMobileMoneyAccountDialogOpen, setAddMobileMoneyAccountDialogOpen] = useState(false);
  
  const {
    refetch: refetchDefaultFiatAccount,
  } = useDefaultFiatAccount("MOMO", defaultFiatAccount, initialDataUpdatedAt);

  const handleMobileMoneyAccountAdded = () => {
    // Refetch default fiat account when a mobile money account is added/verified
    refetchDefaultFiatAccount();
  };

  const form = useForm<MobileMoneyDepositFormData>({
    resolver: zodResolver(mobileMoneyDepositSchema),
    defaultValues: {
      amount: "",
      referenceNumber: "",
    },
  });

  const watchedAmount = form.watch("amount");
  const amount = useMemo(() => {
    const num = parseFloat(watchedAmount || "0");
    return isNaN(num) ? 0 : num;
  }, [watchedAmount]);

  const processingFee = 0; // Free
  const subtotal = amount;
  const total = subtotal + processingFee;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const onSubmit = async (data: MobileMoneyDepositFormData) => {
    if (!platformAccount) {
      toast.error("Platform mobile money account not available");
      return;
    }

    if (!hasVerifiedDefaultFiatAccount || !resolvedDefaultFiatAccount) {
      toast.error("Please add and verify a mobile money account in your fiat accounts");
      return;
    }

    depositMutation.mutate({
      fiatAmount: parseFloat(data.amount),
      fiatAccountId: resolvedDefaultFiatAccount.id,
      paymentMethod: "MOBILE_MONEY",
      paymentAccountId: platformAccount.id,
      referenceNumber: data.referenceNumber.trim() || undefined,
    });
  };

  if (isBootstrapping) {
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="w-full max-w-5xl space-y-2 text-center">
          <h1 className="text-2xl font-bold">Add Funds via Mobile Money</h1>
          <p className="text-muted-foreground">
            Transfer Ghana Cedis to your sGHS wallet through our secure mobile money account
          </p>
        </div>
        <Card className="w-full max-w-5xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
              Loading mobile money details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-10 rounded-md bg-muted/40" />
            <div className="h-10 rounded-md bg-muted/40" />
            <div className="h-10 rounded-md bg-muted/40" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!platformAccount) {
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="w-full max-w-5xl space-y-2 text-center">
          <h1 className="text-2xl font-bold">Add Funds via Mobile Money</h1>
          <p className="text-muted-foreground">
            Transfer Ghana Cedis to your sGHS wallet through our secure mobile money account
          </p>
        </div>
        <Card className="w-full max-w-5xl">
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Platform mobile money account is not available. Please try again later.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Header Section */}
      <div className="w-full max-w-5xl space-y-2 text-center">
        <h1 className="text-2xl font-bold">Add Funds via Mobile Money</h1>
        <p className="text-muted-foreground">
          Transfer Ghana Cedis to your sGHS wallet through our secure mobile money account
        </p>
      </div>

      {/* Main Card */}
      <Card className="w-full max-w-5xl">
        <CardHeader>
          <CardTitle>Mobile Money Deposit</CardTitle>
          <CardDescription>
            Transfer funds to our mobile money account to deposit GHS
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left Side - Platform Mobile Money Account */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium">Platform Mobile Money Account</Label>
                  <div className="rounded-lg border bg-muted/50 p-4">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Smartphone className="size-5 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{platformAccount.provider}</p>
                          <p className="text-xs text-muted-foreground">
                            {platformAccount.accountName}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => handleCopy(platformAccount.accountNumber)}
                        >
                          <Copy className="size-4" />
                        </Button>
                      </div>
                      <Separator />
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Phone Number</span>
                          <span className="font-mono font-medium">
                            {platformAccount.accountNumber}
                          </span>
                        </div>
                        {platformAccount.instructions && (
                          <div className="text-xs text-muted-foreground">
                            {platformAccount.instructions}
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Currency</span>
                          <span className="font-medium">{platformAccount.currency}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Deposit Info Card */}
                  <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4">
                    <div className="space-y-3">
                      <p className="text-sm text-foreground">
                        Mobile money deposits. You can deposit any amount starting from GHS 100000.00 per transaction.
                      </p>
                      <Separator />
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Processing time:</span>
                          <span className="font-medium text-foreground">Instant</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Fee:</span>
                          <span className="font-medium text-foreground">Free</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side - Form Fields and Summary or No Account Card */}
                {!hasVerifiedDefaultFiatAccount ? (
                  <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                      <Smartphone className="mb-4 size-12 text-muted-foreground" />
                      <h3 className="mb-2 text-lg font-semibold">No Mobile Money Account Added Yet</h3>
                      <p className="mb-6 max-w-sm text-sm text-muted-foreground">
                        You need to add and verify a mobile money account before you can make deposits.
                      </p>
                      <Button
                        type="button"
                        onClick={() => setAddMobileMoneyAccountDialogOpen(true)}
                        className="gap-2"
                      >
                        <Plus className="size-4" />
                        Add Mobile Money Account
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {/* Amount to Deposit */}
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">
                            Amount to Deposit
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                GHS
                              </span>
                              <Input
                                {...field}
                                type="number"
                                placeholder="0.00"
                                className="pl-16"
                                min="10.00"
                                step="0.01"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Reference Number */}
                    <FormField
                      control={form.control}
                      name="referenceNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">
                            Reference Number
                          </FormLabel>
                          <FormControl>
                            <div className="flex gap-2">
                              <Input
                                {...field}
                                type="text"
                                placeholder="Enter reference number"
                                className="font-mono"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => handleCopy(field.value)}
                              >
                                <Copy className="size-4" />
                              </Button>
                            </div>
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Enter the reference number from your mobile money transfer
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Separator />

                    {/* Transaction Summary */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium">Transaction Summary</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Subtotal (GHS)</span>
                          <span className="font-medium">
                            GHS {subtotal.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Processing Fee</span>
                          <span className="font-medium">
                            GHS {processingFee.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <Separator />
                        <div className="flex justify-between text-base font-semibold">
                          <span>Total (GHS)</span>
                          <span>
                            GHS {total.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Initiate Deposit Button */}
                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={depositMutation.isPending || depositMutation.isSuccess}
                    >
                      {depositMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Initiating...
                        </>
                      ) : depositMutation.isSuccess ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Redirecting...
                        </>
                      ) : (
                        "Initiate Deposit"
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Add Mobile Money Account Dialog */}
      <AddMobileMoneyAccountDialog
        open={addMobileMoneyAccountDialogOpen}
        onOpenChange={setAddMobileMoneyAccountDialogOpen}
        onSuccess={handleMobileMoneyAccountAdded}
      />
    </div>
  );
}

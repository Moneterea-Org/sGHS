"use client";

import { useEffect, useState } from "react";
import { Building2, Smartphone } from "lucide-react";
import { useSupportedBanks } from "@/hooks/use-supported-banks";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreatePaymentAccount } from "@/hooks/use-payment-account-actions";
import type { PaymentMethod } from "@/lib/api/payment-accounts";

const paymentMethods: PaymentMethod[] = ["BANK_TRANSFER", "MOBILE_MONEY", "CARD"];

// Small helper component: Bank dropdown wired to supported banks
function BankSelect({ provider, setProvider, loading }: { provider: string; setProvider: (v: string) => void; loading: boolean }) {
  // Only fetch banks when this component is actually rendered (i.e., when type is BANK_TRANSFER)
  const { data: banks, isLoading: banksLoading, error: banksError } = useSupportedBanks(true);
  const normalizedBanks = (banks ?? [])
    .map((b) => ({
      label: (b.name || b.value || "").trim(),
      value: (b.value || b.name || "").trim(),
    }))
    .filter((b) => b.value.length > 0);

  return (
    <Select value={provider} onValueChange={(v) => setProvider(v)} disabled={loading || banksLoading}>
      <SelectTrigger className="w-full" id="provider-bank">
        <SelectValue placeholder="Select a bank" />
      </SelectTrigger>
      <SelectContent>
        {banksLoading ? (
          <SelectItem value="__loading__" disabled>Loading banks...</SelectItem>
        ) : banksError ? (
          <SelectItem value="__error__" disabled>Unable to load banks - enter manually</SelectItem>
        ) : normalizedBanks.length > 0 ? (
          normalizedBanks.map((b) => (
            <SelectItem key={b.value} value={b.value}>
              {b.label}
            </SelectItem>
          ))
        ) : (
          <SelectItem value="__empty__" disabled>No banks available</SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}

interface AddPaymentAccountDialogProps {
  trigger: React.ReactNode;
}

export function AddPaymentAccountDialog({ trigger }: AddPaymentAccountDialogProps) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<PaymentMethod>("BANK_TRANSFER");
  const [provider, setProvider] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [currency, setCurrency] = useState("GHS");
  const [instructions, setInstructions] = useState("");

  const createAccount = useCreatePaymentAccount();

  useEffect(() => {
    if (!open) {
      // Reset form when dialog closes
      setType("BANK_TRANSFER");
      setProvider("");
      setAccountName("");
      setAccountNumber("");
      setCurrency("GHS");
      setInstructions("");
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!provider.trim() || !accountName.trim() || !accountNumber.trim()) return;

    createAccount.mutate(
      {
        type,
        provider: provider.trim(),
        accountName: accountName.trim(),
        accountNumber: accountNumber.trim(),
        currency: currency.trim() || "GHS",
        instructions: instructions.trim() || undefined,
      },
      {
        onSuccess: () => {
          setOpen(false);
        },
      },
    );
  };

  const isSubmitting = createAccount.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Payment Account</DialogTitle>
          <DialogDescription>Create a new bank or mobile money account for accepting deposits.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="space-y-2 sm:flex-1 sm:min-w-0">
              <Label htmlFor="account-type">Account Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as PaymentMethod)} disabled={isSubmitting}>
                <SelectTrigger id="account-type" className="w-full">
                  <SelectValue placeholder="Select account type" />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods
                    .filter((method) => method === "BANK_TRANSFER" || method === "MOBILE_MONEY")
                    .map((method) => (
                      <SelectItem key={method} value={method}>
                        <div className="flex items-center gap-2">
                          {method === "BANK_TRANSFER" ? (
                            <>
                              <Building2 className="size-4" />
                              Bank Account
                            </>
                          ) : (
                            <>
                              <Smartphone className="size-4" />
                              Mobile Money
                            </>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:flex-1 sm:min-w-0">
              <Label htmlFor="currency">Currency</Label>
              <Select value={currency} onValueChange={setCurrency} disabled={isSubmitting}>
                <SelectTrigger id="currency" className="w-full">
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GHS">GHS - Ghana Cedis</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="provider">
              {type === "BANK_TRANSFER" ? "Bank Name" : type === "MOBILE_MONEY" ? "Mobile Money Provider" : "Provider"}
            </Label>
            {type === "BANK_TRANSFER" ? (
              <BankSelect provider={provider} setProvider={setProvider} loading={isSubmitting} />
            ) : (
              <Input
                id="provider"
                value={provider}
                onChange={(event) => setProvider(event.target.value)}
                placeholder={type === "MOBILE_MONEY" ? "e.g., MTN, Vodafone" : "e.g., Visa, Mastercard"}
                required
                disabled={isSubmitting}
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="account-name">Account Name</Label>
            <Input
              id="account-name"
              value={accountName}
              onChange={(event) => setAccountName(event.target.value)}
              placeholder="e.g., Moneterea Ghana Limited"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="account-number">
              {type === "BANK_TRANSFER" ? "Account Number" : type === "MOBILE_MONEY" ? "Phone Number" : "Card Number"}
            </Label>
            <Input
              id="account-number"
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value)}
              placeholder={type === "BANK_TRANSFER" ? "e.g., 10203034100042042" : type === "MOBILE_MONEY" ? "e.g., 0241234567" : "e.g., 4111 1111 1111 1111"}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Instructions (Optional)</Label>
            <Textarea
              id="instructions"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              placeholder="Additional instructions for users making deposits..."
              rows={3}
              disabled={isSubmitting}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

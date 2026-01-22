"use client";

import { useEffect, useState } from "react";
import { Building2, Smartphone } from "lucide-react";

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

const paymentMethods: PaymentMethod[] = ["BANK", "MOBILE_MONEY"];

interface AddPaymentAccountDialogProps {
  trigger: React.ReactNode;
}

export function AddPaymentAccountDialog({ trigger }: AddPaymentAccountDialogProps) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<PaymentMethod>("BANK");
  const [provider, setProvider] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [currency, setCurrency] = useState("GHS");
  const [instructions, setInstructions] = useState("");

  const createAccount = useCreatePaymentAccount();

  useEffect(() => {
    if (!open) {
      // Reset form when dialog closes
      setType("BANK");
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
                  {paymentMethods.map((method) => (
                    <SelectItem key={method} value={method}>
                      <div className="flex items-center gap-2">
                        {method === "BANK" ? (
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
              {type === "BANK" ? "Bank Name" : "Mobile Money Provider"}
            </Label>
            <Input
              id="provider"
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
              placeholder={type === "BANK" ? "e.g., Access Bank, GCB Bank" : "e.g., MTN, Vodafone, AirtelTigo"}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="account-name">Account Name</Label>
            <Input
              id="account-name"
              value={accountName}
              onChange={(event) => setAccountName(event.target.value)}
              placeholder="e.g., HackerBoost Collections"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="account-number">
              {type === "BANK" ? "Account Number" : "Phone Number"}
            </Label>
            <Input
              id="account-number"
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value)}
              placeholder={type === "BANK" ? "e.g., 10203034100042042" : "e.g., 0241234567"}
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


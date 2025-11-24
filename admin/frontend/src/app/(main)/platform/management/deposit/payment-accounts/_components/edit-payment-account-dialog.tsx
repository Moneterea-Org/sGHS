"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Loader2, Pencil, AlertTriangle } from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useUpdatePaymentAccount } from "@/hooks/use-payment-accounts";
import { PaymentAccount } from "@/types/payment-accounts";

type UpdateFormData = {
  provider?: string;
  accountName?: string;
  accountNumber?: string;
  isActive?: boolean;
  instructions?: string;
};

type EditPaymentAccountDialogProps = {
  account: PaymentAccount;
  children?: React.ReactNode;
};

// Mobile Money providers in Ghana
const MOBILE_MONEY_PROVIDERS = [
  "MTN Mobile Money",
  "Vodafone Cash",
  "Telecel Cash",
  "AirtelTigo Money",
];

// Bank providers in Ghana
const BANK_PROVIDERS = [
  "Access Bank",
  "Agricultural Development Bank (ADB)",
  "Bank of Africa",
  "Bank of Ghana",
  "CalBank",
  "Consolidated Bank Ghana",
  "Ecobank Ghana",
  "Fidelity Bank",
  "First National Bank",
  "GCB Bank",
  "Guaranty Trust Bank (GTB)",
  "National Investment Bank (NIB)",
  "Republic Bank",
  "Société Générale",
  "Standard Chartered Bank",
  "Stanbic Bank",
  "United Bank for Africa (UBA)",
  "Universal Merchant Bank (UMB)",
  "Zenith Bank",
];

export function EditPaymentAccountDialog({
  account,
  children,
}: EditPaymentAccountDialogProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState<UpdateFormData>({
    provider: account.provider,
    accountName: account.accountName,
    accountNumber: account.accountNumber,
    isActive: account.isActive,
    instructions: account.instructions || "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof UpdateFormData, string>>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  const updatePaymentAccountMutation = useUpdatePaymentAccount(account.id);

  // Reset form when dialog opens with account data
  useEffect(() => {
    if (isDialogOpen) {
      setFormData({
        provider: account.provider,
        accountName: account.accountName,
        accountNumber: account.accountNumber,
        isActive: account.isActive,
        instructions: account.instructions || "",
      });
      setErrors({});
      setApiError(null);
    }
  }, [isDialogOpen, account]);

  const resetState = useCallback(() => {
    setFormData({
      provider: account.provider,
      accountName: account.accountName,
      accountNumber: account.accountNumber,
      isActive: account.isActive,
      instructions: account.instructions || "",
    });
    setErrors({});
    setApiError(null);
  }, [account]);

  const handleUpdatePaymentAccount = async () => {
    if (updatePaymentAccountMutation.isPending) return;

    // Basic validation
    if (!formData.provider || formData.provider.trim() === "") {
      setErrors({ provider: "Provider is required" });
      return;
    }
    if (!formData.accountName || formData.accountName.trim() === "") {
      setErrors({ accountName: "Account name is required" });
      return;
    }
    if (!formData.accountNumber || formData.accountNumber.trim() === "") {
      setErrors({ accountNumber: "Account number is required" });
      return;
    }

    setErrors({});
    setApiError(null);

    try {
      await updatePaymentAccountMutation.mutateAsync(formData);
      // Only close on success
      toast.success("Payment account updated successfully");
      setIsDialogOpen(false);
      resetState();
    } catch (err: any) {
      // Show error in dialog
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update payment account. Please try again.";

      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleOpenChange = (open: boolean) => {
    // Prevent closing while operation is in progress
    if (updatePaymentAccountMutation.isPending) return;
    
    if (!open) {
      resetState();
    }
    setIsDialogOpen(open);
  };

  const isBankTransfer = account.type === "BANK_TRANSFER";
  const providers = isBankTransfer ? BANK_PROVIDERS : MOBILE_MONEY_PROVIDERS;

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Payment Account</DialogTitle>
          <DialogDescription>
            Update the fiat account details. Changes will be saved immediately.
          </DialogDescription>
        </DialogHeader>
        <div className="w-full space-y-5 py-2">
          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="edit-provider">
              {isBankTransfer ? "Bank Name" : "Mobile Money Provider"}
            </Label>
            <Select
              value={formData.provider}
              onValueChange={(value) => {
                setFormData((prev) => ({ ...prev, provider: value }));
                if (errors.provider)
                  setErrors((prev) => ({ ...prev, provider: undefined }));
              }}
            >
              <SelectTrigger id="edit-provider" className="w-full">
                <SelectValue
                  placeholder={
                    isBankTransfer
                      ? "Select bank"
                      : "Select mobile money provider"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {providers.map((provider) => (
                  <SelectItem key={provider} value={provider}>
                    {provider}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.provider && (
              <p className="text-sm text-red-500 mt-1">{errors.provider}</p>
            )}
          </div>

          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="edit-accountName">Account Name</Label>
            <Input
              id="edit-accountName"
              type="text"
              placeholder="Enter account holder name"
              className="w-full"
              value={formData.accountName}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  accountName: e.target.value,
                }));
                if (errors.accountName)
                  setErrors((prev) => ({
                    ...prev,
                    accountName: undefined,
                  }));
              }}
            />
            {errors.accountName && (
              <p className="text-sm text-red-500 mt-1">
                {errors.accountName}
              </p>
            )}
          </div>

          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="edit-accountNumber">
              {isBankTransfer ? "Account Number" : "Phone Number"}
            </Label>
            <Input
              id="edit-accountNumber"
              type="text"
              placeholder={
                isBankTransfer
                  ? "Enter account number"
                  : "Enter phone number (e.g., 0241234567)"
              }
              className="w-full"
              value={formData.accountNumber}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  accountNumber: e.target.value,
                }));
                if (errors.accountNumber)
                  setErrors((prev) => ({
                    ...prev,
                    accountNumber: undefined,
                  }));
              }}
            />
            {errors.accountNumber && (
              <p className="text-sm text-red-500 mt-1">
                {errors.accountNumber}
              </p>
            )}
          </div>

          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="edit-status">Status</Label>
            <Select
              value={formData.isActive ? "active" : "inactive"}
              onValueChange={(value) => {
                setFormData((prev) => ({
                  ...prev,
                  isActive: value === "active",
                }));
              }}
            >
              <SelectTrigger id="edit-status" className="w-full">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="edit-instructions">Instructions (Optional)</Label>
            <Textarea
              id="edit-instructions"
              placeholder="Enter instructions for users (e.g., 'Send money using the number above')"
              className="w-full"
              rows={3}
              value={formData.instructions}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  instructions: e.target.value,
                }));
              }}
            />
          </div>

          {apiError && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{apiError}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="sm:justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleOpenChange.bind(null, false)}
            disabled={updatePaymentAccountMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleUpdatePaymentAccount}
            disabled={
              updatePaymentAccountMutation.isPending ||
              !formData.provider ||
              !formData.accountName ||
              !formData.accountNumber
            }
          >
            {updatePaymentAccountMutation.isPending ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : null}
            {updatePaymentAccountMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


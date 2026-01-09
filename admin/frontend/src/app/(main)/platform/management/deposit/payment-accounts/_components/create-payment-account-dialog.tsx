"use client";

import React, { useState, useCallback } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Textarea } from "@/components/ui/textarea";
import { useCreatePaymentAccount } from "@/hooks/use-payment-accounts";
import { paymentAccountsService } from "@/services/payment-accounts.service";
import { createPaymentAccountSchema } from "./schema";

type FormData = z.infer<typeof createPaymentAccountSchema>;

type CreatePaymentAccountDialogProps = {
  isDialogOpen: boolean;
  setIsDialogOpen: (open: boolean) => void;
};

// Mobile Money providers in Ghana
const MOBILE_MONEY_PROVIDERS = [
  "MTN Mobile Money",
  "Vodafone Cash",
  "Telecel Cash",
  "AirtelTigo Money",
];

function CreatePaymentAccountDialog({
  isDialogOpen,
  setIsDialogOpen,
}: CreatePaymentAccountDialogProps) {
  const [formData, setFormData] = useState<Partial<FormData>>({
    type: undefined,
    provider: "",
    accountName: "",
    accountNumber: "",
    currency: "GHS",
    instructions: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {}
  );

  const createPaymentAccountMutation = useCreatePaymentAccount();

  // Fetch supported banks from API
  const { data: supportedBanks, isLoading: isLoadingBanks } = useQuery({
    queryKey: ["supported-banks"],
    queryFn: () => paymentAccountsService.getSupportedBanks(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const resetState = useCallback(() => {
    setFormData({
      type: undefined,
      provider: "",
      accountName: "",
      accountNumber: "",
      currency: "GHS",
      instructions: "",
    });
    setErrors({});
  }, []);

  const handleCreatePaymentAccount = () => {
    // Ensure all required fields are present
    if (!formData.type) {
      setErrors({ type: "Fiat type is required" });
      return;
    }

    const validationResult = createPaymentAccountSchema.safeParse(formData);

    if (!validationResult.success) {
      const fieldErrors: Partial<Record<keyof FormData, string>> = {};

      validationResult.error.errors.forEach((err) => {
        if (err.path.length > 0) {
          fieldErrors[err.path[0] as keyof FormData] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});

    createPaymentAccountMutation.mutate(validationResult.data, {
      onSuccess: () => {
        toast.success("Fiat account created successfully");
        setIsDialogOpen(false);
        resetState();
      },
      onError: (err: any) => {
        const errorMessage =
          err?.response?.data?.message ||
          "Failed to create fiat account. Please try again.";

        toast.error(errorMessage);
        setErrors({ provider: errorMessage });
      },
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetState();
    }
    setIsDialogOpen(open);
  };

  const isBankTransfer = formData.type === "BANK_TRANSFER";
  const isMobileMoney = formData.type === "MOBILE_MONEY";
  
  // Use supported banks from API if available, otherwise show empty
  const bankProviders = supportedBanks?.map((bank) => bank.name) || [];
  const providers = isBankTransfer 
    ? bankProviders 
    : isMobileMoney 
      ? MOBILE_MONEY_PROVIDERS 
      : [];

  return (
    <>
      <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create a New Fiat Account</DialogTitle>
          <DialogDescription>
            Add a new fiat account for processing transactions. Select the
            fiat type and provide the required details.
          </DialogDescription>
        </DialogHeader>
        <div className="w-full space-y-5 py-2">
          <div className="w-full flex flex-col space-y-2">
            <Label htmlFor="type">Fiat Type</Label>
            <Select
              value={formData.type || ""}
              onValueChange={(value: "BANK_TRANSFER" | "MOBILE_MONEY") => {
                setFormData((prev) => ({
                  ...prev,
                  type: value,
                  provider: "", // Reset provider when type changes
                }));
                if (errors.type) setErrors((prev) => ({ ...prev, type: undefined }));
              }}
            >
              <SelectTrigger id="type" className="w-full">
                <SelectValue placeholder="Select fiat type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                <SelectItem value="MOBILE_MONEY">Mobile Money</SelectItem>
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-sm text-red-500 mt-1">{errors.type}</p>
            )}
          </div>

          {formData.type && (
            <>
              <div className="w-full flex flex-col space-y-2">
                <Label htmlFor="provider">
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
                  <SelectTrigger id="provider" className="w-full">
                    <SelectValue
                      placeholder={
                        isBankTransfer
                          ? "Select bank"
                          : "Select mobile money provider"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingBanks && isBankTransfer ? (
                      <div className="px-2 py-1.5 text-sm text-muted-foreground text-center">
                        Loading banks...
                      </div>
                    ) : providers.length > 0 ? (
                      providers.map((provider) => (
                        <SelectItem key={provider} value={provider}>
                          {provider}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-2 py-1.5 text-sm text-muted-foreground text-center">
                        {isBankTransfer 
                          ? "No supported banks available. Add banks first." 
                          : "No providers available"}
                      </div>
                    )}
                  </SelectContent>
                </Select>
                {errors.provider && (
                  <p className="text-sm text-red-500 mt-1">
                    {errors.provider}
                  </p>
                )}
              </div>

              <div className="w-full flex flex-col space-y-2">
                <Label htmlFor="accountName">Account Name</Label>
                <Input
                  id="accountName"
                  type="text"
                  placeholder="Enter account holder name"
                  autoFocus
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
                <Label htmlFor="accountNumber">
                  {isBankTransfer ? "Account Number" : "Phone Number"}
                </Label>
                <Input
                  id="accountNumber"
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

              <div className="w-full grid grid-cols-2 gap-4">
                <div className="flex flex-col space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => {
                      setFormData((prev) => ({ ...prev, currency: value }));
                    }}
                  >
                    <SelectTrigger id="currency" className="w-full">
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GHS">GHS (Ghana Cedis)</SelectItem>
                      <SelectItem value="USD">USD (US Dollars)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="w-full flex flex-col space-y-2">
                <Label htmlFor="instructions">Instructions (Optional)</Label>
                <Textarea
                  id="instructions"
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
            </>
          )}
        </div>

        <DialogFooter className="sm:justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleOpenChange.bind(null, false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleCreatePaymentAccount}
            disabled={
              createPaymentAccountMutation.isPending ||
              !formData.type ||
              !formData.provider ||
              !formData.accountName ||
              !formData.accountNumber
            }
          >
            {createPaymentAccountMutation.isPending && (
              <Loader2 className="mr-2 size-4 animate-spin" />
            )}
            Create Fiat Account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Button 
      variant="outline" 
      size="sm" 
      className="gap-1"
      onClick={() => setIsDialogOpen(true)}
    >
      <Plus className="size-4" />
      <span className="hidden lg:inline">Add Fiat Account</span>
    </Button>
    </>
  );
}

export default CreatePaymentAccountDialog;

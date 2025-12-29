"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Smartphone, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axios";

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
  FormDescription,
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
import { Textarea } from "@/components/ui/textarea";
import {
  CreateFiatAccountSchema,
  type CreateFiatAccountFormData,
  MOBILE_MONEY_PROVIDERS,
  MOBILE_MONEY_PROVIDER_MAP,
} from "./schema";

interface Bank {
  code?: string;
  name: string;
  value?: string; // API returns 'value' instead of 'code'
}

interface AddFiatAccountFormProps {
  onSubmit: (data: CreateFiatAccountFormData) => Promise<void>;
  isLoading?: boolean;
  onProviderChange?: (provider: string, type: string) => void;
  initialType?: "BANK" | "MOMO";
  lockType?: boolean;
}

export function AddFiatAccountForm({
  onSubmit,
  isLoading = false,
  onProviderChange,
  initialType = "BANK",
  lockType = false,
}: AddFiatAccountFormProps) {
  const form = useForm<CreateFiatAccountFormData>({
    resolver: zodResolver(CreateFiatAccountSchema),
    defaultValues: {
      type: initialType,
      provider: "",
      accountName: "",
      accountNumber: "",
      currency: "GHS",
      label: "Standard",
      description: "",
    },
  });

  // Update form when initialType changes
  useEffect(() => {
    if (initialType) {
      form.setValue("type", initialType);
      form.setValue("provider", "");
      form.setValue("accountNumber", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialType]);

  const selectedType = form.watch("type");
  const selectedProvider = form.watch("provider");

  // Fetch banks from API when type is BANK
  const { data: banksData, isLoading: isLoadingBanks } = useQuery<Bank[]>({
    queryKey: ["fiat-accounts", "banks"],
    queryFn: async () => {
      const response = await api.get("/fiat-accounts/banks");
      return response.data;
    },
    enabled: selectedType === "BANK",
  });

  // For banks, we need to map to codes; for MOMO, use the provider names directly
  // API returns {name, value}, so we map value to code for consistency
  const providers =
    selectedType === "BANK"
      ? (banksData || []).map((bank) => ({
          code: bank.value || bank.code || "",
          name: bank.name,
        }))
      : selectedType === "MOMO"
        ? MOBILE_MONEY_PROVIDERS.map((name) => ({ code: name, name }))
        : [];

  // Notify parent when provider changes
  useEffect(() => {
    if (selectedProvider && selectedType) {
      // For banks, look up the bank name from the code; for MOMO, use the provider as-is
      let providerName = selectedProvider;
      if (selectedType === "BANK" && providers.length > 0) {
        const bank = providers.find((p) => p.code === selectedProvider);
        if (bank) {
          providerName = bank.name;
        }
      }
      onProviderChange?.(providerName, selectedType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProvider, selectedType, providers]);

  const handleSubmit = async (data: CreateFiatAccountFormData) => {
    try {
      // Map mobile money provider display names to backend codes
      const submitData = { ...data };
      if (data.type === "MOMO" && MOBILE_MONEY_PROVIDER_MAP[data.provider]) {
        submitData.provider = MOBILE_MONEY_PROVIDER_MAP[data.provider];
      }
      
      // Clean phone number for mobile money (remove spaces/dashes, normalize format)
      if (data.type === "MOMO") {
        let cleanedNumber = data.accountNumber.replace(/\s|-/g, "");
        // Convert +233XXXXXXXXX to 0XXXXXXXXX format (backend accepts both, but 0 format is standard)
        if (cleanedNumber.startsWith("+233")) {
          cleanedNumber = `0${cleanedNumber.slice(4)}`; // Remove +233 and add 0
        } else if (!cleanedNumber.startsWith("0")) {
          // If it doesn't start with 0 or +233, add 0 prefix
          cleanedNumber = `0${cleanedNumber}`;
        }
        submitData.accountNumber = cleanedNumber;
      }
      
      await onSubmit(submitData);
      form.reset({
        type: initialType,
        provider: "",
        accountName: "",
        accountNumber: "",
        currency: "GHS",
        label: "Standard",
        description: "",
      });
    } catch (error) {
      // Error is already handled in the mutation's onError
      throw error;
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {selectedType === "BANK" ? (
            <Building2 className="size-5" />
          ) : selectedType === "MOMO" ? (
            <Smartphone className="size-5" />
          ) : null}
          Add Fiat Account
        </CardTitle>
        <CardDescription>
          Add a bank account or mobile money account to receive deposits
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Account Type, Provider, and Label in one row */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr] gap-4">
              {/* Account Type */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel>Account Type</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Reset provider when type changes
                        form.setValue("provider", "");
                      }}
                      value={field.value}
                      disabled={lockType}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full min-w-0">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem key="BANK" value="BANK">
                          <div className="flex items-center gap-2">
                            <Building2 className="size-4" />
                            Bank Account
                          </div>
                        </SelectItem>
                        <SelectItem key="MOMO" value="MOMO">
                          <div className="flex items-center gap-2">
                            <Smartphone className="size-4" />
                            Mobile Money
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Provider - Always visible to maintain grid layout */}
              <FormField
                control={form.control}
                name="provider"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel>
                      {selectedType === "BANK"
                        ? "Bank"
                        : selectedType === "MOMO"
                          ? "Provider"
                          : "Bank/Provider"}
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={!selectedType || (selectedType === "BANK" && isLoadingBanks)}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full min-w-0">
                          <SelectValue
                            placeholder={
                              selectedType === "BANK" && isLoadingBanks
                                ? "Loading banks..."
                                : selectedType
                                  ? `Select ${
                                      selectedType === "BANK" ? "bank" : "provider"
                                    }`
                                  : "Select type first"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {isLoadingBanks && selectedType === "BANK" ? (
                          <div className="px-2 py-1.5 text-sm text-muted-foreground text-center">
                            Loading banks...
                          </div>
                        ) : providers.length > 0 ? (
                          providers.map((provider, index) => {
                            // For banks, provider is { code, name }; for MOMO, it's { code, name } too
                            const value = (provider as Bank).code;
                            const label = (provider as Bank).name;
                            
                            // Skip if code or name is missing
                            if (!value || !label) {
                              console.warn("Skipping provider with missing code or name:", provider);
                              return null;
                            }
                            
                            // Use a unique key combining type, value, and index to ensure uniqueness
                            const uniqueKey = `${selectedType}-${value}-${index}`;
                            return (
                              <SelectItem key={uniqueKey} value={value}>
                                {label}
                              </SelectItem>
                            );
                          }).filter(Boolean)
                        ) : (
                          <div className="px-2 py-1.5 text-sm text-muted-foreground text-center">
                            No banks available
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Label */}
              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel>Account Label</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full min-w-0">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem key="Standard" value="Standard">Standard Account</SelectItem>
                        <SelectItem key="Business" value="Business">Business Account</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Account Name */}
            <FormField
              control={form.control}
              name="accountName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Account Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter account holder name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Account Number and Currency in one row */}
            <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-4">
              {/* Account Number */}
              <FormField
                control={form.control}
                name="accountNumber"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel>
                      {selectedType === "MOMO"
                        ? "Phone Number"
                        : "Account Number"}
                    </FormLabel>
                    <FormControl>
                      {selectedType === "MOMO" ? (
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                            +233
                          </span>
                          <Input
                            type="tel"
                            placeholder="241234567"
                            className="pl-12"
                            value={field.value?.replace(/^\+233/, "") || ""}
                            onChange={(e) => {
                              // Only allow digits
                              const digits = e.target.value.replace(/\D/g, "");
                              // Limit to 9 digits (after +233)
                              const limitedDigits = digits.slice(0, 9);
                              // Update field with +233 prefix
                              field.onChange(
                                limitedDigits ? `+233${limitedDigits}` : ""
                              );
                            }}
                            onBlur={(e) => {
                              field.onBlur();
                              // If user entered a number starting with 0, convert to +233 format
                              const value = e.target.value;
                              if (value && value.startsWith("0")) {
                                const digits = value.replace(/\D/g, "").slice(1);
                                if (digits.length === 9) {
                                  field.onChange(`+233${digits}`);
                                }
                              }
                            }}
                            maxLength={9}
                          />
                        </div>
                      ) : (
                        <Input
                          placeholder="Enter account number"
                          {...field}
                        />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Currency */}
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel>Currency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full min-w-0">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem key="GHS" value="GHS">GHS - Ghana Cedis</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Description - Optional */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any additional notes about this account"
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-4">
              <Button
                type="submit"
                className="flex-1"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Adding Account...
                  </>
                ) : (
                  "Add Fiat Account"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}


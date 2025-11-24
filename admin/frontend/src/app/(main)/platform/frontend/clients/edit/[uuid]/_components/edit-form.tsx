"use client";

import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";

import { BusinessDetailsForm } from "./business-details-form";
import { ClientTypeForm } from "./client-type-form";
import { ComplianceForm } from "./compliance-form";
import { PersonalInfoForm } from "./personal-info-form";
import { editClientSchema, EditClientFormData, ClientEditData } from "./types";
import { WalletForm } from "./wallet-form";

interface EditFormProps {
  data: ClientEditData;
  uuid: string;
}

export function EditForm({ data, uuid }: EditFormProps) {
  console.log(uuid);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<EditClientFormData>({
    resolver: zodResolver(editClientSchema),
    defaultValues: {
      firstName: data.clientDetails.firstName,
      lastName: data.clientDetails.lastName,
      email: data.clientDetails.email,
      phone: data.clientDetails.phone,
      clientType: data.clientDetails
        .clientType as EditClientFormData["clientType"],
      verificationStatus: data.clientDetails
        .verificationStatus as EditClientFormData["verificationStatus"],
      kycLevel: data.clientDetails.kycLevel as EditClientFormData["kycLevel"],
      country: data.clientDetails.country,
      city: data.clientDetails.city,
      address: data.clientDetails.address,
      dateOfBirth: data.clientDetails.dateOfBirth,
      nationalId: data.clientDetails.nationalId,
      occupation: data.clientDetails.occupation,
      employer: data.clientDetails.employer,
      annualIncome: data.clientDetails.annualIncome,
      sghsWallet: {
        walletAddress: data.sghsWallet.walletAddress,
        balance: data.sghsWallet.balance,
        walletStatus: data.sghsWallet
          .walletStatus as EditClientFormData["sghsWallet"]["walletStatus"],
        twoFactorEnabled: data.sghsWallet.twoFactorEnabled,
        biometricEnabled: data.sghsWallet.biometricEnabled,
      },
      complianceInfo: {
        amlRiskScore: data.complianceInfo.amlRiskScore,
        riskLevel: data.complianceInfo
          .riskLevel as EditClientFormData["complianceInfo"]["riskLevel"],
        flaggedTransactions: data.complianceInfo.flaggedTransactions,
        sanctionsCheck: data.complianceInfo
          .sanctionsCheck as EditClientFormData["complianceInfo"]["sanctionsCheck"],
        pepCheck: data.complianceInfo
          .pepCheck as EditClientFormData["complianceInfo"]["pepCheck"],
        adverseMediaCheck: data.complianceInfo
          .adverseMediaCheck as EditClientFormData["complianceInfo"]["adverseMediaCheck"],
      },
    },
  });

  const onSubmit = async (values: EditClientFormData) => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log("Form submitted:", values);
      toast.success("Client information updated successfully!");
    } catch (error) {
      console.error("Error updating client:", error);
      toast.error("Failed to update client information. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Personal Information */}
          <PersonalInfoForm
            control={form.control}
            errors={form.formState.errors}
          />

          <Separator />

          {/* Client Type & Verification */}
          <ClientTypeForm
            control={form.control}
            errors={form.formState.errors}
          />

          <Separator />

          {/* Business Details - Conditional */}
          <BusinessDetailsForm
            control={form.control}
            errors={form.formState.errors}
            watch={form.watch}
          />

          <Separator />

          {/* sGHS Wallet Settings */}
          <WalletForm control={form.control} errors={form.formState.errors} />

          <Separator />

          {/* Compliance & Risk Management */}
          <ComplianceForm
            control={form.control}
            errors={form.formState.errors}
          />

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-4 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => form.reset()}
              disabled={isSubmitting}
            >
              Reset
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-w-[120px]"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

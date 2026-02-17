"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { KYCFormData } from "./kyc-form-client";

interface Step1AccountFinancialProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
}

export function Step1AccountFinancial({ formData, setFormData, errors }: Step1AccountFinancialProps) {
  return (
    <div className="space-y-6">
      <div>
        {/* <Label className="text-base font-semibold mb-4 block">Account Type</Label> */}
        <p className="text-sm text-muted-foreground mb-4">
          Account type is pre-selected based on your registration. You can change it if needed.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              // Clear business fields when switching to individual
              if (formData.userType === "business") {
                setFormData({
                  ...formData,
                  userType: "individual",
                  legalEntityName: "",
                  businessRegistrationNumber: "",
                  businessType: "",
                  taxIdentificationNumber: "",
                  registeredAddress: "",
                  operationalAddress: "",
                  representativeName: "",
                  representativePosition: "",
                  representativeIdType: "",
                  representativeIdNumber: "",
                  representativeDateOfBirth: "",
                  directors: [],
                  shareholders: [],
                  authorizedSignatories: [],
                  certificateOfIncorporation: undefined,
                });
              } else {
                setFormData({ ...formData, userType: "individual" });
              }
            }}
            className={cn(
              "relative rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50",
              formData.userType === "individual"
                ? "border-primary bg-primary/5 shadow-md"
                : "border-border bg-card"
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg">Standard Account</h3>
                <p className="text-sm text-muted-foreground mt-1">Personal sGHS wallet</p>
              </div>
              {formData.userType === "individual" && <Check className="h-5 w-5 text-primary" />}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setFormData({ ...formData, userType: "business" })}
            className={cn(
              "relative rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50",
              formData.userType === "business"
                ? "border-primary bg-primary/5 shadow-md"
                : "border-border bg-card"
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg">Business Account</h3>
                <p className="text-sm text-muted-foreground mt-1">Corporate sGHS wallet</p>
              </div>
              {formData.userType === "business" && <Check className="h-5 w-5 text-primary" />}
            </div>
          </button>
        </div>
        {errors.userType && <p className="text-sm text-destructive mt-1.5">{errors.userType}</p>}
      </div>

      <div>
        <Label htmlFor="sourceOfFunds" className="text-base font-semibold">
          Source of Funds
        </Label>
        <p className="text-sm text-muted-foreground mb-2">
          {formData.userType === "business"
            ? "Describe the source of funds for your business operations (e.g., revenue from sales etc.)"
            : "Describe the source of your funds (e.g., salary, business income, investments, etc.)"}
        </p>
        <Textarea
          id="sourceOfFunds"
          placeholder="Enter a detailed description of your source of funds..."
          className="min-h-[120px] mt-1.5"
          value={formData.sourceOfFunds}
          onChange={(e) => setFormData({ ...formData, sourceOfFunds: e.target.value })}
        />
        {errors.sourceOfFunds && <p className="text-sm text-destructive mt-1.5">{errors.sourceOfFunds}</p>}
      </div>

      {/* Contact Information - Only for Individual/Standard Accounts */}
      {formData.userType === "individual" && (
        <div className="space-y-4 pt-4 border-t">
          <div>
            <Label className="text-base font-semibold">Contact Information</Label>
            <p className="text-sm text-muted-foreground">
              Your contact details for account verification and communication
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Email Address</Label>
              <Input
                id="contactEmail"
                type="email"
                placeholder="your.email@example.com"
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
              />
              {errors.contactEmail && <p className="text-sm text-destructive">{errors.contactEmail}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactPhoneNumber">Phone Number</Label>
              <Input
                id="contactPhoneNumber"
                type="tel"
                placeholder="+233 XX XXX XXXX"
                value={formData.contactPhoneNumber}
                onChange={(e) => setFormData({ ...formData, contactPhoneNumber: e.target.value })}
              />
              {errors.contactPhoneNumber && <p className="text-sm text-destructive">{errors.contactPhoneNumber}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


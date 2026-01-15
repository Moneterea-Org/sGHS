"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { KYCFormData } from "./kyc-form-client";
import type { BusinessType } from "@/lib/api/auth";

interface Step2BusinessInformationProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
}

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: "SOLE_PROPRIETORSHIP", label: "Sole Proprietorship" },
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "LIMITED_LIABILITY", label: "Limited Liability Company (Ltd)" },
  { value: "PUBLIC_LIMITED_COMPANY", label: "Public Limited Company (PLC)" },
  { value: "BRANCH_OF_FOREIGN_COMPANY", label: "Branch of Foreign Company" },
  { value: "EXTERNAL_COMPANY", label: "External Company" },
  { value: "NGO", label: "NGO" },
  { value: "COOPERATIVE", label: "Cooperative" },
  { value: "TRUST", label: "Trust" },
  { value: "ASSOCIATION", label: "Association" },
];

export function Step2BusinessInformation({ formData, setFormData, errors }: Step2BusinessInformationProps) {
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="legalEntityName" className="text-base font-semibold">
          Legal Entity Name
        </Label>
        <Input
          id="legalEntityName"
          placeholder="Enter legal entity name"
          className="h-11 mt-1.5"
          value={formData.legalEntityName}
          onChange={(e) => setFormData({ ...formData, legalEntityName: e.target.value })}
        />
        {errors.legalEntityName && <p className="text-sm text-destructive mt-1.5">{errors.legalEntityName}</p>}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="businessRegistrationNumber" className="text-base font-semibold">
            Registration Number
          </Label>
          <Input
            id="businessRegistrationNumber"
            placeholder="Enter registration number"
            className="h-11 mt-1.5"
            value={formData.businessRegistrationNumber}
            onChange={(e) => setFormData({ ...formData, businessRegistrationNumber: e.target.value })}
          />
          {errors.businessRegistrationNumber && (
            <p className="text-sm text-destructive mt-1.5">{errors.businessRegistrationNumber}</p>
          )}
        </div>
        <div>
          <Label htmlFor="businessType" className="text-base font-semibold">
            Business Type
          </Label>
          <Select
            value={formData.businessType}
            onValueChange={(value) => setFormData({ ...formData, businessType: value })}
          >
            <SelectTrigger className="mt-1.5 !w-full" style={{ height: '2.75rem', minHeight: '2.75rem' }}>
              <SelectValue placeholder="Select business type" />
            </SelectTrigger>
            <SelectContent>
              {BUSINESS_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.businessType && <p className="text-sm text-destructive mt-1.5">{errors.businessType}</p>}
        </div>
        <div>
          <Label htmlFor="taxIdentificationNumber" className="text-base font-semibold">
            Tax Identification Number
          </Label>
          <Input
            id="taxIdentificationNumber"
            placeholder="Enter TIN"
            className="h-11 mt-1.5"
            value={formData.taxIdentificationNumber}
            onChange={(e) => setFormData({ ...formData, taxIdentificationNumber: e.target.value })}
          />
          {errors.taxIdentificationNumber && (
            <p className="text-sm text-destructive mt-1.5">{errors.taxIdentificationNumber}</p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="registeredAddress" className="text-base font-semibold">
          Registered Address
        </Label>
        <p className="text-sm text-muted-foreground mb-2">
          Enter the registered business address including city, region, and postal code
        </p>
        <Textarea
          id="registeredAddress"
          placeholder="Enter registered address"
          className="min-h-[100px] mt-1.5"
          value={formData.registeredAddress}
          onChange={(e) => setFormData({ ...formData, registeredAddress: e.target.value })}
        />
        {errors.registeredAddress && <p className="text-sm text-destructive mt-1.5">{errors.registeredAddress}</p>}
      </div>
    </div>
  );
}


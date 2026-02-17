"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { KYCFormData } from "./kyc-form-client";
import type { BusinessType } from "@/lib/api/auth";

interface Step2BusinessDetailsProps {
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

const ID_TYPES = [
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's License" },
  { value: "VOTERS_ID", label: "Voter's ID" },
];

export function Step2BusinessDetails({ formData, setFormData, errors }: Step2BusinessDetailsProps) {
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

      <div className="grid grid-cols-2 gap-4">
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

      <div className="pt-4 border-t">
        <h3 className="text-base font-semibold mb-4">Representative Information</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Please provide ID details for the business representative (usually the first authorized signatory or director).
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="representativeName">Representative Name</Label>
              <Input
                id="representativeName"
                placeholder="Enter representative name"
                className="h-11 mt-1.5"
                value={formData.representativeName}
                onChange={(e) => setFormData({ ...formData, representativeName: e.target.value })}
              />
              {errors.representativeName && (
                <p className="text-sm text-destructive mt-1.5">{errors.representativeName}</p>
              )}
            </div>
            <div>
              <Label htmlFor="representativePosition">Position</Label>
              <Input
                id="representativePosition"
                placeholder="Enter position"
                className="h-11 mt-1.5"
                value={formData.representativePosition}
                onChange={(e) => setFormData({ ...formData, representativePosition: e.target.value })}
              />
              {errors.representativePosition && (
                <p className="text-sm text-destructive mt-1.5">{errors.representativePosition}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="representativeIdType">ID Type</Label>
              <Select
                value={formData.representativeIdType}
                onValueChange={(value) => setFormData({ ...formData, representativeIdType: value })}
              >
                <SelectTrigger className="mt-1.5 !w-full" style={{ height: '2.75rem', minHeight: '2.75rem' }}>
                  <SelectValue placeholder="Select ID type" />
                </SelectTrigger>
                <SelectContent>
                  {ID_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.representativeIdType && (
                <p className="text-sm text-destructive mt-1.5">{errors.representativeIdType}</p>
              )}
            </div>
            <div>
              <Label htmlFor="representativeIdNumber">ID Number</Label>
              <Input
                id="representativeIdNumber"
                placeholder="Enter ID number"
                className="h-11 mt-1.5"
                value={formData.representativeIdNumber}
                onChange={(e) => setFormData({ ...formData, representativeIdNumber: e.target.value })}
              />
              {errors.representativeIdNumber && (
                <p className="text-sm text-destructive mt-1.5">{errors.representativeIdNumber}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="representativeDateOfBirth">Date of Birth (Optional)</Label>
            <Input
              id="representativeDateOfBirth"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              className="h-11 mt-1.5"
              value={formData.representativeDateOfBirth || ""}
              onChange={(e) => setFormData({ ...formData, representativeDateOfBirth: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}


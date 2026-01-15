"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { KYCFormData } from "./kyc-form-client";

interface Step3RepresentativeInformationProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
}

const ID_TYPES = [
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "PASSPORT", label: "Passport" },
  { value: "DRIVERS_LICENSE", label: "Driver's License" },
  { value: "VOTERS_ID", label: "Voter's ID" },
];

export function Step3RepresentativeInformation({ formData, setFormData, errors }: Step3RepresentativeInformationProps) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold mb-2">Representative Information</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Please provide ID details for the business representative (usually the first authorized signatory or director).
        </p>
      </div>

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
  );
}


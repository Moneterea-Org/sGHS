"use client";

import { Calendar, FileText } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { KYCFormData } from "./kyc-form-client";

interface Step2PersonalDetailsProps {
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

const NATIONALITIES = [
  { value: "GH", label: "Ghanaian" },
  { value: "NG", label: "Nigerian" },
  { value: "KE", label: "Kenyan" },
  { value: "ZA", label: "South African" },
  { value: "US", label: "American" },
  { value: "GB", label: "British" },
  { value: "CA", label: "Canadian" },
  { value: "AU", label: "Australian" },
  { value: "OTHER", label: "Other" },
];

export function Step2PersonalDetails({ formData, setFormData, errors }: Step2PersonalDetailsProps) {
  return (
    <div className="space-y-6">
      {/* <div>
        <div className="flex items-center gap-2 mb-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Personal Details</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Personal info, address, and identity</p>
      </div> */}

      {/* Personal Information */}
      <div className="space-y-4">
        <div>
          <Label htmlFor="fullLegalName" className="text-base font-semibold">
            Full Legal Name *
          </Label>
          <Input
            id="fullLegalName"
            placeholder="Enter your full legal name"
            className="h-11 mt-1.5"
            value={formData.fullLegalName || ""}
            onChange={(e) => setFormData({ ...formData, fullLegalName: e.target.value })}
          />
          {errors.fullLegalName && <p className="text-sm text-destructive mt-1.5">{errors.fullLegalName}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="dateOfBirth" className="text-base font-semibold">
              Date of Birth *
            </Label>
            <div className="relative mt-1.5">
              <Input
                id="dateOfBirth"
                type="date"
                max={new Date().toISOString().split('T')[0]}
                className="h-11 pr-10"
                value={formData.dateOfBirth || ""}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
              <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
            {errors.dateOfBirth && <p className="text-sm text-destructive mt-1.5">{errors.dateOfBirth}</p>}
          </div>
          <div>
            <Label htmlFor="nationality" className="text-base font-semibold">
              Nationality *
            </Label>
            <Select
              value={formData.nationality || ""}
              onValueChange={(value) => setFormData({ ...formData, nationality: value })}
            >
              <SelectTrigger className="mt-1.5 !w-full" style={{ height: '2.75rem', minHeight: '2.75rem' }}>
                <SelectValue placeholder="Select nationality" />
              </SelectTrigger>
              <SelectContent>
                {NATIONALITIES.map((nationality) => (
                  <SelectItem key={nationality.value} value={nationality.value}>
                    {nationality.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.nationality && <p className="text-sm text-destructive mt-1.5">{errors.nationality}</p>}
          </div>
        </div>

        <div>
          <Label htmlFor="residentialAddress" className="text-base font-semibold">
            Residential Address *
          </Label>
          <Textarea
            id="residentialAddress"
            placeholder="Enter your full residential address including city, region, and postal code."
            className="min-h-[100px] mt-1.5"
            value={formData.residentialAddress || ""}
            onChange={(e) => setFormData({ ...formData, residentialAddress: e.target.value })}
          />
          {errors.residentialAddress && <p className="text-sm text-destructive mt-1.5">{errors.residentialAddress}</p>}
        </div>
      </div>

      {/* ID Details */}
      <div className="space-y-4 pt-4 border-t">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="idType" className="text-base font-semibold">
              ID Type *
            </Label>
            <Select
              value={formData.idType || ""}
              onValueChange={(value) => setFormData({ ...formData, idType: value })}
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
            {errors.idType && <p className="text-sm text-destructive mt-1.5">{errors.idType}</p>}
          </div>
          <div>
            <Label htmlFor="idNumber" className="text-base font-semibold">
              ID Number *
            </Label>
            <Input
              id="idNumber"
              placeholder="Enter your ID number"
              className="h-11 mt-1.5"
              value={formData.idNumber || ""}
              onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
            />
            {errors.idNumber && <p className="text-sm text-destructive mt-1.5">{errors.idNumber}</p>}
          </div>
        </div>
        <div>
          <Label htmlFor="idExpiryDate" className="text-base font-semibold">
            ID Expiry Date
          </Label>
          <div className="relative mt-1.5">
            <Input
              id="idExpiryDate"
              type="date"
              className="h-11 pr-10"
              value={formData.idExpiryDate || ""}
              onChange={(e) => setFormData({ ...formData, idExpiryDate: e.target.value })}
            />
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

    </div>
  );
}

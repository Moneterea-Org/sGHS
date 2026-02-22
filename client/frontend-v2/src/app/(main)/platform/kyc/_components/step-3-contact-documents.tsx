"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { KYCFormData } from "./kyc-form-client";

interface Step3ContactDocumentsProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
  userType: "individual" | "business";
}

export function Step3ContactDocuments({ formData, setFormData, errors, userType }: Step3ContactDocumentsProps) {

  return (
    <div className="space-y-6">
      {/* Contact Information */}
      <div>
        <h3 className="text-base font-semibold mb-4">Contact Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="contactEmail">Email Address</Label>
            <Input
              id="contactEmail"
              type="email"
              value={formData.contactEmail}
              onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
              className="h-10"
              placeholder="Enter email address"
            />
            {errors.contactEmail && <p className="text-sm text-destructive mt-1.5">{errors.contactEmail}</p>}
          </div>
          <div>
            <Label htmlFor="contactPhoneNumber">Phone Number</Label>
            <Input
              id="contactPhoneNumber"
              type="tel"
              value={formData.contactPhoneNumber}
              onChange={(e) => setFormData({ ...formData, contactPhoneNumber: e.target.value })}
              className="h-10"
              placeholder="Enter phone number"
            />
            {errors.contactPhoneNumber && <p className="text-sm text-destructive mt-1.5">{errors.contactPhoneNumber}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}


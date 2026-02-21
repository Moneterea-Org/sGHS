"use client";

import { CheckCircle2, File } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import type { KYCFormData } from "./kyc-form-client";

interface Step4ReviewProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
}

export function Step4Review({ formData, setFormData, errors }: Step4ReviewProps) {
  const truncateFileName = (fileName: string, maxLength: number = 30): string => {
    if (fileName.length <= maxLength) return fileName;
    const extension = fileName.substring(fileName.lastIndexOf('.'));
    const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
    const truncatedName = nameWithoutExt.substring(0, maxLength - extension.length - 3) + '...';
    return truncatedName + extension;
  };

  return (
    <div className="space-y-6">
      <Accordion type="single" collapsible defaultValue="account" className="w-full">
        {/* Account & Financial Information */}
        <AccordionItem value="account">
          <AccordionTrigger className="text-lg font-semibold">Account & Financial Information</AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div>
              <Label className="text-sm text-muted-foreground">Account Type</Label>
              <p className="font-medium capitalize">{formData.userType}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Source of Funds</Label>
              <p className="font-medium">{formData.sourceOfFunds || "—"}</p>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Personal Details - Only show for individual accounts */}
        {formData.userType === "individual" && (
          <AccordionItem value="personal">
            <AccordionTrigger className="text-lg font-semibold">Personal Details</AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Full Legal Name</Label>
                  <p className="font-medium">{formData.fullLegalName || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Date of Birth</Label>
                  <p className="font-medium">{formData.dateOfBirth || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Nationality</Label>
                  <p className="font-medium">{formData.nationality || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">ID Type</Label>
                  <p className="font-medium">{formData.idType || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">ID Number</Label>
                  <p className="font-medium">{formData.idNumber || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">ID Expiry Date</Label>
                  <p className="font-medium">{formData.idExpiryDate || "—"}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Residential Address</Label>
                <p className="font-medium">{formData.residentialAddress || "—"}</p>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Business Information - Only show for business accounts */}
        {formData.userType === "business" && (
          <AccordionItem value="business">
            <AccordionTrigger className="text-lg font-semibold">Business Information</AccordionTrigger>
            <AccordionContent className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Legal Entity Name</Label>
                  <p className="font-medium">{formData.legalEntityName || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Registration Number</Label>
                  <p className="font-medium">{formData.businessRegistrationNumber || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Business Type</Label>
                  <p className="font-medium">{formData.businessType || "—"}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">TIN</Label>
                  <p className="font-medium">{formData.taxIdentificationNumber || "—"}</p>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Contact Information */}
        <AccordionItem value="contact">
          <AccordionTrigger className="text-lg font-semibold">Contact Information</AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm text-muted-foreground">Email</Label>
                <p className="font-medium">{formData.contactEmail || "—"}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Phone</Label>
                <p className="font-medium">{formData.contactPhoneNumber || "—"}</p>
              </div>
            </div>
            {formData.userType === "business" && (
              <div>
                <Label className="text-sm text-muted-foreground">Registered Address</Label>
                <p className="font-medium">{formData.registeredAddress || "—"}</p>
              </div>
            )}
            {formData.userType === "individual" && (
              <div>
                <Label className="text-sm text-muted-foreground">Residential Address</Label>
                <p className="font-medium">{formData.residentialAddress || "—"}</p>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Business Personnel - Only show for business accounts */}
        {formData.userType === "business" && (
          <AccordionItem value="personnel">
            <AccordionTrigger className="text-lg font-semibold">Business Personnel</AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
              {/* Directors */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">
                  Directors ({formData.directors.length})
                </Label>
                <div className="space-y-2">
                  {formData.directors.map((director, index) => (
                    <div key={index} className="p-3 bg-muted/50 rounded-lg">
                      <p className="font-medium">{director.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {director.nationality} • {director.idType} • {director.idNumber}
                        {director.position && ` • ${director.position}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Shareholders */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">
                  Shareholders ({formData.shareholders.length})
                </Label>
                <div className="space-y-2">
                  {formData.shareholders.map((shareholder, index) => (
                    <div key={index} className="p-3 bg-muted/50 rounded-lg">
                      <p className="font-medium">{shareholder.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Ownership: {shareholder.ownership}% • Type: {shareholder.type}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Uploaded Documents */}
        <AccordionItem value="documents">
          <AccordionTrigger className="text-lg font-semibold">Uploaded Documents</AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            {formData.userType === "business" ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Proof of Business Address:</Label>
                  {formData.proofOfAddress ? (
                    <div className="flex items-center gap-2 mt-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium truncate" title={formData.proofOfAddress.name}>
                        {truncateFileName(formData.proofOfAddress.name)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {(formData.proofOfAddress.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">—</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Certificate Of Incorporation:</Label>
                  {formData.certificateOfIncorporation ? (
                    <div className="flex items-center gap-2 mt-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium truncate" title={formData.certificateOfIncorporation.name}>
                        {truncateFileName(formData.certificateOfIncorporation.name)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {(formData.certificateOfIncorporation.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">—</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <Label className="text-sm text-muted-foreground">ID Document Front:</Label>
                  {formData.idDocumentFront ? (
                    <div className="flex items-center gap-2 mt-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium truncate" title={formData.idDocumentFront.name}>
                        {truncateFileName(formData.idDocumentFront.name)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {(formData.idDocumentFront.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">—</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">ID Document Back:</Label>
                  {formData.idDocumentBack ? (
                    <div className="flex items-center gap-2 mt-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium truncate" title={formData.idDocumentBack.name}>
                        {truncateFileName(formData.idDocumentBack.name)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {(formData.idDocumentBack.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">—</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Selfie Verification:</Label>
                  {formData.selfieVerification ? (
                    <div className="flex items-center gap-2 mt-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium truncate" title={formData.selfieVerification.name}>
                        {truncateFileName(formData.selfieVerification.name)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {(formData.selfieVerification.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">—</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Proof of Address:</Label>
                  {formData.proofOfAddress ? (
                    <div className="flex items-center gap-2 mt-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium truncate" title={formData.proofOfAddress.name}>
                        {truncateFileName(formData.proofOfAddress.name)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {(formData.proofOfAddress.size / 1024 / 1024).toFixed(2)} MB
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">—</p>
                  )}
                </div>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Terms and Conditions */}
      <div className="pt-4 border-t">
        <div className="flex items-start space-x-3">
          <Checkbox
            id="terms"
            checked={formData.termsAccepted}
            onCheckedChange={(checked) => {
              setFormData({ ...formData, termsAccepted: checked === true });
            }}
            className="mt-1"
          />
          <div className="space-y-1 leading-none flex-1">
            <label htmlFor="terms" className="text-sm font-normal cursor-pointer">
              I agree to the terms and conditions
            </label>
            <p className="text-sm text-muted-foreground">
              By submitting this KYC application, I confirm that all information provided is accurate and I agree to sGHS's terms of service and privacy policy. I understand that this information will be used for compliance verification purposes.
            </p>
            {errors.termsAccepted && <p className="text-sm text-destructive">{errors.termsAccepted}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}


"use client";

import { useState } from "react";
import { Upload, File, Eye } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { KYCFormData } from "./kyc-form-client";

interface DocumentUploadsProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
  userType: "individual" | "business";
}

export function DocumentUploads({ formData, setFormData, errors, userType }: DocumentUploadsProps) {
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handlePreview = (file: File) => {
    setPreviewFile(file);
    setPreviewOpen(true);
  };

  const getFileUrl = (file: File) => {
    return URL.createObjectURL(file);
  };

  const truncateFileName = (fileName: string, maxLength: number = 30): string => {
    if (fileName.length <= maxLength) return fileName;
    const extension = fileName.substring(fileName.lastIndexOf('.'));
    const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
    const truncatedName = nameWithoutExt.substring(0, maxLength - extension.length - 3) + '...';
    return truncatedName + extension;
  };

  return (
    <>
      <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
        <AccordionItem value="item-1">
          <AccordionTrigger className="text-lg font-semibold">Document Uploads</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground mb-4">
              <strong>Security Notice:</strong> All documents are encrypted and stored securely. Supported formats: JPG, PNG, PDF (Max 10MB each)
            </p>
          <div>
            <Label htmlFor="proofOfAddress" className="text-base font-semibold">
              {userType === "business" ? "Proof of Business Address" : "Proof of Address"}
            </Label>
            <p className="text-sm text-muted-foreground mb-2">
              {userType === "business"
                ? "Upload utility bill, bank statement, or tenancy agreement (not older than 3 months)"
                : "Upload utility bill, bank statement, or tenancy agreement (not older than 3 months)"}
            </p>
            <div className="mt-2">
              <Input
                id="proofOfAddress"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 10 * 1024 * 1024) {
                      alert("File size must be less than 10MB");
                      return;
                    }
                    setFormData({ ...formData, proofOfAddress: file });
                  }
                }}
                className="hidden"
              />
              <div className="relative">
                <Label
                  htmlFor="proofOfAddress"
                  className={cn(
                    "flex items-center justify-center gap-2 h-24 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
                    formData.proofOfAddress
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {formData.proofOfAddress ? (
                    <>
                      <File className="h-5 w-5 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium text-center px-2 flex-1 min-w-0 truncate" title={formData.proofOfAddress.name}>
                        {truncateFileName(formData.proofOfAddress.name)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">No file chosen</span>
                    </>
                  )}
                </Label>
                {formData.proofOfAddress && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePreview(formData.proofOfAddress!)}
                    className="absolute top-2 right-2 h-8 w-8 p-0"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            {errors.proofOfAddress && <p className="text-sm text-destructive mt-1.5">{errors.proofOfAddress}</p>}
          </div>

          {userType === "business" && (
            <div>
              <Label htmlFor="certificateOfIncorporation" className="text-base font-semibold">
                Certificate of Incorporation
              </Label>
              <p className="text-sm text-muted-foreground mb-2">
                Upload certificate. This is usually issued by the Office of the Registrar Companies (ORC) or similar authority.
              </p>
              <div className="mt-2">
                <Input
                  id="certificateOfIncorporation"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 10 * 1024 * 1024) {
                        alert("File size must be less than 10MB");
                        return;
                      }
                      setFormData({ ...formData, certificateOfIncorporation: file });
                    }
                  }}
                  className="hidden"
                />
                <div className="relative">
                  <Label
                    htmlFor="certificateOfIncorporation"
                    className={cn(
                      "flex items-center justify-center gap-2 h-24 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
                      formData.certificateOfIncorporation
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    {formData.certificateOfIncorporation ? (
                      <>
                        <File className="h-5 w-5 text-primary flex-shrink-0" />
                        <span className="text-sm font-medium text-center px-2 flex-1 min-w-0 truncate" title={formData.certificateOfIncorporation.name}>
                          {truncateFileName(formData.certificateOfIncorporation.name)}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-5 w-5 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">No file chosen</span>
                      </>
                    )}
                  </Label>
                  {formData.certificateOfIncorporation && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePreview(formData.certificateOfIncorporation!)}
                      className="absolute top-2 right-2 h-8 w-8 p-0"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              {errors.certificateOfIncorporation && (
                <p className="text-sm text-destructive mt-1.5">{errors.certificateOfIncorporation}</p>
              )}
            </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Document Preview</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {previewFile && (
              <div className="flex items-center justify-center">
                {previewFile.type.startsWith("image/") ? (
                  <img
                    src={getFileUrl(previewFile)}
                    alt={previewFile.name}
                    className="max-w-full max-h-[70vh] object-contain rounded-lg"
                  />
                ) : (
                  <iframe
                    src={getFileUrl(previewFile)}
                    className="w-full h-[70vh] rounded-lg border"
                    title={previewFile.name}
                  />
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}


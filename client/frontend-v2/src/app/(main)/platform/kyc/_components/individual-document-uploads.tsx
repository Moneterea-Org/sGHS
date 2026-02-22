"use client";

import { useState } from "react";
import { Upload, File, Eye, FileText } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { KYCFormData } from "./kyc-form-client";

interface IndividualDocumentUploadsProps {
  formData: KYCFormData;
  setFormData: React.Dispatch<React.SetStateAction<KYCFormData>>;
  errors: Record<string, string>;
}

export function IndividualDocumentUploads({ formData, setFormData, errors }: IndividualDocumentUploadsProps) {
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
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Document Uploads</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            <strong>Security Notice:</strong> All documents are encrypted and stored securely. Supported formats: JPG, PNG, PDF (Max 10MB each)
          </p>

          {/* ID Document Front and Back - Same Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* ID Front */}
            <div>
              <Label htmlFor="idDocumentFront" className="text-base font-semibold">
                ID Front *
              </Label>
              <p className="text-sm text-muted-foreground mb-2">Upload clear photo of ID front</p>
              <div className="mt-2">
                <Input
                  id="idDocumentFront"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 10 * 1024 * 1024) {
                        alert("File size must be less than 10MB");
                        return;
                      }
                      setFormData({ ...formData, idDocumentFront: file });
                    }
                  }}
                  className="hidden"
                />
                <div className="relative">
                  <Label
                    htmlFor="idDocumentFront"
                    className={cn(
                      "flex flex-col items-center justify-center gap-3 h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors py-4",
                      formData.idDocumentFront
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    {formData.idDocumentFront ? (
                      <>
                        <FileText className="h-8 w-8 text-primary flex-shrink-0" />
                        <span className="text-sm font-medium text-center px-2 w-full truncate block" title={formData.idDocumentFront.name}>
                          {truncateFileName(formData.idDocumentFront.name)}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-muted-foreground mt-1" />
                        <Button type="button" variant="outline" size="sm" className="mt-1 mb-2 px-4 py-2">
                          Choose file
                        </Button>
                      </>
                    )}
                  </Label>
                  {formData.idDocumentFront && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePreview(formData.idDocumentFront!)}
                      className="absolute top-2 right-2 h-8 w-8 p-0"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              {errors.idDocumentFront && <p className="text-sm text-destructive mt-1.5">{errors.idDocumentFront}</p>}
            </div>

            {/* ID Document Back */}
            <div>
              <Label htmlFor="idDocumentBack" className="text-base font-semibold">
                ID Back *
              </Label>
              <p className="text-sm text-muted-foreground mb-2">Upload clear photo of ID back</p>
              <div className="mt-2">
                <Input
                  id="idDocumentBack"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 10 * 1024 * 1024) {
                        alert("File size must be less than 10MB");
                        return;
                      }
                      setFormData({ ...formData, idDocumentBack: file });
                    }
                  }}
                  className="hidden"
                />
                <div className="relative">
                  <Label
                    htmlFor="idDocumentBack"
                    className={cn(
                      "flex flex-col items-center justify-center gap-3 h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors py-4",
                      formData.idDocumentBack
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    {formData.idDocumentBack ? (
                      <>
                        <FileText className="h-8 w-8 text-primary flex-shrink-0" />
                        <span className="text-sm font-medium text-center px-2 w-full truncate block" title={formData.idDocumentBack.name}>
                          {truncateFileName(formData.idDocumentBack.name)}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-muted-foreground mt-1" />
                        <Button type="button" variant="outline" size="sm" className="mt-1 mb-2 px-4 py-2">
                          Choose file
                        </Button>
                      </>
                    )}
                  </Label>
                  {formData.idDocumentBack && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePreview(formData.idDocumentBack!)}
                      className="absolute top-2 right-2 h-8 w-8 p-0"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              {errors.idDocumentBack && <p className="text-sm text-destructive mt-1.5">{errors.idDocumentBack}</p>}
            </div>
          </div>

          {/* Selfie Verification */}
          <div>
            <Label htmlFor="selfieVerification" className="text-base font-semibold">
              Selfie Verification *
            </Label>
            <p className="text-sm text-muted-foreground mb-2">Upload selfie matching your ID</p>
            <div className="mt-2">
              <Input
                id="selfieVerification"
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 10 * 1024 * 1024) {
                      alert("File size must be less than 10MB");
                      return;
                    }
                    setFormData({ ...formData, selfieVerification: file });
                  }
                }}
                className="hidden"
              />
              <div className="relative">
                <Label
                  htmlFor="selfieVerification"
                  className={cn(
                    "flex flex-col items-center justify-center gap-3 h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors py-4",
                    formData.selfieVerification
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {formData.selfieVerification ? (
                    <>
                      <FileText className="h-8 w-8 text-primary flex-shrink-0" />
                      <span className="text-sm font-medium text-center px-2 w-full truncate block" title={formData.selfieVerification.name}>
                        {truncateFileName(formData.selfieVerification.name)}
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 text-muted-foreground mt-1" />
                      <Button type="button" variant="outline" size="sm" className="mt-1 mb-2 px-4 py-2">
                        Choose file
                      </Button>
                    </>
                  )}
                </Label>
                {formData.selfieVerification && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePreview(formData.selfieVerification!)}
                    className="absolute top-2 right-2 h-8 w-8 p-0"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            {errors.selfieVerification && <p className="text-sm text-destructive mt-1.5">{errors.selfieVerification}</p>}
          </div>

          {/* Proof of Address */}
          <div>
            <Label htmlFor="proofOfAddress" className="text-base font-semibold">
              Proof of Address *
            </Label>
            <p className="text-sm text-muted-foreground mb-2">
              Upload utility bill, bank statement, or tenancy agreement (not older than 3 months)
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
        </CardContent>
      </Card>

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

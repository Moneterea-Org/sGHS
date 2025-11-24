"use client";

import { useState, useRef } from "react";
import { Upload, X, FileText, Loader2, AlertCircle, CheckCircle, User, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import api from "@/lib/axios";
import { toast } from "sonner";

export type ResubmissionActionType = "document" | "form" | "mixed";

export interface ResubmissionField {
  name: string;
  fieldName: string;
  type: "file" | "text" | "select" | "textarea";
  description?: string;
  required?: boolean;
  placeholder?: string;
  options?: Array<{ label: string; value: string }>;
  value?: string | File | null;
}

interface ResubmissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stepTitle: string;
  stepDescription?: string;
  actionType: ResubmissionActionType;
  fields: ResubmissionField[];
  onSuccess?: () => void;
  userType?: "INDIVIDUAL" | "BUSINESS" | "STANDARD";
  existingData?: any; // Existing KYC data for pre-populating forms
}

export function ResubmissionDialog({
  open,
  onOpenChange,
  stepTitle,
  stepDescription,
  actionType,
  fields,
  onSuccess,
  userType = "INDIVIDUAL",
  existingData,
}: ResubmissionDialogProps) {
  const [formData, setFormData] = useState<Record<string, string | File | null>>({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Initialize form data when dialog opens
  const initializeForm = () => {
    const initialData: Record<string, string | File | null> = {};
    fields.forEach((field) => {
      // Pre-populate with existing data if available
      if (existingData && field.value !== undefined) {
        initialData[field.fieldName] = field.value;
      } else {
        initialData[field.fieldName] = field.type === "file" ? null : "";
      }
    });
    setFormData(initialData);
    setError(null);
    setSuccess(false);
  };

  const handleFieldChange = (fieldName: string, value: string | File | null) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    setError(null);
  };

  const handleFileChange = (fieldName: string, file: File | null) => {
    handleFieldChange(fieldName, file);
  };

  const handleRemoveFile = (fieldName: string) => {
    handleFieldChange(fieldName, null);
    if (fileInputRefs.current[fieldName]) {
      fileInputRefs.current[fieldName]!.value = "";
    }
  };

  const validateForm = (): boolean => {
    // Check required fields
    for (const field of fields) {
      if (field.required !== false) {
        const value = formData[field.fieldName];
        if (!value || (typeof value === "string" && value.trim() === "")) {
          setError(`Please fill in ${field.name}.`);
          return false;
        }
      }
    }

    // Validate file types and sizes
    for (const field of fields) {
      if (field.type === "file" && formData[field.fieldName]) {
        const file = formData[field.fieldName] as File;
        const allowedTypes = [
          "image/jpeg",
          "image/jpg",
          "image/png",
          "application/pdf",
        ];
        if (!allowedTypes.includes(file.type)) {
          setError(
            `${file.name} has an invalid file type. Please upload JPG, PNG, or PDF files only.`
          );
          return false;
        }

        // Max file size: 5MB
        if (file.size > 5 * 1024 * 1024) {
          setError(
            `${file.name} is too large. Maximum file size is 5MB.`
          );
          return false;
        }
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const submitData = new FormData();

      // Handle array fields (directors, shareholders, authorizedSignatories, beneficialOwners)
      // These need to be collected and sent as JSON strings, matching the KYC form structure
      const arrayFields: Record<string, any[]> = {
        directors: [],
        shareholders: [],
        authorizedSignatories: [],
        beneficialOwners: [],
      };

      // Collect array data from form fields
      Object.entries(formData).forEach(([fieldName, value]) => {
        if (value === null || value === "") return;

        // Check if this is an array field (format: "directors[0].fullName")
        const arrayMatch = fieldName.match(/^(\w+)\[(\d+)\]\.(\w+)$/);
        if (arrayMatch) {
          const [, arrayName, indexStr, property] = arrayMatch;
          const index = parseInt(indexStr, 10);

          if (arrayFields[arrayName] !== undefined) {
            // Initialize array entry if it doesn't exist
            if (!arrayFields[arrayName][index]) {
              arrayFields[arrayName][index] = {};
            }
            // Set the property value
            // Convert ownershipPercentage to number (matching KYC form structure)
            if (property === "ownershipPercentage") {
              arrayFields[arrayName][index][property] = parseFloat(value as string) || 0;
            } else {
              arrayFields[arrayName][index][property] = value;
            }
          }
        } else if (value instanceof File) {
          // Regular file upload
          submitData.append(fieldName, value);
        } else {
          // Regular form field
          submitData.append(fieldName, value as string);
        }
      });

      // Add array fields as JSON strings (matching KYC form structure)
      Object.entries(arrayFields).forEach(([arrayName, arrayValue]) => {
        if (arrayValue.length > 0) {
          // Filter out empty entries and stringify
          const filteredArray = arrayValue.filter((item) => 
            item && Object.keys(item).length > 0
          );
          if (filteredArray.length > 0) {
            submitData.append(arrayName, JSON.stringify(filteredArray));
          }
        }
      });

      // For business accounts, add required fields if not already present
      if (userType === "BUSINESS" && existingData) {
        // Add businessProfileId if available (required for business KYC)
        if (existingData.businessProfileId && !submitData.has("businessProfileId")) {
          submitData.append("businessProfileId", existingData.businessProfileId);
        }
        // Add business information fields if updating directors/UBOs
        // These help the backend identify which KYC record to update
        if (existingData.businessInformation) {
          if (existingData.businessInformation.legalEntityName && !submitData.has("legalEntityName")) {
            submitData.append("legalEntityName", existingData.businessInformation.legalEntityName);
          }
          if (existingData.businessInformation.businessRegistrationNumber && !submitData.has("businessRegistrationNumber")) {
            submitData.append("businessRegistrationNumber", existingData.businessInformation.businessRegistrationNumber);
          }
        }
      }

      // For individual/STANDARD accounts, add userId if available
      if ((userType === "INDIVIDUAL" || userType === "STANDARD") && existingData) {
        if (existingData.userId && !submitData.has("userId")) {
          submitData.append("userId", existingData.userId);
        }
        // Add KYC ID if available
        if (existingData.id && !submitData.has("kycId")) {
          submitData.append("kycId", existingData.id);
        }
      }

      // Add metadata
      submitData.append("isResubmission", "true");
      submitData.append("userType", userType.toLowerCase());
      submitData.append("actionType", actionType);

      // Submit to the KYC endpoint
      await api.post("/kyc/submit", submitData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      // Show success state
      setSuccess(true);
      toast.success("Information resubmitted successfully", {
        description: "Your information has been updated and will be reviewed shortly.",
      });

      // Wait a moment to show success state, then close and refresh
      setTimeout(() => {
        initializeForm();
        onOpenChange(false);
        onSuccess?.();
      }, 2000);
    } catch (err: any) {
      console.error("Resubmission error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        "Failed to resubmit information. Please try again.";
      setError(errorMessage);
      toast.error("Resubmission failed", {
        description: errorMessage,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      initializeForm();
    }
    onOpenChange(newOpen);
  };

  // Initialize form when dialog opens
  if (open && Object.keys(formData).length === 0) {
    initializeForm();
  }

  // Success state
  if (success) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="rounded-full bg-green-100 dark:bg-green-900/20 p-4">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold">Resubmission Successful</h3>
              <p className="text-sm text-muted-foreground">
                Your information has been submitted and is now pending review.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {actionType === "document" ? (
              <FileText className="h-5 w-5" />
            ) : actionType === "form" ? (
              <User className="h-5 w-5" />
            ) : (
              <Users className="h-5 w-5" />
            )}
            {actionType === "document" ? "Resubmit Documents" : "Update Information"}
          </DialogTitle>
          <div className="space-y-1 mt-2">
            <p className="font-medium text-sm">{stepTitle}</p>
            {stepDescription && (
              <DialogDescription>
                {stepDescription}
              </DialogDescription>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            {(() => {
              // Group fields by director/UBO index for better visual organization
              const groupedFields: Record<string, ResubmissionField[]> = {};
              const ungroupedFields: ResubmissionField[] = [];

              fields.forEach((field) => {
                const arrayMatch = field.fieldName.match(/^(\w+)\[(\d+)\]\.(\w+)$/);
                if (arrayMatch) {
                  const [, arrayName, indexStr] = arrayMatch;
                  const groupKey = `${arrayName}-${indexStr}`;
                  if (!groupedFields[groupKey]) {
                    groupedFields[groupKey] = [];
                  }
                  groupedFields[groupKey].push(field);
                } else {
                  ungroupedFields.push(field);
                }
              });

              return (
                <>
                  {/* Render grouped fields (directors, UBOs) */}
                  {Object.entries(groupedFields).map(([groupKey, groupFields]) => {
                    const arrayMatch = groupKey.match(/^(\w+)-(\d+)$/);
                    const arrayName = arrayMatch?.[1] || "";
                    const index = parseInt(arrayMatch?.[2] || "0", 10);
                    const displayName = arrayName === "directors" 
                      ? `Director ${index + 1}`
                      : arrayName === "shareholders"
                      ? `UBO ${index + 1}`
                      : `${arrayName} ${index + 1}`;

                    return (
                      <div key={groupKey} className="border rounded-lg p-4 space-y-4 bg-muted/30">
                        <h4 className="font-medium text-sm flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          {displayName}
                        </h4>
                        <div className="space-y-4">
                          {groupFields.map((field) => (
                            <div key={field.fieldName} className="space-y-2">
                              <Label htmlFor={field.fieldName} className="text-sm font-medium">
                                {field.name.replace(`${displayName} - `, "")}
                                {field.required !== false && (
                                  <span className="text-red-500 ml-1">*</span>
                                )}
                              </Label>
                              {field.description && (
                                <p className="text-xs text-muted-foreground">
                                  {field.description}
                                </p>
                              )}
                              {field.type === "file" ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    ref={(el) => {
                                      fileInputRefs.current[field.fieldName] = el;
                                    }}
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png,application/pdf"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0] || null;
                                      handleFileChange(field.fieldName, file);
                                    }}
                                    className="hidden"
                                    id={`file-input-${field.fieldName}`}
                                    disabled={uploading}
                                  />
                                  <label
                                    htmlFor={`file-input-${field.fieldName}`}
                                    className="flex-1 cursor-pointer"
                                  >
                                    <div className="flex items-center gap-2 p-3 border rounded-lg hover:bg-accent transition-colors">
                                      <Upload className="h-4 w-4 text-muted-foreground" />
                                      <span className="text-sm text-muted-foreground">
                                        {formData[field.fieldName] instanceof File
                                          ? (formData[field.fieldName] as File).name
                                          : "Click to upload or drag and drop"}
                                      </span>
                                    </div>
                                  </label>
                                  {formData[field.fieldName] && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleRemoveFile(field.fieldName)}
                                      disabled={uploading}
                                      className="shrink-0"
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  )}
                                </div>
                              ) : field.type === "textarea" ? (
                                <textarea
                                  id={field.fieldName}
                                  value={(formData[field.fieldName] as string) || ""}
                                  onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                                  placeholder={field.placeholder}
                                  disabled={uploading}
                                  className="w-full min-h-[100px] px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                                />
                              ) : field.type === "select" ? (
                                <select
                                  id={field.fieldName}
                                  value={(formData[field.fieldName] as string) || ""}
                                  onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                                  disabled={uploading}
                                  className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                                >
                                  <option value="">Select {field.name.replace(`${displayName} - `, "")}</option>
                                  {field.options?.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                              ) : field.fieldName.includes("ownershipPercentage") ? (
                                <Input
                                  id={field.fieldName}
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  value={(formData[field.fieldName] as string) || ""}
                                  onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                                  placeholder={field.placeholder}
                                  disabled={uploading}
                                />
                              ) : (
                                <Input
                                  id={field.fieldName}
                                  type="text"
                                  value={(formData[field.fieldName] as string) || ""}
                                  onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                                  placeholder={field.placeholder}
                                  disabled={uploading}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {/* Render ungrouped fields (regular form fields) */}
                  {ungroupedFields.map((field) => (
                    <div key={field.fieldName} className="space-y-2">
                      <Label htmlFor={field.fieldName} className="text-sm font-medium">
                        {field.name}
                        {field.required !== false && (
                          <span className="text-red-500 ml-1">*</span>
                        )}
                      </Label>
                      {field.description && (
                        <p className="text-xs text-muted-foreground">
                          {field.description}
                        </p>
                      )}

                {field.type === "file" ? (
                  <div className="flex items-center gap-2">
                    <input
                      ref={(el) => {
                        fileInputRefs.current[field.fieldName] = el;
                      }}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        handleFileChange(field.fieldName, file);
                      }}
                      className="hidden"
                      id={`file-input-${field.fieldName}`}
                      disabled={uploading}
                    />
                    <label
                      htmlFor={`file-input-${field.fieldName}`}
                      className="flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 p-3 border rounded-lg hover:bg-accent transition-colors">
                        <Upload className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {formData[field.fieldName] instanceof File
                            ? (formData[field.fieldName] as File).name
                            : "Click to upload or drag and drop"}
                        </span>
                      </div>
                    </label>
                    {formData[field.fieldName] && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveFile(field.fieldName)}
                        disabled={uploading}
                        className="shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ) : field.type === "textarea" ? (
                  <textarea
                    id={field.fieldName}
                    value={(formData[field.fieldName] as string) || ""}
                    onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                    placeholder={field.placeholder}
                    disabled={uploading}
                    className="w-full min-h-[100px] px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  />
                ) : field.type === "select" ? (
                  <select
                    id={field.fieldName}
                    value={(formData[field.fieldName] as string) || ""}
                    onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                    disabled={uploading}
                    className="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  >
                    <option value="">Select {field.name}</option>
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : field.fieldName.includes("ownershipPercentage") ? (
                  <Input
                    id={field.fieldName}
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={(formData[field.fieldName] as string) || ""}
                    onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                    placeholder={field.placeholder}
                    disabled={uploading}
                  />
                ) : (
                  <Input
                    id={field.fieldName}
                    type="text"
                    value={(formData[field.fieldName] as string) || ""}
                    onChange={(e) => handleFieldChange(field.fieldName, e.target.value)}
                    placeholder={field.placeholder}
                    disabled={uploading}
                  />
                )}
              </div>
            ))}
                </>
              );
            })()}
          </div>

          {actionType === "document" && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Note:</strong> Please ensure all documents are clear,
                valid, and not expired. Accepted formats: JPG, PNG, PDF (max
                5MB per file).
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={uploading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={uploading}>
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              actionType === "document" ? "Resubmit Documents" : "Update Information"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

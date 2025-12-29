"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronLeft,
  CheckCircle,
  Upload,
  FileText,
  User,
  Building2,
  Shield,
  Camera,
  Phone,
  Mail,
  IdCard,
  ArrowRight,
  Lock,
  CheckCircle2,
  Plus,
  X,
  Users,
  Eye,
  Trash2,
} from "lucide-react";
import { useForm, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KYCFormSchema, type KYCFormData } from "./schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/axios";
import { UsersResponseDto } from "@/types/users";

interface CleanKYCProps {
  user: UsersResponseDto | undefined;
  onSubmit: (data: KYCFormData) => void;
}

const STEPS = [
  {
    id: 1,
    title: "Account & Financial",
    icon: User,
    description: "Account type and financial information",
  },
  {
    id: 2,
    title: "Personal Details", // Will be dynamically updated based on userType
    icon: IdCard,
    description: "Personal info, address, and identity", // Will be dynamically updated based on userType
  },
  {
    id: 3,
    title: "Contact & Documents",
    icon: Phone,
    description: "Contact information and document uploads",
  },
  {
    id: 4,
    title: "Review",
    icon: CheckCircle2,
    description: "Review & submit",
  },
];

export function MultistepKYCForm({
  user,
  onSubmit,
}: CleanKYCProps) {
  const queryClient = useQueryClient();
  const router = useRouter();

  // Guard against undefined user
  if (!user) {
    return null;
  }

  // Determine account type from user.type (BUSINESS, INDIVIDUAL, etc.)
  const userTypeFromApi = user.type?.toUpperCase() || "";
  const initialUserType: "individual" | "business" = 
    userTypeFromApi === "BUSINESS" ? "business" : "individual";

  const [currentStep, setCurrentStep] = useState(1);
  const [userType, setUserType] = useState<"individual" | "business">(initialUserType);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({});
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Clear ID document files when switching to business account type
  useEffect(() => {
    if (userType === "business") {
      setUploadedFiles((prev) => {
        const { idDocumentFront, idDocumentBack, selfieVerification, ...rest } = prev;
        return rest;
      });
    }
  }, [userType]);


  // Helper to map ID type string to DocumentType enum
  const mapIdTypeToEnum = (idType: string): string => {
    const mapping: Record<string, string> = {
      "National ID": "NATIONAL_ID",
      "Passport": "PASSPORT",
      "Driver's License": "DRIVERS_LICENSE",
      "Voter's ID": "NATIONAL_ID", // Map to NATIONAL_ID as fallback
    };
    return mapping[idType] || "NATIONAL_ID";
  };

  // Helper to parse full name into firstName and lastName
  const parseFullName = (fullName: string): { firstName: string; lastName: string; middleName?: string } => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
      return { firstName: parts[0], lastName: "" };
    }
    if (parts.length === 2) {
      return { firstName: parts[0], lastName: parts[1] };
    }
    // If more than 2 parts, treat first as firstName, last as lastName, middle as middleName
    return {
      firstName: parts[0],
      middleName: parts.slice(1, -1).join(" "),
      lastName: parts[parts.length - 1],
    };
  };

  // Helper to parse address (simple parsing - can be improved)
  const parseAddress = (address: string): { address: string; city: string; country: string } => {
    // Try to extract city and country from address string
    // For now, use the full address and default values
    const addressParts = address.split(",").map((p) => p.trim());
    const city = addressParts.length > 1 ? addressParts[addressParts.length - 2] : "Accra";
    const country = addressParts.length > 0 ? addressParts[addressParts.length - 1] : "Ghana";
    
    return {
      address: address,
      city: city,
      country: country,
    };
  };

  // KYC submission mutation
  const kycMutation = useMutation({
    mutationFn: async (data: KYCFormData) => {
      // Create FormData to send everything including files
      const formData = new FormData();

      if (data.userType === "individual") {
        // Parse full name into firstName, lastName, middleName
        const nameParts = parseFullName(data.fullLegalName);
        const addressParts = parseAddress(data.residentialAddress);

        // Add individual KYC form fields
        formData.append("userType", "individual");
        formData.append("firstName", nameParts.firstName);
        formData.append("lastName", nameParts.lastName);
        if (nameParts.middleName) {
          formData.append("middleName", nameParts.middleName);
        }
        formData.append("dateOfBirth", data.dateOfBirth);
        formData.append("nationality", data.nationality);
        formData.append("idType", mapIdTypeToEnum(data.idType));
        formData.append("idNumber", data.idNumber);
        if (data.idExpiryDate) {
          formData.append("idExpiryDate", data.idExpiryDate);
        }
        formData.append("address", addressParts.address);
        formData.append("city", addressParts.city);
        formData.append("country", addressParts.country);
        formData.append("submittedAt", new Date().toISOString());

        // Add files for individual accounts
        if (uploadedFiles.idDocumentFront) {
          formData.append("idDocumentFront", uploadedFiles.idDocumentFront);
        }
        if (uploadedFiles.idDocumentBack) {
          formData.append("idDocumentBack", uploadedFiles.idDocumentBack);
        }
        if (uploadedFiles.selfieVerification) {
          formData.append("selfieVerification", uploadedFiles.selfieVerification);
        }
        if (uploadedFiles.proofOfAddress) {
          formData.append("proofOfAddress", uploadedFiles.proofOfAddress);
        }
      } else {
        // Business KYC - map to backend DTO format
        // Get representative info from first authorized signatory or director
        const businessProfileId = user.businessProfile?.id;
        if (!businessProfileId) {
          throw new Error("Business profile not found. Please ensure your account has a business profile.");
        }
        const representative = data.authorizedSignatories?.[0] || data.directors?.[0];
        
        // Validate required documents are uploaded
        if (!uploadedFiles.proofOfAddress) {
          throw new Error("Proof of business address is required. Please upload the document.");
        }
        if (!uploadedFiles.certificateOfIncorporation) {
          throw new Error("Certificate of incorporation is required. Please upload the document.");
        }

        // Add business KYC form fields
        formData.append("businessProfileId", businessProfileId);
        formData.append("userType", "business");
        formData.append("legalEntityName", data.legalEntityName);
        formData.append("businessRegistrationNumber", data.businessRegistrationNumber);
        formData.append("businessType", data.businessType);
        formData.append("taxIdentificationNumber", data.taxIdentificationNumber);
        formData.append("registeredAddress", data.registeredAddress);
        if (data.operationalAddress) {
          formData.append("operationalAddress", data.operationalAddress);
        }
        formData.append("contactEmail", data.contactEmail);
        formData.append("contactPhoneNumber", data.contactPhoneNumber);
        formData.append("sourceOfFunds", data.sourceOfFunds);
        
        // Add business personnel as JSON strings
        if (data.directors && data.directors.length > 0) {
          formData.append("directors", JSON.stringify(data.directors));
        }
        if (data.shareholders && data.shareholders.length > 0) {
          formData.append("shareholders", JSON.stringify(data.shareholders));
        }
        if (data.authorizedSignatories && data.authorizedSignatories.length > 0) {
          formData.append("authorizedSignatories", JSON.stringify(data.authorizedSignatories));
        }
        
        // Add representative info
        if (representative) {
          formData.append("representativeName", representative.fullName || "");
          formData.append("representativePosition", representative.position || "");
          if (representative.idType) {
            formData.append("representativeIdType", mapIdTypeToEnum(representative.idType));
          }
          formData.append("representativeIdNumber", representative.idNumber || "");
        }

        // Add files for business accounts
        formData.append("proofOfAddress", uploadedFiles.proofOfAddress);
        formData.append("certificateOfIncorporation", uploadedFiles.certificateOfIncorporation);
      }

      // Log the complete payload being sent
      console.log("===========================================");
      console.log("KYC SUBMISSION PAYLOAD");
      console.log("===========================================");
      console.log("Account Type:", data.userType);
      console.log("Form Data (Raw):", JSON.stringify(data, null, 2));
      console.log("Uploaded Files:", Object.keys(uploadedFiles));
      console.log("FormData entries:", Array.from(formData.entries()).map(([key, value]) => 
        [key, value instanceof File ? `${value.name} (${value.size} bytes)` : value]
      ));
      console.log("===========================================");

      // Send FormData with all files and form data to backend
      return api.post("/kyc/submit", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
    },
    onSuccess: async () => {
      toast.success("KYC application submitted successfully! You will receive email updates on the verification progress.");
      // Invalidate user query to refresh user data with updated KYC status
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      // Call parent onSubmit callback
      onSubmit(form.getValues());
      // Redirect to verification page
      router.push("/platform/kyc/verification");
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || "Failed to submit KYC application. Please try again.";
      toast.error(message);
    },
  });

  const isLoading = kycMutation.isPending;

  // Prepare default values from user data
  const getDefaultValues = (): Partial<KYCFormData> => {
    const defaults: any = {
      userType: userType, // Use current userType state, not initialUserType
    };

    if (userType === "individual") {
      // Individual account fields - map from user object
      const fullName = user.firstName && user.lastName
        ? `${user.firstName}${user.middleName ? ` ${user.middleName}` : ""} ${user.lastName}`.trim()
        : `${user.firstName || ""} ${user.lastName || ""}`.trim();

      defaults.fullLegalName = fullName;
      defaults.dateOfBirth = user.dateOfBirth 
        ? new Date(user.dateOfBirth).toISOString().split('T')[0] 
        : "";
      // Gender is not in UsersResponseDto, leave empty for user to fill
      defaults.gender = "";
      defaults.emailAddress = user.email || "";
      defaults.phoneNumber = user.phone || "";
      // Use country as nationality since nationality field doesn't exist
      defaults.nationality = user.country || "";
      // Build address from available address fields
      const addressParts = [
        user.address,
        user.addressLine1,
        user.addressLine2,
        user.city,
        user.state,
        user.postalCode,
        user.country
      ].filter(Boolean);
      defaults.residentialAddress = addressParts.join(", ") || "";
      defaults.idType = "";
      defaults.idNumber = "";
      defaults.idExpiryDate = "";
      // Get occupation from employmentDetails
      defaults.occupation = user.employmentDetails?.occupation || "";
      // Get sourceOfFunds from employmentDetails
      defaults.sourceOfFunds = user.employmentDetails?.sourceOfFunds || "";
    } else {
      // Business account fields - map from user object
      // Legal entity name should ONLY be the business name, not the person's name
      defaults.legalEntityName = user.businessProfile?.businessName || "";
      defaults.businessRegistrationNumber = user.businessProfile?.registrationNumber || "";
      defaults.businessType = user.businessProfile?.businessType || "";
      // Tax ID is not in UsersResponseDto, leave empty for user to fill
      defaults.taxIdentificationNumber = "";
      // Build registered address from available address fields
      const addressParts = [
        user.address,
        user.addressLine1,
        user.addressLine2,
        user.city,
        user.state,
        user.postalCode,
        user.country
      ].filter(Boolean);
      defaults.registeredAddress = addressParts.join(", ") || "";
      // Operational address is not in UsersResponseDto, leave empty
      defaults.operationalAddress = "";
      defaults.contactEmail = user.email || "";
      defaults.contactPhoneNumber = user.phone || "";
      // Get sourceOfFunds from employmentDetails
      defaults.sourceOfFunds = user.employmentDetails?.sourceOfFunds || "";
      // Representative ID fields (required for business accounts)
      defaults.idType = "";
      defaults.idNumber = "";
      defaults.idExpiryDate = "";
      // Initialize business personnel arrays as empty
      defaults.directors = [];
      defaults.shareholders = [];
      defaults.authorizedSignatories = [];
    }

    return defaults;
  };

  const form = useForm<KYCFormData>({
    resolver: zodResolver(KYCFormSchema),
    defaultValues: getDefaultValues() as KYCFormData,
    mode: "onChange", // Enable real-time validation
  });

  // Initialize form with default values on mount
  useEffect(() => {
    const defaults = getDefaultValues();
    // Use setTimeout to ensure form is ready
    setTimeout(() => {
      form.reset(defaults as KYCFormData, { keepDefaultValues: true });
    }, 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset form when userType changes
  useEffect(() => {
    const newDefaults = getDefaultValues();
    form.reset(newDefaults as KYCFormData, { keepDefaultValues: true });
  }, [userType]); // eslint-disable-line react-hooks/exhaustive-deps

  // Check if field has pre-filled value (but allow editing)
  const isFieldPrefilled = (fieldName: string): boolean => {
    if (initialUserType === "individual") {
      const prefilledFields = [
        "fullLegalName",
        "dateOfBirth",
        "gender",
        "emailAddress",
        "phoneNumber",
      ];
      return prefilledFields.includes(fieldName);
    } else {
      const prefilledFields = [
        "legalEntityName",
        "businessRegistrationNumber",
        "businessType",
        "contactEmail",
        "contactPhoneNumber",
      ];
      return prefilledFields.includes(fieldName);
    }
  };

  const handleFileUpload = (fieldName: string, file: File) => {
    setUploadedFiles((prev) => ({ ...prev, [fieldName]: file }));
    toast.success(`${file.name} uploaded successfully`);
  };

  const validateCurrentStep = async (): Promise<boolean> => {
    const fieldsToValidate: string[] = [];

    if (currentStep === 1) {
      // Step 1: Account & Financial
      fieldsToValidate.push("sourceOfFunds");
    } else if (currentStep === 2) {
      // Step 2: Personal Details (Personal Info, Address, Identity)
      if (userType === "individual") {
        fieldsToValidate.push(
          "fullLegalName",
          "dateOfBirth",
          "nationality",
          "gender",
          "residentialAddress",
          "idType",
          "idNumber"
        );
        // Check if required ID documents are uploaded (both front and back)
        if (!uploadedFiles.idDocumentFront || !uploadedFiles.idDocumentBack || !uploadedFiles.selfieVerification) {
          return false;
        }
      } else {
        fieldsToValidate.push(
          "legalEntityName",
          "businessRegistrationNumber",
          "businessType",
          "taxIdentificationNumber",
          "registeredAddress",
          "idType",
          "idNumber"
        );
        // Business accounts don't require ID document uploads in step 2
        // ID documents for business are handled through authorized signatories
      }
    } else if (currentStep === 3) {
      // Step 3: Contact & Documents
      if (userType === "individual") {
        fieldsToValidate.push("emailAddress", "phoneNumber");
        // Check if required documents are uploaded
        if (!uploadedFiles.proofOfAddress) {
          return false;
        }
      } else {
        fieldsToValidate.push("contactEmail", "contactPhoneNumber");
        // Validate business personnel arrays
        const directors = form.getValues("directors");
        const shareholders = form.getValues("shareholders");
        const authorizedSignatories = form.getValues("authorizedSignatories");
        
        if (!directors || directors.length === 0) {
          return false;
        }
        if (!shareholders || shareholders.length === 0) {
          return false;
        }
        if (!authorizedSignatories || authorizedSignatories.length === 0) {
          return false;
        }
        // Check if required documents are uploaded for business
        if (!uploadedFiles.proofOfAddress || !uploadedFiles.certificateOfIncorporation) {
          return false;
        }
      }
    }

    if (fieldsToValidate.length === 0) {
      return true; // Step 4 (Review) doesn't need validation
    }

    // Validate the fields for the current step
    // First, ensure form is ready by checking if it has values
    const currentValues = form.getValues();
    if (!currentValues || Object.keys(currentValues).length === 0) {
      console.warn("Form values are empty, form may not be initialized yet");
      // Try to get values with a specific field to see if form is working
      const testValue = form.getValues("userType");
      if (testValue === undefined) {
        console.error("Form is not properly initialized");
        return false;
      }
    }

    const isValid = await form.trigger(fieldsToValidate as any);
    return isValid;
  };

  const [hasValidated, setHasValidated] = useState(false);

  const nextStep = async () => {
    // Mark that validation has been attempted
    setHasValidated(true);
    
    // Validate current step before proceeding
    const isValid = await validateCurrentStep();
    
    if (!isValid) {
      // Get form errors and values for better error messaging
      const errors = form.formState.errors;
      const formValues = form.getValues();
      const errorFields = Object.keys(errors);
      
      if (errorFields.length > 0) {
        const firstError = errors[errorFields[0] as keyof typeof errors];
        const errorMessage = firstError?.message || `Please fill in: ${errorFields[0]}`;
        toast.error(errorMessage);
      } else {
        // Check if it's a file upload issue
        if (currentStep === 2 && userType === "individual") {
          const missingFiles = [];
          if (!uploadedFiles.idDocumentFront) missingFiles.push("ID Document Front");
          if (!uploadedFiles.idDocumentBack) missingFiles.push("ID Document Back");
          if (!uploadedFiles.selfieVerification) missingFiles.push("Selfie Verification");
          if (missingFiles.length > 0) {
            toast.error(`Please upload: ${missingFiles.join(", ")}`);
            return;
          }
        }
        if (currentStep === 3 && userType === "business") {
          const missingFiles = [];
          if (!uploadedFiles.proofOfAddress) missingFiles.push("Proof of Business Address");
          if (!uploadedFiles.certificateOfIncorporation) missingFiles.push("Certificate of Incorporation");
          if (missingFiles.length > 0) {
            toast.error(`Please upload: ${missingFiles.join(", ")}`);
            return;
          }
        }
      toast.error("Please fill in all required fields before continuing");
      }
      return;
    }

    // Reset validation flag for next step
    setHasValidated(false);

    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (data: KYCFormData) => {
    console.log('[KYC Form] handleSubmit called', { data, agreedToTerms });
    
    if (!agreedToTerms) {
      toast.error("Please agree to the terms and conditions");
      return;
    }

    const isValid = await form.trigger(); // Trigger validation on all fields
    
    if (!isValid) {
      const errors = form.formState.errors;
      console.error('[KYC Form] Validation failed:', errors);
      
      // Find the first error field and scroll to it
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        toast.error(`Please fix validation errors. Check: ${firstErrorField}`);
        // Scroll to the first error (if visible)
        const errorElement = document.querySelector(`[name="${firstErrorField}"]`);
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else {
        toast.error("Please fill in all required fields");
      }
      return;
    }
    
    console.log('[KYC Form] Validation passed, submitting KYC...');
    // Submit via mutation hook
    kycMutation.mutate(data);
  };

  // Handle form validation errors
  const handleFormError = (errors: any) => {
    console.error('[KYC Form] Form validation errors:', errors);
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      toast.error(`Please fix validation errors. Check: ${firstError}`);
    } else {
      toast.error("Please fill in all required fields");
    }
  };

  const progress = (currentStep / STEPS.length) * 100;

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            <AccountTypeStep 
              userType={userType} 
              setUserType={setUserType}
              disabled={false}
            />
            <FinancialStep form={form} userType={userType} hasValidated={hasValidated} />
          </>
        );
      case 2:
        return (
          <>
            <PersonalInfoStep form={form} userType={userType} isFieldPrefilled={isFieldPrefilled} hasValidated={hasValidated} />
            <AddressStep form={form} userType={userType} isFieldPrefilled={isFieldPrefilled} hasValidated={hasValidated} />
          <IdentityStep
            form={form}
            userType={userType}
            onFileUpload={handleFileUpload}
              isFieldPrefilled={isFieldPrefilled}
              uploadedFiles={uploadedFiles}
              setUploadedFiles={setUploadedFiles}
              hasValidated={hasValidated}
            />
          </>
        );
      case 3:
        return (
          <>
            <ContactStep form={form} userType={userType} isFieldPrefilled={isFieldPrefilled} hasValidated={hasValidated} />
            {userType === "business" && (
              <BusinessPersonnelStep form={form} hasValidated={hasValidated} />
            )}
          <DocumentsStep
            form={form}
            userType={userType}
            onFileUpload={handleFileUpload}
            uploadedFiles={uploadedFiles}
            setUploadedFiles={setUploadedFiles}
              hasValidated={hasValidated}
          />
          </>
        );
      case 4:
        return (
          <ReviewStep
            form={form}
            userType={userType}
            uploadedFiles={uploadedFiles}
            agreedToTerms={agreedToTerms}
            setAgreedToTerms={setAgreedToTerms}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Card className="w-full max-w-3xl">
      <form onSubmit={form.handleSubmit(handleSubmit, handleFormError)}>
          {/* Header Section */}
          <CardHeader className="border-b pb-2 flex-shrink-0 px-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 blur-xl rounded-lg" />
                  <div className="relative p-1.5 bg-gradient-to-br from-primary to-primary/80 rounded-lg shadow-sm">
                    <Shield className="h-3.5 w-3.5 text-primary-foreground" />
          </div>
          </div>
                <div>
                  <CardTitle className="text-base font-semibold">
                    KYC Verification
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Step {currentStep} of {STEPS.length} • {Math.round(progress)}%
                  </CardDescription>
        </div>
      </div>

              {/* Progress Bar */}
              <div className="flex-1 sm:max-w-xs">
                <Progress value={progress} className="h-1" />
                </div>
              </div>
          </CardHeader>

          {/* Step Indicator - Compact */}
          <div className="px-4 pt-1.5 pb-1.5 border-b bg-muted/30 flex-shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto">
              {STEPS.map((step, index) => {
                  const isActive = currentStep === step.id;
                  const isCompleted = currentStep > step.id;
                  const IconComponent = step.icon;
                  // Dynamic title for step 2 based on user type
                  const stepTitle = step.id === 2 
                    ? (userType === "business" ? "Business Details" : "Personal Details")
                    : step.title;

                  return (
                  <button
                      key={step.id}
                    type="button"
                    onClick={() => {
                      if (isCompleted || isActive) {
                        setCurrentStep(step.id);
                      }
                    }}
                    disabled={!isCompleted && !isActive}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md transition-all flex-shrink-0 ${
                        isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                          : isCompleted
                          ? "bg-primary/10 text-primary dark:bg-primary/20 text-primary-foreground dark:text-primary-foreground"
                          : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                    } ${isCompleted || isActive ? "cursor-pointer hover:scale-105" : ""}`}
                      >
                        {isCompleted ? (
                      <CheckCircle className="h-3 w-3" />
                    ) : (
                      <IconComponent className="h-3 w-3" />
                    )}
                    <span className="text-xs font-medium hidden sm:inline">{stepTitle}</span>
                  </button>
                  );
                })}
              </div>
        </div>

        {/* Main Content */}
          <CardContent className="p-4">
            {/* Step Title */}
            <div className="flex items-center gap-2 mb-3">
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-lg" />
                <div className="relative p-1.5 bg-gradient-to-br from-primary to-primary/80 rounded-lg shadow-sm">
                    {(() => {
                      const IconComponent = STEPS[currentStep - 1].icon;
                      return (
                      <IconComponent className="h-3.5 w-3.5 text-primary-foreground" />
                      );
                    })()}
                  </div>
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold">
                      {currentStep === 2 
                        ? (userType === "business" ? "Business Details" : "Personal Details")
                        : STEPS[currentStep - 1].title}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                      {currentStep === 2
                        ? (userType === "business" ? "Business info, address, and identity" : "Personal info, address, and identity")
                        : STEPS[currentStep - 1].description}
                </p>
                  </div>
                </div>

            {/* Step Content */}
            <div className="space-y-3">
              {renderStepContent()}
            </div>
          </CardContent>

          {/* Navigation Footer */}
          <div className="border-t px-4 py-2 bg-muted/20 flex-shrink-0">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2 sm:gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={prevStep}
                    disabled={currentStep === 1}
                className="flex items-center justify-center gap-2 w-full sm:w-auto"
                size="sm"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>

              <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground justify-center">
                <Lock className="h-3.5 w-3.5" />
                    <span>Your data is encrypted and secure</span>
                  </div>

                  {currentStep < STEPS.length ? (
                    <Button
                      type="button"
                      onClick={nextStep}
                  className="flex items-center justify-center gap-2 w-full sm:w-auto bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg"
                  size="sm"
                    >
                  Continue
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={isLoading || !agreedToTerms}
                      onClick={(e) => {
                        console.log('[KYC Form] Submit button clicked', { 
                          isLoading, 
                          agreedToTerms,
                          formErrors: form.formState.errors,
                          formValues: form.getValues()
                        });
                        // Don't prevent default - let form submission happen
                      }}
                  className="flex items-center justify-center gap-2 w-full sm:w-auto bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg"
                  size="sm"
                    >
                      {isLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Submit Application
                          {!agreedToTerms && (
                            <span className="text-xs ml-1">(Agree to terms)</span>
                          )}
                        </>
                      )}
                    </Button>
                  )}
                </div>
        </div>
      </form>
    </Card>
  );
}

// Step Components with Clean Styling
function AccountTypeStep({
  userType,
  setUserType,
  disabled = false,
}: {
  userType: string;
  setUserType: (type: "individual" | "business") => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-4 sm:space-y-6 mb-6">
      {!disabled && (
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription className="text-xs">
            Account type is pre-selected based on your registration. You can change it if needed.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card
          className={`transition-all border ${
            disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:border-primary/50 hover:shadow-sm"
          } ${
            userType === "individual"
              ? "ring-1 ring-primary border-primary bg-primary/5"
              : "border-border"
          }`}
          onClick={disabled ? undefined : () => setUserType("individual")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div
                className={`relative flex-shrink-0 transition-all ${
                  userType === "individual" ? "scale-105" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                    userType === "individual"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <User className="h-5 w-5" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold">Standard Account</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Personal sGHS wallet
                </p>
              </div>
              {userType === "individual" && (
                <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card
          className={`transition-all border ${
            disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:border-primary/50 hover:shadow-sm"
          } ${
            userType === "business"
              ? "ring-1 ring-primary border-primary bg-primary/5"
              : "border-border"
          }`}
          onClick={disabled ? undefined : () => setUserType("business")}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div
                className={`relative flex-shrink-0 transition-all ${
                  userType === "business" ? "scale-105" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                    userType === "business"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Building2 className="h-5 w-5" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold">Business Account</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Corporate sGHS wallet
                </p>
              </div>
              {userType === "business" && (
                <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PersonalInfoStep({
  form,
  userType,
  isFieldPrefilled,
  hasValidated,
}: {
  form: UseFormReturn<KYCFormData>;
  userType: string;
  isFieldPrefilled: (fieldName: string) => boolean;
  hasValidated: boolean;
}) {
  // Helper to check if field is required but empty/invalid
  const isFieldMissing = (fieldName: string): boolean => {
    const value = form.watch(fieldName as any);
    const error = form.formState.errors[fieldName as keyof typeof form.formState.errors];
    const touched = form.formState.touchedFields[fieldName as keyof typeof form.formState.touchedFields];
    // Show red asterisk if field is empty and has been touched/validated or if there's an error
    return (!value || value === "") && (!!error || !!touched);
  };

  // Watch for "Other" selection in nationality
  const nationality = form.watch("nationality");
  const predefinedNationalities = ["Ghanaian", "Nigerian", "Kenyan", "South African"];
  const showNationalityOther = nationality === "Other" || (nationality && !predefinedNationalities.includes(nationality));
  const nationalityDisplayValue = nationality && predefinedNationalities.includes(nationality) ? nationality : (nationality ? "Other" : "");

  return (
    <div className="space-y-6 mb-6">
      {userType === "individual" ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <div className="space-y-2 flex flex-col min-w-0">
              <Label htmlFor="fullLegalName" className="whitespace-nowrap">
                Full Legal Name{" "}
                {isFieldMissing("fullLegalName") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("fullLegalName") && <span className="text-muted-foreground">*</span>}
              </Label>
              <Input
                id="fullLegalName"
                {...form.register("fullLegalName")}
                placeholder="Enter your full legal name"
                className={`w-full ${isFieldPrefilled("fullLegalName") ? "bg-muted/50" : ""}`}
              />
            </div>
            <div className="space-y-2 flex flex-col min-w-0">
              <Label htmlFor="dateOfBirth" className="whitespace-nowrap">
                Date of Birth{" "}
                {isFieldMissing("dateOfBirth") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("dateOfBirth") && <span className="text-muted-foreground">*</span>}
              </Label>
              <Input
                id="dateOfBirth"
                type="date"
                {...form.register("dateOfBirth")}
                className={`w-full ${isFieldPrefilled("dateOfBirth") ? "bg-muted/50" : ""}`}
              />
            </div>
            <div className="space-y-2 flex flex-col min-w-0">
              <Label htmlFor="nationality" className="whitespace-nowrap">
                Nationality{" "}
                {isFieldMissing("nationality") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("nationality") && <span className="text-muted-foreground">*</span>}
              </Label>
              <Select
                value={nationalityDisplayValue}
                onValueChange={(value) => {
                  if (value === "Other") {
                    form.setValue("nationality", "Other");
                  } else {
                    form.setValue("nationality", value);
                  }
                }}
              >
                <SelectTrigger className={`w-full ${isFieldPrefilled("nationality") ? "bg-muted/50" : ""}`}>
                  <SelectValue placeholder="Select nationality" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ghanaian">Ghanaian</SelectItem>
                  <SelectItem value="Nigerian">Nigerian</SelectItem>
                  <SelectItem value="Kenyan">Kenyan</SelectItem>
                  <SelectItem value="South African">South African</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Show textarea when "Other" is selected for nationality */}
          {showNationalityOther && (
            <div className="space-y-2">
              <Label>
                Please specify your nationality{" "}
                <span className="text-muted-foreground">*</span>
              </Label>
              <Textarea
                placeholder="Please enter your nationality"
                rows={3}
                value={nationality && nationality !== "Other" && !predefinedNationalities.includes(nationality) ? nationality : (nationality === "Other" ? "" : "")}
                onChange={(e) => {
                  form.setValue("nationality", e.target.value);
                }}
              />
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          <div className="space-y-2">
            <Label htmlFor="legalEntityName">
              Legal Entity Name{" "}
              {isFieldMissing("legalEntityName") && (
                <span className="text-red-500">*</span>
              )}
              {!isFieldMissing("legalEntityName") && <span className="text-muted-foreground">*</span>}
            </Label>
            <Input
              id="legalEntityName"
              {...form.register("legalEntityName")}
              placeholder="Enter legal entity name"
              className={isFieldPrefilled("legalEntityName") ? "bg-muted/50" : ""}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
            <div className="space-y-2 flex-1 min-w-0">
            <Label htmlFor="businessRegistrationNumber">
              Business Registration No.{" "}
              {isFieldMissing("businessRegistrationNumber") && (
                <span className="text-red-500">*</span>
              )}
              {!isFieldMissing("businessRegistrationNumber") && <span className="text-muted-foreground">*</span>}
            </Label>
            <Input
              id="businessRegistrationNumber"
              {...form.register("businessRegistrationNumber")}
              placeholder="Enter registration number"
              className={`w-full ${isFieldPrefilled("businessRegistrationNumber") ? "bg-muted/50" : ""}`}
            />
          </div>
            <div className="space-y-2 flex-1 min-w-0">
              <Label htmlFor="businessType">
                Business Type{" "}
                {isFieldMissing("businessType") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("businessType") && <span className="text-muted-foreground">*</span>}
              </Label>
            <Select
              value={form.watch("businessType")}
              onValueChange={(value) => form.setValue("businessType", value)}
            >
                <SelectTrigger className={`w-full ${isFieldPrefilled("businessType") ? "bg-muted/50" : ""}`}>
                <SelectValue placeholder="Select business type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SOLE_PROPRIETORSHIP">Sole Proprietorship</SelectItem>
                <SelectItem value="PARTNERSHIP">Partnership</SelectItem>
                <SelectItem value="LIMITED_LIABILITY">Limited Liability Company (Ltd)</SelectItem>
                <SelectItem value="PUBLIC_LIMITED_COMPANY">Public Limited Company (PLC)</SelectItem>
                <SelectItem value="BRANCH_OF_FOREIGN_COMPANY">Branch of Foreign Company</SelectItem>
                <SelectItem value="EXTERNAL_COMPANY">External Company</SelectItem>
                <SelectItem value="NGO">Non-Governmental Organization (NGO)</SelectItem>
                <SelectItem value="COOPERATIVE">Cooperative</SelectItem>
                <SelectItem value="TRUST">Trust</SelectItem>
                <SelectItem value="ASSOCIATION">Association</SelectItem>
              </SelectContent>
            </Select>
          </div>
            <div className="space-y-2 flex-1 min-w-0">
            <Label htmlFor="taxIdentificationNumber">
                Tax Identification No. (TIN){" "}
                {isFieldMissing("taxIdentificationNumber") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("taxIdentificationNumber") && <span className="text-muted-foreground">*</span>}
            </Label>
            <Input
              id="taxIdentificationNumber"
              {...form.register("taxIdentificationNumber")}
              placeholder="Enter TIN"
                className="w-full"
            />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddressStep({
  form,
  userType,
}: {
  form: UseFormReturn<KYCFormData>;
  userType: string;
  isFieldPrefilled: (fieldName: string) => boolean;
  hasValidated: boolean;
}) {
  // Helper to check if field is required but empty/invalid
  const isFieldMissing = (fieldName: string): boolean => {
    const value = form.watch(fieldName as any);
    const error = form.formState.errors[fieldName as keyof typeof form.formState.errors];
    const touched = form.formState.touchedFields[fieldName as keyof typeof form.formState.touchedFields];
    // Show red asterisk if field is empty and has been touched/validated or if there's an error
    return (!value || value === "") && (!!error || !!touched);
  };

  return (
    <div className="space-y-6 mb-6">
        <div className="space-y-2">
          <Label
            htmlFor={
              userType === "individual"
                ? "residentialAddress"
                : "registeredAddress"
            }
          >
            {userType === "individual"
              ? "Residential Address"
              : "Registered Address"}{" "}
            {isFieldMissing(userType === "individual" ? "residentialAddress" : "registeredAddress") && (
              <span className="text-red-500">*</span>
            )}
            {!isFieldMissing(userType === "individual" ? "residentialAddress" : "registeredAddress") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Textarea
            id={
              userType === "individual"
                ? "residentialAddress"
                : "registeredAddress"
            }
            {...form.register(
              userType === "individual"
                ? "residentialAddress"
                : "registeredAddress",
            )}
            placeholder={
              userType === "individual"
                ? "Enter your full residential address including city, region, and postal code"
                : "Enter the registered business address including city, region, and postal code"
            }
            rows={4}
          />
        </div>
        {userType === "business" && (
          <div className="space-y-2">
            <Label htmlFor="operationalAddress">Operational Address</Label>
            <Textarea
              id="operationalAddress"
              {...form.register("operationalAddress")}
              placeholder="Enter operational address (if different from registered)"
              rows={4}
            />
          </div>
        )}
    </div>
  );
}

function IdentityStep({
  form,
  userType,
  onFileUpload,
  isFieldPrefilled,
  uploadedFiles,
  setUploadedFiles,
  hasValidated,
}: {
  form: UseFormReturn<KYCFormData>;
  userType: string;
  onFileUpload: (field: string, file: File) => void;
  isFieldPrefilled: (fieldName: string) => boolean;
  uploadedFiles: Record<string, File>;
  setUploadedFiles: React.Dispatch<React.SetStateAction<Record<string, File>>>;
  hasValidated: boolean;
}) {
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  // Helper to check if field is required but empty/invalid
  const isFieldMissing = (fieldName: string): boolean => {
    const value = form.watch(fieldName as any);
    const error = form.formState.errors[fieldName as keyof typeof form.formState.errors];
    const touched = form.formState.touchedFields[fieldName as keyof typeof form.formState.touchedFields];
    // Show red asterisk if field is empty and (has error, has been touched, or validation has been attempted)
    return (!value || value === "") && (!!error || !!touched || hasValidated);
  };

  // Helper to check if document is missing
  const isDocumentMissing = (fieldName: string): boolean => {
    return !uploadedFiles[fieldName] && hasValidated;
  };

  // Helper to check if file is an image
  const isImageFile = (file: File): boolean => {
    return file.type.startsWith('image/');
  };

  // Handle file upload with preview
  const handleFileUploadWithPreview = (fieldName: string, file: File) => {
    onFileUpload(fieldName, file);
    if (isImageFile(file)) {
      const url = URL.createObjectURL(file);
      setPreviewUrls((prev) => {
        // Revoke old URL if exists
        if (prev[fieldName]) {
          URL.revokeObjectURL(prev[fieldName]);
        }
        return { ...prev, [fieldName]: url };
      });
    }
  };

  // Handle file removal
  const handleFileRemove = (fieldName: string) => {
    // Revoke preview URL if exists
    if (previewUrls[fieldName]) {
      URL.revokeObjectURL(previewUrls[fieldName]);
      setPreviewUrls((prev) => {
        const newUrls = { ...prev };
        delete newUrls[fieldName];
        return newUrls;
      });
    }
    // Remove file from uploaded files
    setUploadedFiles((prev) => {
      const newFiles = { ...prev };
      delete newFiles[fieldName];
      return newFiles;
    });
  };

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [previewUrls]);

  return (
    <div className="space-y-6 mb-6">
      {userType === "business" && (
        <Alert>
          <IdCard className="h-4 w-4" />
          <AlertDescription className="text-xs">
            <strong>Representative Information:</strong> Please provide ID details for the business representative (usually the first authorized signatory or director).
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
        <div className="space-y-2 flex-1 min-w-0">
          <Label htmlFor="idType">
            {userType === "business" ? "Representative ID Type" : "ID Type"}{" "}
            {isFieldMissing("idType") && (
              <span className="text-red-500">*</span>
            )}
            {!isFieldMissing("idType") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Select onValueChange={(value) => form.setValue("idType", value)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select ID type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="National ID">National ID</SelectItem>
              <SelectItem value="Passport">Passport</SelectItem>
              <SelectItem value="Driver's License">
                Driver&apos;s License
              </SelectItem>
              <SelectItem value="Voter's ID">Voter&apos;s ID</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 flex-1 min-w-0">
          <Label htmlFor="idNumber">
            {userType === "business" ? "Representative ID Number" : "ID Number"}{" "}
            {isFieldMissing("idNumber") && (
              <span className="text-red-500">*</span>
            )}
            {!isFieldMissing("idNumber") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Input
            id="idNumber"
            {...form.register("idNumber")}
            placeholder={
              userType === "individual"
                ? "Enter your ID number"
                : "Enter business representative ID number"
            }
            className="w-full"
          />
        </div>
        <div className="space-y-2 flex-1 min-w-0">
        <Label htmlFor="idExpiryDate">
          {userType === "business" ? "Representative ID Expiry Date" : "ID Expiry Date"}
        </Label>
        <Input
          id="idExpiryDate"
          type="date"
          {...form.register("idExpiryDate")}
            className="w-full"
          />
        </div>
      </div>

      {/* ID Document Uploads - Only for Individual Accounts */}
      {userType === "individual" && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="space-y-2">
          <Label>
            ID Document Front{" "}
            {isDocumentMissing("idDocumentFront") && (
              <span className="text-red-500">*</span>
            )}
            {!isDocumentMissing("idDocumentFront") && <span className="text-muted-foreground">*</span>}
          </Label>
          {uploadedFiles.idDocumentFront ? (
            <div className="border-2 border-border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium truncate">{uploadedFiles.idDocumentFront.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  {isImageFile(uploadedFiles.idDocumentFront) && previewUrls.idDocumentFront && (
                    <a
                      href={previewUrls.idDocumentFront}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                      title="View image"
                    >
                      <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleFileRemove("idDocumentFront")}
                    className="p-1.5 hover:bg-muted rounded transition-colors"
                    title="Remove file"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              {isImageFile(uploadedFiles.idDocumentFront) && previewUrls.idDocumentFront && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border">
                  <img
                    src={previewUrls.idDocumentFront}
                    alt="ID Document Front preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("idDocumentFront", file);
                }}
                className="text-xs"
              />
            </div>
          ) : (
            <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer">
              <IdCard className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-2">
              Upload clear photo of ID front
            </p>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("idDocumentFront", file);
              }}
                className="text-xs"
            />
          </div>
          )}
        </div>
        <div className="space-y-2">
          <Label>
            ID Document Back{" "}
            {isDocumentMissing("idDocumentBack") && (
              <span className="text-red-500">*</span>
            )}
            {!isDocumentMissing("idDocumentBack") && <span className="text-muted-foreground">*</span>}
          </Label>
          {uploadedFiles.idDocumentBack ? (
            <div className="border-2 border-border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium truncate">{uploadedFiles.idDocumentBack.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  {isImageFile(uploadedFiles.idDocumentBack) && previewUrls.idDocumentBack && (
                    <a
                      href={previewUrls.idDocumentBack}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                      title="View image"
                    >
                      <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleFileRemove("idDocumentBack")}
                    className="p-1.5 hover:bg-muted rounded transition-colors"
                    title="Remove file"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              {isImageFile(uploadedFiles.idDocumentBack) && previewUrls.idDocumentBack && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border">
                  <img
                    src={previewUrls.idDocumentBack}
                    alt="ID Document Back preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("idDocumentBack", file);
                }}
                className="text-xs"
              />
            </div>
          ) : (
            <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer">
              <IdCard className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-2">
              Upload clear photo of ID back
            </p>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("idDocumentBack", file);
              }}
                className="text-xs"
            />
          </div>
          )}
        </div>
        <div className="space-y-2">
          <Label>
            Selfie Verification{" "}
            {isDocumentMissing("selfieVerification") && (
              <span className="text-red-500">*</span>
            )}
            {!isDocumentMissing("selfieVerification") && <span className="text-muted-foreground">*</span>}
          </Label>
          {uploadedFiles.selfieVerification ? (
            <div className="border-2 border-border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium truncate">{uploadedFiles.selfieVerification.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  {isImageFile(uploadedFiles.selfieVerification) && previewUrls.selfieVerification && (
                    <a
                      href={previewUrls.selfieVerification}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                      title="View image"
                    >
                      <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleFileRemove("selfieVerification")}
                    className="p-1.5 hover:bg-muted rounded transition-colors"
                    title="Remove file"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              {isImageFile(uploadedFiles.selfieVerification) && previewUrls.selfieVerification && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border">
                  <img
                    src={previewUrls.selfieVerification}
                    alt="Selfie preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("selfieVerification", file);
                }}
                className="text-xs"
              />
            </div>
          ) : (
            <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer">
              <Camera className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-2">
              Upload selfie matching your ID
            </p>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("selfieVerification", file);
              }}
                className="text-xs"
            />
          </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

function ContactStep({
  form,
  userType,
  isFieldPrefilled,
  hasValidated,
}: {
  form: UseFormReturn<KYCFormData>;
  userType: string;
  isFieldPrefilled: (fieldName: string) => boolean;
  hasValidated: boolean;
}) {
  const emailField = userType === "individual" ? "emailAddress" : "contactEmail";
  const phoneField = userType === "individual" ? "phoneNumber" : "contactPhoneNumber";

  // Helper to check if field is required but empty/invalid
  const isFieldMissing = (fieldName: string): boolean => {
    const value = form.watch(fieldName as any);
    const error = form.formState.errors[fieldName as keyof typeof form.formState.errors];
    const touched = form.formState.touchedFields[fieldName as keyof typeof form.formState.touchedFields];
    // Show red asterisk if field is empty and has been touched/validated or if there's an error
    return (!value || value === "") && (!!error || !!touched);
  };

  return (
    <div className="space-y-6 mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="space-y-2">
          <Label htmlFor={emailField}>
            Email Address{" "}
            {isFieldMissing(emailField) && (
              <span className="text-red-500">*</span>
            )}
            {!isFieldMissing(emailField) && <span className="text-muted-foreground">*</span>}
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id={emailField}
              type="email"
              {...form.register(emailField as any)}
              placeholder={
                userType === "individual"
                  ? "Enter your email address"
                  : "Enter business contact email address"
              }
              className={`pl-10 ${isFieldPrefilled(emailField) ? "bg-muted/50" : ""}`}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={phoneField}>
            Phone Number{" "}
            {isFieldMissing(phoneField) && (
              <span className="text-red-500">*</span>
            )}
            {!isFieldMissing(phoneField) && <span className="text-muted-foreground">*</span>}
          </Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id={phoneField}
              type="tel"
              {...form.register(phoneField as any)}
              placeholder={
                userType === "individual"
                  ? "Enter your phone number"
                  : "Enter business contact phone number"
              }
              className={`pl-10 ${isFieldPrefilled(phoneField) ? "bg-muted/50" : ""}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function FinancialStep({
  form,
  userType,
  hasValidated,
}: {
  form: UseFormReturn<KYCFormData>;
  userType: string;
  hasValidated: boolean;
}) {
  // Helper to check if field is required but empty/invalid
  const isFieldMissing = (fieldName: string): boolean => {
    const value = form.watch(fieldName as any);
    const error = form.formState.errors[fieldName as keyof typeof form.formState.errors];
    const touched = form.formState.touchedFields[fieldName as keyof typeof form.formState.touchedFields];
    // Show red asterisk if field is empty and has been touched/validated or if there's an error
    return (!value || value === "") && (!!error || !!touched);
  };

  // Watch for "Other" selections
  const occupation = form.watch("occupation");
  const sourceOfFunds = form.watch("sourceOfFunds");
  
  // Check if value is "Other" or doesn't match predefined options
  const predefinedOccupations = ["Employed", "Self-employed", "Student", "Retired", "Unemployed"];
  const predefinedSources = ["Salary", "Business Income", "Investment Returns", "Inheritance", "Gift"];
  
  const showOccupationOther = occupation === "Other" || (occupation && !predefinedOccupations.includes(occupation));
  const showSourceOfFundsOther = sourceOfFunds === "Other" || (sourceOfFunds && !predefinedSources.includes(sourceOfFunds));
  
  // Get display value for selects (show "Other" if value doesn't match predefined options)
  const occupationDisplayValue = occupation && predefinedOccupations.includes(occupation) ? occupation : (occupation ? "Other" : "");
  const sourceOfFundsDisplayValue = sourceOfFunds && predefinedSources.includes(sourceOfFunds) ? sourceOfFunds : (sourceOfFunds ? "Other" : "");

  return (
    <div className="space-y-6">
      {userType === "individual" ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <div className="space-y-2 flex flex-col min-w-0">
              <Label htmlFor="occupation" className="whitespace-nowrap">
                Employment Status{" "}
                {isFieldMissing("occupation") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("occupation") && <span className="text-muted-foreground">*</span>}
              </Label>
              <Select
                value={occupationDisplayValue}
                onValueChange={(value) => {
                  if (value === "Other") {
                    form.setValue("occupation", "Other");
                  } else {
                    form.setValue("occupation", value);
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select occupation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Employed">Employed</SelectItem>
                  <SelectItem value="Self-employed">Self-employed</SelectItem>
                  <SelectItem value="Student">Student</SelectItem>
                  <SelectItem value="Retired">Retired</SelectItem>
                  <SelectItem value="Unemployed">Unemployed</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 flex flex-col min-w-0">
              <Label htmlFor="gender" className="whitespace-nowrap">
                Gender{" "}
                {isFieldMissing("gender") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("gender") && <span className="text-muted-foreground">*</span>}
              </Label>
              <Select 
                value={form.watch("gender")}
                onValueChange={(value) => form.setValue("gender", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 flex flex-col min-w-0">
              <Label htmlFor="sourceOfFunds" className="whitespace-nowrap">
                Source of Funds{" "}
                {isFieldMissing("sourceOfFunds") && (
                  <span className="text-red-500">*</span>
                )}
                {!isFieldMissing("sourceOfFunds") && <span className="text-muted-foreground">*</span>}
              </Label>
              <Select
                value={sourceOfFundsDisplayValue}
                onValueChange={(value) => {
                  if (value === "Other") {
                    form.setValue("sourceOfFunds", "Other");
                  } else {
                    form.setValue("sourceOfFunds", value);
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select source of funds" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Salary">Salary</SelectItem>
                  <SelectItem value="Business Income">Business Income</SelectItem>
                  <SelectItem value="Investment Returns">
                    Investment Returns
                  </SelectItem>
                  <SelectItem value="Inheritance">Inheritance</SelectItem>
                  <SelectItem value="Gift">Gift</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Show textarea when "Other" is selected for occupation or sourceOfFunds */}
          {(showOccupationOther || showSourceOfFundsOther) && (
            <div className="space-y-2">
              {showOccupationOther && showSourceOfFundsOther ? (
                <>
                  <div className="space-y-2">
                    <Label>
                      Please specify your occupation{" "}
                      <span className="text-muted-foreground">*</span>
                    </Label>
                    <Textarea
                      placeholder="Please describe your occupation"
                      rows={3}
                      value={occupation && occupation !== "Other" && !predefinedOccupations.includes(occupation) ? occupation : (occupation === "Other" ? "" : "")}
                      onChange={(e) => {
                        form.setValue("occupation", e.target.value);
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      Please specify your source of funds{" "}
                      <span className="text-muted-foreground">*</span>
                    </Label>
                    <Textarea
                      placeholder="Please describe your source of funds"
                      rows={3}
                      value={sourceOfFunds && sourceOfFunds !== "Other" && !predefinedSources.includes(sourceOfFunds) ? sourceOfFunds : (sourceOfFunds === "Other" ? "" : "")}
                      onChange={(e) => {
                        form.setValue("sourceOfFunds", e.target.value);
                      }}
                    />
                  </div>
                </>
              ) : showOccupationOther ? (
                <div className="space-y-2">
                  <Label>
                    Please specify your occupation{" "}
                    <span className="text-muted-foreground">*</span>
                  </Label>
                  <Textarea
                    placeholder="Please describe your occupation"
                    rows={3}
                    value={occupation === "Other" ? "" : (occupation || "")}
                    onChange={(e) => {
                      form.setValue("occupation", e.target.value);
                    }}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>
                    Please specify your source of funds{" "}
                    <span className="text-muted-foreground">*</span>
                  </Label>
                  <Textarea
                    placeholder="Please describe your source of funds"
                    rows={3}
                    value={sourceOfFunds === "Other" ? "" : (sourceOfFunds || "")}
                    onChange={(e) => {
                      form.setValue("sourceOfFunds", e.target.value);
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="sourceOfFunds">
            Source of Funds{" "}
            {isFieldMissing("sourceOfFunds") && (
              <span className="text-red-500">*</span>
            )}
            {!isFieldMissing("sourceOfFunds") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Textarea
            id="sourceOfFunds"
            {...form.register("sourceOfFunds")}
            placeholder="Describe the source of funds for your business operations (e.g., revenue from sales, investments, loans, etc.)"
            rows={4}
          />
        </div>
      )}
    </div>
  );
}

function DocumentsStep({
  form,
  userType,
  onFileUpload,
  uploadedFiles,
  setUploadedFiles,
  hasValidated,
}: {
  form: UseFormReturn<KYCFormData>;
  userType: string;
  onFileUpload: (field: string, file: File) => void;
  uploadedFiles: Record<string, File>;
  setUploadedFiles: React.Dispatch<React.SetStateAction<Record<string, File>>>;
  hasValidated: boolean;
}) {
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  // Helper to check if document is missing
  const isDocumentMissing = (fieldName: string): boolean => {
    return !uploadedFiles[fieldName] && hasValidated;
  };

  // Helper to check if file is an image
  const isImageFile = (file: File): boolean => {
    return file.type.startsWith('image/');
  };

  // Handle file upload with preview
  const handleFileUploadWithPreview = (fieldName: string, file: File) => {
    onFileUpload(fieldName, file);
    if (isImageFile(file)) {
      const url = URL.createObjectURL(file);
      setPreviewUrls((prev) => {
        // Revoke old URL if exists
        if (prev[fieldName]) {
          URL.revokeObjectURL(prev[fieldName]);
        }
        return { ...prev, [fieldName]: url };
      });
    }
  };

  // Handle file removal
  const handleFileRemove = (fieldName: string) => {
    // Revoke preview URL if exists
    if (previewUrls[fieldName]) {
      URL.revokeObjectURL(previewUrls[fieldName]);
      setPreviewUrls((prev) => {
        const newUrls = { ...prev };
        delete newUrls[fieldName];
        return newUrls;
      });
    }
    // Remove file from uploaded files
    setUploadedFiles((prev) => {
      const newFiles = { ...prev };
      delete newFiles[fieldName];
      return newFiles;
    });
  };

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [previewUrls]);

  return (
    <div className="space-y-6">
      <Alert>
        <FileText className="h-4 w-4" />
        <AlertDescription className="text-xs">
          <strong>Security Notice:</strong> All documents are encrypted and
          stored securely. Supported formats: JPG, PNG, PDF (Max 10MB each)
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="space-y-2 flex flex-col">
          <Label>Proof of Business Address *</Label>
          {uploadedFiles.proofOfAddress ? (
            <div className="border-2 border-border rounded-lg p-4 space-y-3 flex-1 flex flex-col min-h-[180px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium truncate">{uploadedFiles.proofOfAddress.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  {isImageFile(uploadedFiles.proofOfAddress) && previewUrls.proofOfAddress && (
                    <a
                      href={previewUrls.proofOfAddress}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                      title="View image"
                    >
                      <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleFileRemove("proofOfAddress")}
                    className="p-1.5 hover:bg-muted rounded transition-colors"
                    title="Remove file"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              {isImageFile(uploadedFiles.proofOfAddress) && previewUrls.proofOfAddress && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border flex-1">
                  <img
                    src={previewUrls.proofOfAddress}
                    alt="Proof of Address preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("proofOfAddress", file);
                }}
                className="text-xs"
              />
            </div>
          ) : (
            <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer flex-1 flex flex-col justify-center items-center min-h-[180px]">
              <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-2">
                Upload utility bill, bank statement, or tenancy agreement (not older than 3 months)
            </p>
            <Input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                  if (file) handleFileUploadWithPreview("proofOfAddress", file);
              }}
                className="text-xs"
            />
              </div>
            )}
        </div>

        {userType === "business" && (
          <div className="space-y-2 flex flex-col">
            <Label>Certificate of Incorporation *</Label>
            {uploadedFiles.certificateOfIncorporation ? (
              <div className="border-2 border-border rounded-lg p-4 space-y-3 flex-1 flex flex-col min-h-[180px]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-xs font-medium truncate">{uploadedFiles.certificateOfIncorporation.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {isImageFile(uploadedFiles.certificateOfIncorporation) && previewUrls.certificateOfIncorporation && (
                      <a
                        href={previewUrls.certificateOfIncorporation}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 hover:bg-muted rounded transition-colors"
                        title="View image"
                      >
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleFileRemove("certificateOfIncorporation")}
                      className="p-1.5 hover:bg-muted rounded transition-colors"
                      title="Remove file"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </button>
                  </div>
                </div>
                {isImageFile(uploadedFiles.certificateOfIncorporation) && previewUrls.certificateOfIncorporation && (
                  <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border flex-1">
                    <img
                      src={previewUrls.certificateOfIncorporation}
                      alt="Certificate of Incorporation preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <Input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUploadWithPreview("certificateOfIncorporation", file);
                  }}
                  className="text-xs"
                />
              </div>
            ) : (
              <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-primary/50 transition-colors cursor-pointer flex-1 flex flex-col justify-center items-center min-h-[180px]">
                <FileText className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                <p className="text-xs text-muted-foreground mb-2">
                  Upload certificate. This is usually issued by the Office of the Registrar Companies (ORC) or similar authority.
              </p>
              <Input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                    if (file) handleFileUploadWithPreview("certificateOfIncorporation", file);
                }}
                  className="text-xs"
              />
                </div>
              )}
            </div>
        )}
          </div>
    </div>
  );
}

function BusinessPersonnelStep({
  form,
  hasValidated,
}: {
  form: UseFormReturn<KYCFormData>;
  hasValidated: boolean;
}) {
  const directors = form.watch("directors") || [];
  const shareholders = form.watch("shareholders") || [];
  const authorizedSignatories = form.watch("authorizedSignatories") || [];

  // Helper to check if array is empty
  const isArrayMissing = (fieldName: string): boolean => {
    const value = form.watch(fieldName as any);
    return (!value || (Array.isArray(value) && value.length === 0)) && hasValidated;
  };

  // Add/Remove handlers for directors
  const addDirector = () => {
    const current = form.getValues("directors") || [];
    form.setValue("directors", [...current, { fullName: "", nationality: "", idType: "", idNumber: "", position: "" }]);
  };

  const removeDirector = (index: number) => {
    const current = form.getValues("directors") || [];
    form.setValue("directors", current.filter((_, i) => i !== index));
  };

  const updateDirector = (index: number, field: string, value: string) => {
    const current = form.getValues("directors") || [];
    const updated = [...current];
    updated[index] = { ...updated[index], [field]: value };
    form.setValue("directors", updated);
  };

  // Add/Remove handlers for shareholders
  const addShareholder = () => {
    const current = form.getValues("shareholders") || [];
    form.setValue("shareholders", [...current, { fullName: "", ownershipPercentage: 0, shareholderType: "Individual" }]);
  };

  const removeShareholder = (index: number) => {
    const current = form.getValues("shareholders") || [];
    form.setValue("shareholders", current.filter((_, i) => i !== index));
  };

  const updateShareholder = (index: number, field: string, value: string | number) => {
    const current = form.getValues("shareholders") || [];
    const updated = [...current];
    updated[index] = { ...updated[index], [field]: value };
    form.setValue("shareholders", updated);
  };

  // Add/Remove handlers for authorized signatories
  const addAuthorizedSignatory = () => {
    const current = form.getValues("authorizedSignatories") || [];
    form.setValue("authorizedSignatories", [...current, { fullName: "", position: "", idType: "", idNumber: "" }]);
  };

  const removeAuthorizedSignatory = (index: number) => {
    const current = form.getValues("authorizedSignatories") || [];
    form.setValue("authorizedSignatories", current.filter((_, i) => i !== index));
  };

  const updateAuthorizedSignatory = (index: number, field: string, value: string) => {
    const current = form.getValues("authorizedSignatories") || [];
    const updated = [...current];
    updated[index] = { ...updated[index], [field]: value };
    form.setValue("authorizedSignatories", updated);
  };

  return (
    <div className="space-y-6 mb-6">
      <Alert>
        <Users className="h-4 w-4" />
        <AlertDescription className="text-xs">
          Please provide details for all directors, shareholders, and authorized signatories. You can add multiple entries for each category.
        </AlertDescription>
      </Alert>

      {/* Directors */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>
            Directors{" "}
            {isArrayMissing("directors") && <span className="text-red-500">*</span>}
            {!isArrayMissing("directors") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Button type="button" variant="outline" size="sm" onClick={addDirector} className="w-[150px]">
            <Plus className="h-3 w-3 mr-1" />
            Add Director
          </Button>
        </div>
        {directors.map((director, index) => (
          <Card key={index} className="p-4">
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Director {index + 1}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => removeDirector(index)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`director-${index}-fullName`}>Full Name *</Label>
                  <Input
                    id={`director-${index}-fullName`}
                    value={director.fullName || ""}
                    onChange={(e) => updateDirector(index, "fullName", e.target.value)}
                    placeholder="Enter full name"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`director-${index}-nationality`}>Nationality *</Label>
                  <Select
                    value={director.nationality || ""}
                    onValueChange={(value) => updateDirector(index, "nationality", value)}
                  >
                    <SelectTrigger id={`director-${index}-nationality`} className="w-full">
                      <SelectValue placeholder="Select nationality" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ghana">Ghana</SelectItem>
                      <SelectItem value="Nigeria">Nigeria</SelectItem>
                      <SelectItem value="USA">USA</SelectItem>
                      <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                      <SelectItem value="Kenya">Kenya</SelectItem>
                      <SelectItem value="South Africa">South Africa</SelectItem>
                      <SelectItem value="Togo">Togo</SelectItem>
                      <SelectItem value="Ivory Coast">Ivory Coast</SelectItem>
                      <SelectItem value="Burkina Faso">Burkina Faso</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`director-${index}-idType`}>ID Type *</Label>
                  <Select
                    value={director.idType || ""}
                    onValueChange={(value) => updateDirector(index, "idType", value)}
                  >
                    <SelectTrigger id={`director-${index}-idType`} className="w-full">
                      <SelectValue placeholder="Select ID type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="National ID">National ID</SelectItem>
                      <SelectItem value="Passport">Passport</SelectItem>
                      <SelectItem value="Driver's License">
                        Driver&apos;s License
                      </SelectItem>
                      <SelectItem value="Voter's ID">Voter&apos;s ID</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`director-${index}-idNumber`}>ID Number *</Label>
                  <Input
                    id={`director-${index}-idNumber`}
                    value={director.idNumber || ""}
                    onChange={(e) => updateDirector(index, "idNumber", e.target.value)}
                    placeholder="Enter ID number"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`director-${index}-position`}>Position *</Label>
                  <Input
                    id={`director-${index}-position`}
                    value={director.position || ""}
                    onChange={(e) => updateDirector(index, "position", e.target.value)}
                    placeholder="e.g., Managing Director"
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </Card>
        ))}
        {directors.length === 0 && (
          <p className="text-xs text-muted-foreground">Click "Add Director" to add at least one director</p>
        )}
      </div>

      {/* Shareholders */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>
            Shareholders{" "}
            {isArrayMissing("shareholders") && <span className="text-red-500">*</span>}
            {!isArrayMissing("shareholders") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Button type="button" variant="outline" size="sm" onClick={addShareholder} className="w-[150px]">
            <Plus className="h-3 w-3 mr-1" />
            Add Shareholder
          </Button>
        </div>
        {shareholders.map((shareholder, index) => (
          <Card key={index} className="p-4">
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Shareholder {index + 1}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => removeShareholder(index)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor={`shareholder-${index}-fullName`}>Full Name *</Label>
                <Input
                  id={`shareholder-${index}-fullName`}
                  value={shareholder.fullName || ""}
                  onChange={(e) => updateShareholder(index, "fullName", e.target.value)}
                  placeholder="Enter full name"
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`shareholder-${index}-ownershipPercentage`}>Ownership % *</Label>
                  <Input
                    id={`shareholder-${index}-ownershipPercentage`}
                    type="number"
                    min="0"
                    max="100"
                    value={shareholder.ownershipPercentage || ""}
                    onChange={(e) => updateShareholder(index, "ownershipPercentage", parseFloat(e.target.value) || 0)}
                    placeholder="0-100"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`shareholder-${index}-shareholderType`}>Type *</Label>
                  <Select
                    value={shareholder.shareholderType || "Individual"}
                    onValueChange={(value) => updateShareholder(index, "shareholderType", value)}
                  >
                    <SelectTrigger id={`shareholder-${index}-shareholderType`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Individual">Individual</SelectItem>
                      <SelectItem value="Corporate">Corporate</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </Card>
        ))}
        {shareholders.length === 0 && (
          <p className="text-xs text-muted-foreground">Click "Add Shareholder" to add at least one shareholder</p>
        )}
      </div>

      {/* Authorized Signatories */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>
            Authorized Signatories{" "}
            {isArrayMissing("authorizedSignatories") && <span className="text-red-500">*</span>}
            {!isArrayMissing("authorizedSignatories") && <span className="text-muted-foreground">*</span>}
          </Label>
          <Button type="button" variant="outline" size="sm" onClick={addAuthorizedSignatory} className="w-[150px]">
            <Plus className="h-3 w-3 mr-1" />
            Add Signatory
          </Button>
        </div>
        {authorizedSignatories.map((signatory, index) => (
          <Card key={index} className="p-4">
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Signatory {index + 1}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => removeAuthorizedSignatory(index)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`signatory-${index}-fullName`}>Full Name *</Label>
                  <Input
                    id={`signatory-${index}-fullName`}
                    value={signatory.fullName || ""}
                    onChange={(e) => updateAuthorizedSignatory(index, "fullName", e.target.value)}
                    placeholder="Enter full name"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`signatory-${index}-position`}>Position *</Label>
                  <Input
                    id={`signatory-${index}-position`}
                    value={signatory.position || ""}
                    onChange={(e) => updateAuthorizedSignatory(index, "position", e.target.value)}
                    placeholder="Enter position"
                    className="w-full"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`signatory-${index}-idType`}>ID Type *</Label>
                  <Select
                    value={signatory.idType || ""}
                    onValueChange={(value) => updateAuthorizedSignatory(index, "idType", value)}
                  >
                    <SelectTrigger id={`signatory-${index}-idType`} className="w-full">
                      <SelectValue placeholder="Select ID type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="National ID">National ID</SelectItem>
                      <SelectItem value="Passport">Passport</SelectItem>
                      <SelectItem value="Driver's License">
                        Driver&apos;s License
                      </SelectItem>
                      <SelectItem value="Voter's ID">Voter&apos;s ID</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`signatory-${index}-idNumber`}>ID Number *</Label>
                  <Input
                    id={`signatory-${index}-idNumber`}
                    value={signatory.idNumber || ""}
                    onChange={(e) => updateAuthorizedSignatory(index, "idNumber", e.target.value)}
                    placeholder="Enter ID number"
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </Card>
        ))}
        {authorizedSignatories.length === 0 && (
          <p className="text-xs text-muted-foreground">Click "Add Signatory" to add at least one authorized signatory</p>
        )}
      </div>
    </div>
  );
}

function ReviewStep({
  form,
  userType,
  uploadedFiles,
  agreedToTerms,
  setAgreedToTerms,
}: {
  form: any;
  userType: string;
  uploadedFiles: Record<string, File>;
  agreedToTerms: boolean;
  setAgreedToTerms: (agreed: boolean) => void;
}) {
  const formData = form.getValues();

  return (
    <div className="space-y-6">
      <Alert>
        <CheckCircle className="h-4 w-4" />
        <AlertDescription className="text-xs">
          <strong>Ready to Submit:</strong> All required information has been
          provided. Review the details below before submitting your KYC
          application.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <User className="h-4 w-4" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div>
              <span className="font-medium">Name:</span>{" "}
              <span className="text-muted-foreground">
                {userType === "individual"
                  ? formData.fullLegalName
                  : formData.legalEntityName}
              </span>
            </div>
            {userType === "individual" && (
              <>
                <div>
                  <span className="font-medium">Date of Birth:</span>{" "}
                  <span className="text-muted-foreground">
                    {formData.dateOfBirth}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Nationality:</span>{" "}
                  <span className="text-muted-foreground">
                    {formData.nationality}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Gender:</span>{" "}
                  <span className="text-muted-foreground">
                    {formData.gender}
                  </span>
                </div>
              </>
            )}
            {userType === "business" && (
              <>
                <div>
                  <span className="font-medium">Registration Number:</span>{" "}
                  <span className="text-muted-foreground">
                    {formData.businessRegistrationNumber}
                  </span>
                </div>
                <div>
                  <span className="font-medium">Business Type:</span>{" "}
                  <span className="text-muted-foreground">
                    {formData.businessType}
                  </span>
                </div>
                <div>
                  <span className="font-medium">TIN:</span>{" "}
                  <span className="text-muted-foreground">
                    {formData.taxIdentificationNumber}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div>
              <span className="font-medium">Email:</span>{" "}
              <span className="text-muted-foreground">
                {userType === "individual"
                  ? formData.emailAddress
                  : formData.contactEmail}
              </span>
            </div>
            <div>
              <span className="font-medium">Phone:</span>{" "}
              <span className="text-muted-foreground">
                {userType === "individual"
                  ? formData.phoneNumber
                  : formData.contactPhoneNumber}
              </span>
            </div>
            <div>
              <span className="font-medium">Address:</span>{" "}
              <span className="text-muted-foreground">
                {userType === "individual"
                  ? formData.residentialAddress
                  : formData.registeredAddress}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Business Personnel Information (only for business accounts) */}
      {userType === "business" && (
      <Card>
        <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Business Personnel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {/* Directors */}
            {formData.directors && formData.directors.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Directors ({formData.directors.length})</h4>
                <div className="space-y-2">
                  {formData.directors.map((director: any, index: number) => (
                    <div key={index} className="p-2 bg-muted rounded text-xs">
                      <div><span className="font-medium">Name:</span> {director.fullName}</div>
                      <div><span className="font-medium">Nationality:</span> {director.nationality}</div>
                      <div><span className="font-medium">ID Type:</span> {director.idType}</div>
                      <div><span className="font-medium">ID Number:</span> {director.idNumber}</div>
                      <div><span className="font-medium">Position:</span> {director.position}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shareholders */}
            {formData.shareholders && formData.shareholders.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Shareholders ({formData.shareholders.length})</h4>
                <div className="space-y-2">
                  {formData.shareholders.map((shareholder: any, index: number) => (
                    <div key={index} className="p-2 bg-muted rounded text-xs">
                      <div><span className="font-medium">Name:</span> {shareholder.fullName}</div>
                      <div><span className="font-medium">Ownership:</span> {shareholder.ownershipPercentage}%</div>
                      <div><span className="font-medium">Type:</span> {shareholder.shareholderType}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Authorized Signatories */}
            {formData.authorizedSignatories && formData.authorizedSignatories.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Authorized Signatories ({formData.authorizedSignatories.length})</h4>
                <div className="space-y-2">
                  {formData.authorizedSignatories.map((signatory: any, index: number) => (
                    <div key={index} className="p-2 bg-muted rounded text-xs">
                      <div><span className="font-medium">Name:</span> {signatory.fullName}</div>
                      <div><span className="font-medium">Position:</span> {signatory.position}</div>
                      <div><span className="font-medium">ID Type:</span> {signatory.idType}</div>
                      <div><span className="font-medium">ID Number:</span> {signatory.idNumber}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Uploaded Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Object.entries(uploadedFiles).map(([field, file]) => {
              // Format field names to readable format
              const formatFieldName = (fieldName: string): string => {
                // Convert camelCase to spaced words
                const spaced = fieldName.replace(/([A-Z])/g, " $1").trim();
                // Capitalize first letter of each word
                const capitalized = spaced
                  .split(" ")
                  .map((word) => {
                    // Special case: "Id" should be "ID"
                    if (word.toLowerCase() === "id") {
                      return "ID";
                    }
                    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
                  })
                  .join(" ");
                
                // Special cases
                if (fieldName === "proofOfAddress") {
                  return "Proof of Business Address";
                }
                
                return capitalized;
              };

              return (
                <div key={field} className="flex items-center gap-2 text-xs">
                  <CheckCircle className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
                <span className="font-medium">
                    {formatFieldName(field)}:
                </span>
                  <span className="text-muted-foreground truncate">{file.name}</span>
              </div>
              );
            })}
            {Object.keys(uploadedFiles).length === 0 && (
              <p className="text-xs text-muted-foreground">
                No documents uploaded
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="terms"
              checked={agreedToTerms}
              onCheckedChange={setAgreedToTerms}
              className="mt-0.5"
            />
            <div className="grid gap-1.5 leading-none flex-1">
              <label
                htmlFor="terms"
                className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                I agree to the terms and conditions
              </label>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                By submitting this KYC application, I confirm that all
                information provided is accurate and I agree to sGHS&apos;s
                terms of service and privacy policy. I understand that this
                information will be used for compliance verification purposes.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, Building2, FileText, User, Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useSubmitKyc } from "@/hooks/use-kyc";
import type { User as UserType } from "@/lib/api/auth";
import { Step1AccountFinancial } from "./step-1-account-financial";
import { Step2BusinessInformation } from "./step-2-business-information";
import { Step3RepresentativeInformation } from "./step-3-representative-information";
import { Step3ContactDocuments } from "./step-3-contact-documents";
import { Step4Review } from "./step-4-review";
import { DocumentUploads } from "./document-uploads";
import { BusinessPersonnel } from "./business-personnel";

const STEPS = [
  { id: 1, title: "Account & Financial", description: "Account type and financial information", icon: Building2 },
  { id: 2, title: "Business Information", description: "Business details and addresses", icon: FileText },
  { id: 3, title: "Representative Information", description: "Business representative details", icon: User },
  { id: 4, title: "Contact & Documents", description: "Contact information and document uploads", icon: User },
  { id: 5, title: "Review", description: "Review & submit", icon: Shield },
];

export interface KYCFormData {
  // Step 1
  userType: "individual" | "business";
  sourceOfFunds: string;
  
  // Step 2 - Business Details
  businessProfileId?: string;
  legalEntityName: string;
  businessRegistrationNumber: string;
  businessType: string;
  taxIdentificationNumber: string;
  registeredAddress: string;
  operationalAddress?: string;
  representativeName: string;
  representativePosition: string;
  representativeIdType: string;
  representativeIdNumber: string;
  representativeDateOfBirth?: string;
  
  // Step 3 - Contact & Documents
  contactEmail: string;
  contactPhoneNumber: string;
  directors: Array<{
    name: string;
    nationality: string;
    idType: string;
    idNumber: string;
    position?: string;
  }>;
  shareholders: Array<{
    name: string;
    ownership: string;
    type: string;
  }>;
  authorizedSignatories: Array<{
    name: string;
    position: string;
    idType: string;
    idNumber: string;
  }>;
  proofOfAddress?: File;
  certificateOfIncorporation?: File;
  
  // Step 4
  termsAccepted: boolean;
}

interface KYCFormClientProps {
  initialUser: UserType;
}

export function KYCFormClient({ initialUser }: KYCFormClientProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submitKycMutation = useSubmitKyc();

  // Initialize form data with user's account type and pre-filled data from /auth/me
  const [formData, setFormData] = useState<KYCFormData>(() => {
    // Helper to format date from ISO string to YYYY-MM-DD
    const formatDateForInput = (dateString?: string): string => {
      if (!dateString) return "";
      try {
        const date = new Date(dateString);
        return date.toISOString().split("T")[0];
      } catch {
        return "";
      }
    };

    // Helper to get full name
    const getFullName = (): string => {
      if (initialUser.firstName && initialUser.lastName) {
        return `${initialUser.firstName} ${initialUser.lastName}`;
      }
      return initialUser.fullName || "";
    };

    // Check both 'type' (API field) and 'accountType' (legacy) for compatibility
    const isBusiness = (initialUser.type === "BUSINESS" || initialUser.accountType === "BUSINESS");

    return {
      userType: isBusiness ? "business" : "individual",
      sourceOfFunds: "",
      // Business profile data
      businessProfileId: initialUser.businessProfile?.id || "",
      legalEntityName: initialUser.businessProfile?.businessName || "",
      businessRegistrationNumber: initialUser.businessProfile?.registrationNumber || "",
      businessType: initialUser.businessProfile?.businessType || "",
      taxIdentificationNumber: "",
      registeredAddress: "",
      operationalAddress: "",
      // Representative information (pre-filled from user data for business accounts)
      representativeName: isBusiness ? getFullName() : "",
      representativePosition: "",
      representativeIdType: "",
      representativeIdNumber: "",
      representativeDateOfBirth: isBusiness ? formatDateForInput(initialUser.dateOfBirth) : "",
      // Contact information
      contactEmail: initialUser.email || "",
      contactPhoneNumber: initialUser.phone || "",
      directors: [],
      shareholders: [],
      authorizedSignatories: [],
      termsAccepted: false,
    };
  });

  // Calculate progress based on user type (individual skips steps 2 and 3)
  const totalStepsForUser = formData.userType === "individual" ? 3 : 5;
  const getDisplayStepNumber = (stepId: number) => {
    if (formData.userType === "individual") {
      if (stepId === 1) return 1;
      if (stepId === 2) return null; // Hidden - Business Information
      if (stepId === 3) return null; // Hidden - Representative Information
      if (stepId === 4) return 2; // Contact & Documents
      if (stepId === 5) return 3; // Review
    }
    return stepId;
  };
  const currentDisplayStep = getDisplayStepNumber(currentStep) || 1;
  const progress = ((currentDisplayStep - 1) / (totalStepsForUser - 1)) * 100;

  const validateStep = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.userType) newErrors.userType = "Please select an account type";
      if (!formData.sourceOfFunds || formData.sourceOfFunds.length < 10) {
        newErrors.sourceOfFunds = "Please describe the source of funds (at least 10 characters)";
      }
    } else if (currentStep === 2) {
      // Step 2: Business Information (only for business accounts)
      if (formData.userType === "business") {
        if (!formData.legalEntityName || formData.legalEntityName.length < 2) {
          newErrors.legalEntityName = "Legal entity name is required";
        }
        if (!formData.businessRegistrationNumber || formData.businessRegistrationNumber.length < 2) {
          newErrors.businessRegistrationNumber = "Business registration number is required";
        }
        if (!formData.businessType) newErrors.businessType = "Please select a business type";
        if (!formData.taxIdentificationNumber || formData.taxIdentificationNumber.length < 2) {
          newErrors.taxIdentificationNumber = "Tax Identification Number is required";
        }
        if (!formData.registeredAddress || formData.registeredAddress.length < 10) {
          newErrors.registeredAddress = "Registered address is required";
        }
      }
    } else if (currentStep === 3) {
      // Step 3: Representative Information (only for business accounts)
      if (formData.userType === "business") {
        if (!formData.representativeName || formData.representativeName.length < 2) {
          newErrors.representativeName = "Representative name is required";
        }
        if (!formData.representativePosition || formData.representativePosition.length < 2) {
          newErrors.representativePosition = "Representative position is required";
        }
        if (!formData.representativeIdType) newErrors.representativeIdType = "Please select ID type";
        if (!formData.representativeIdNumber || formData.representativeIdNumber.length < 2) {
          newErrors.representativeIdNumber = "Representative ID number is required";
        }
      }
    } else if (currentStep === 4) {
      // Step 4: Contact & Documents
      if (!formData.contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail)) {
        newErrors.contactEmail = "Valid contact email is required";
      }
      if (!formData.contactPhoneNumber || formData.contactPhoneNumber.length < 10) {
        newErrors.contactPhoneNumber = "Valid contact phone number is required";
      }
      // Only validate business-specific fields if user type is business
      if (formData.userType === "business") {
        if (formData.directors.length === 0) {
          newErrors.directors = "At least one director is required";
        }
        if (formData.shareholders.length === 0) {
          newErrors.shareholders = "At least one shareholder is required";
        }
        if (!formData.proofOfAddress) {
          newErrors.proofOfAddress = "Proof of address document is required";
        }
        if (!formData.certificateOfIncorporation) {
          newErrors.certificateOfIncorporation = "Certificate of incorporation is required";
        }
      } else {
        // Individual account validation
        if (!formData.proofOfAddress) {
          newErrors.proofOfAddress = "Proof of address document is required";
        }
      }
    } else if (currentStep === 5) {
      // Step 5: Review
      if (!formData.termsAccepted) {
        newErrors.termsAccepted = "You must agree to the terms and conditions";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep()) return;

    if (!completedSteps.includes(currentStep)) {
      setCompletedSteps([...completedSteps, currentStep]);
    }

    // Skip steps 2 and 3 if user type is individual
    if (currentStep === 1 && formData.userType === "individual") {
      setCurrentStep(4); // Skip to Contact & Documents
    } else if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      // Skip steps 2 and 3 if user type is individual
      if (currentStep === 4 && formData.userType === "individual") {
        setCurrentStep(1); // Go back to step 1 from Contact & Documents
      } else {
        setCurrentStep(currentStep - 1);
      }
      setErrors({});
    }
  };

  const handleSubmit = async () => {
    if (!validateStep()) {
      toast.error("Please complete all required fields");
      return;
    }

    // Build FormData
    const formDataToSubmit = new FormData();
    
    formDataToSubmit.append("userType", formData.userType);
    formDataToSubmit.append("sourceOfFunds", formData.sourceOfFunds);
    formDataToSubmit.append("submittedAt", new Date().toISOString());

    if (formData.userType === "business") {
      if (formData.businessProfileId) {
        formDataToSubmit.append("businessProfileId", formData.businessProfileId);
      }
      formDataToSubmit.append("legalEntityName", formData.legalEntityName);
      formDataToSubmit.append("businessRegistrationNumber", formData.businessRegistrationNumber);
      formDataToSubmit.append("businessType", formData.businessType);
      formDataToSubmit.append("taxIdentificationNumber", formData.taxIdentificationNumber);
      formDataToSubmit.append("registeredAddress", formData.registeredAddress);
      if (formData.operationalAddress) {
        formDataToSubmit.append("operationalAddress", formData.operationalAddress);
      }
      formDataToSubmit.append("contactEmail", formData.contactEmail);
      formDataToSubmit.append("contactPhoneNumber", formData.contactPhoneNumber);
      formDataToSubmit.append("representativeName", formData.representativeName);
      formDataToSubmit.append("representativePosition", formData.representativePosition);
      formDataToSubmit.append("representativeIdType", formData.representativeIdType);
      formDataToSubmit.append("representativeIdNumber", formData.representativeIdNumber);
      if (formData.representativeDateOfBirth) {
        formDataToSubmit.append("representativeDateOfBirth", formData.representativeDateOfBirth);
      }
      formDataToSubmit.append("directors", JSON.stringify(formData.directors));
      formDataToSubmit.append("shareholders", JSON.stringify(formData.shareholders));
      formDataToSubmit.append("authorizedSignatories", JSON.stringify(formData.authorizedSignatories));
      
      if (formData.proofOfAddress) {
        formDataToSubmit.append("proofOfAddress", formData.proofOfAddress);
      }
      if (formData.certificateOfIncorporation) {
        formDataToSubmit.append("certificateOfIncorporation", formData.certificateOfIncorporation);
      }
    }

    submitKycMutation.mutate(formDataToSubmit);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <Step1AccountFinancial
            formData={formData}
            setFormData={setFormData}
            errors={errors}
          />
        );
      case 2:
        // Step 2: Business Information (only for business accounts)
        if (formData.userType === "business") {
          return (
            <Step2BusinessInformation
              formData={formData}
              setFormData={setFormData}
              errors={errors}
            />
          );
        }
        return null;
      case 3:
        // Step 3: Representative Information (only for business accounts)
        if (formData.userType === "business") {
          return (
            <Step3RepresentativeInformation
              formData={formData}
              setFormData={setFormData}
              errors={errors}
            />
          );
        }
        return null;
      case 4:
        // Step 4: Contact & Documents
        return (
          <Step3ContactDocuments
            formData={formData}
            setFormData={setFormData}
            errors={errors}
            userType={formData.userType}
          />
        );
      case 5:
        // Step 5: Review
        return (
          <Step4Review
            formData={formData}
            setFormData={setFormData}
            errors={errors}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className={cn("w-full mx-auto", currentStep === 4 ? "max-w-7xl" : "max-w-4xl")}>
      {currentStep === 4 ? (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_320px] gap-6">
          {/* Left: Document Uploads Card */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <DocumentUploads
              formData={formData}
              setFormData={setFormData}
              errors={errors}
              userType={formData.userType}
            />
          </div>

          {/* Middle: Main KYC Card (biggest) */}
          <Card className="border-0 shadow-none">
            <CardHeader className="space-y-4 pb-6">
              <div className="space-y-2">
                <CardTitle className="text-2xl">KYC Verification</CardTitle>
                <CardDescription>Complete your KYC verification to access all platform features</CardDescription>
              </div>

              <div className="relative">
                <div className="absolute left-0 top-5 h-0.5 w-full bg-muted" />
                <div
                  className="absolute left-0 top-5 h-0.5 bg-primary transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
                <div className="relative flex justify-between">
                  {STEPS.filter(step => {
                    // Hide steps 2 (Business Information) and 3 (Representative Information) for individual accounts
                    if (formData.userType === "individual") {
                      if (step.id === 2 || step.id === 3) {
                        return false;
                      }
                    }
                    return true;
                  }).map((step, index, filteredSteps) => {
                    const Icon = step.icon;
                    // Calculate display step number (1, 2, 3 for individual, 1, 2, 3, 4 for business)
                    const displayStepNumber = index + 1;
                    const isCompleted = completedSteps.includes(step.id);
                    const isCurrent = currentStep === step.id;
                    const isPast = currentStep > step.id;

                    return (
                      <div key={step.id} className="flex flex-col items-center">
                        <div
                          className={cn(
                            "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300",
                            isCurrent && "border-primary bg-primary text-primary-foreground scale-110 shadow-lg shadow-primary/20",
                            (isCompleted || isPast) && "border-primary bg-primary text-primary-foreground",
                            !isCurrent && !isCompleted && !isPast && "border-muted bg-background text-muted-foreground"
                          )}
                        >
                          {isCompleted || isPast ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                        </div>
                        <div className="mt-2 text-center">
                          <p className={cn("text-xs font-medium transition-colors", isCurrent ? "text-foreground" : "text-muted-foreground")}>
                            {step.title}
                          </p>
                          <p className="text-muted-foreground text-[10px] mt-0.5">{step.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-6">
                <div>
                  <div className="space-y-1 mb-6">
                    <h3 className="font-semibold text-lg">
                      Step {currentDisplayStep} of {totalStepsForUser}: {STEPS[currentStep - 1].title}
                    </h3>
                    <p className="text-muted-foreground text-sm">{STEPS[currentStep - 1].description}</p>
                  </div>
                  {renderStepContent()}
                </div>

                <div className="flex items-center justify-between gap-4 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={(currentStep as number) === 1 || submitKycMutation.isPending}
                    className="gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Shield className="h-3 w-3" />
                    Your data is encrypted and secure
                  </div>

                  {currentStep < (formData.userType === "individual" ? 3 : STEPS.length) ? (
                    <Button type="button" onClick={handleNext} disabled={submitKycMutation.isPending} className="gap-2">
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button 
                      type="button" 
                      onClick={handleSubmit} 
                      disabled={submitKycMutation.isPending || submitKycMutation.isSuccess || !formData.termsAccepted} 
                      className="gap-2"
                    >
                      {submitKycMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          Submit Application
                          <Check className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right: Business Personnel Card */}
          {formData.userType === "business" && (
            <div className="lg:sticky lg:top-6 lg:self-start">
              <BusinessPersonnel
                formData={formData}
                setFormData={setFormData}
                errors={errors}
              />
            </div>
          )}
        </div>
      ) : (
        <Card className="border-0 shadow-none">
          <CardHeader className="space-y-4 pb-6">
            <div className="space-y-2">
              <CardTitle className="text-2xl">KYC Verification</CardTitle>
              <CardDescription>Complete your KYC verification to access all platform features</CardDescription>
            </div>

            <div className="relative">
              <div className="absolute left-0 top-5 h-0.5 w-full bg-muted" />
              <div
                className="absolute left-0 top-5 h-0.5 bg-primary transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
              <div className="relative flex justify-between">
                {STEPS.filter(step => {
                  // Hide steps 2 (Business Information) and 3 (Representative Information) for individual accounts
                  if (formData.userType === "individual") {
                    if (step.id === 2 || step.id === 3) {
                      return false;
                    }
                  }
                  return true;
                }).map((step, index, filteredSteps) => {
                  const Icon = step.icon;
                  // Calculate display step number (1, 2, 3 for individual, 1, 2, 3, 4 for business)
                  const displayStepNumber = index + 1;
                  const isCompleted = completedSteps.includes(step.id);
                  const isCurrent = currentStep === step.id;
                  const isPast = currentStep > step.id;

                  return (
                    <div key={step.id} className="flex flex-col items-center">
                      <div
                        className={cn(
                          "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300",
                          isCurrent && "border-primary bg-primary text-primary-foreground scale-110 shadow-lg shadow-primary/20",
                          (isCompleted || isPast) && "border-primary bg-primary text-primary-foreground",
                          !isCurrent && !isCompleted && !isPast && "border-muted bg-background text-muted-foreground"
                        )}
                      >
                        {isCompleted || isPast ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                      </div>
                      <div className="mt-2 text-center">
                        <p className={cn("text-xs font-medium transition-colors", isCurrent ? "text-foreground" : "text-muted-foreground")}>
                          {step.title}
                        </p>
                        <p className="text-muted-foreground text-[10px] mt-0.5">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <div className="space-y-6">
              <div className="min-h-[400px]">
                <div className="space-y-1 mb-6">
                  <h3 className="font-semibold text-lg">
                    Step {currentDisplayStep} of {totalStepsForUser}: {STEPS[currentStep - 1].title}
                  </h3>
                  <p className="text-muted-foreground text-sm">{STEPS[currentStep - 1].description}</p>
                </div>
                {renderStepContent()}
              </div>

              <div className="flex items-center justify-between gap-4 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentStep === 1 || submitKycMutation.isPending}
                  className="gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Button>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Shield className="h-3 w-3" />
                  Your data is encrypted and secure
                </div>

                {currentStep < (formData.userType === "individual" ? 3 : STEPS.length) ? (
                  <Button type="button" onClick={handleNext} disabled={submitKycMutation.isPending} className="gap-2">
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    type="button" 
                    onClick={handleSubmit} 
                    disabled={submitKycMutation.isPending || submitKycMutation.isSuccess || !formData.termsAccepted} 
                    className="gap-2"
                  >
                    {submitKycMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Application
                        <Check className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}


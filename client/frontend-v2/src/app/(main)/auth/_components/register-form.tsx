"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mail, Lock, User, Loader2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useSignupMutation } from "@/hooks/use-signup-mutation";
import type { BusinessType } from "@/lib/api/auth";
import { Building2 } from "lucide-react";

const STEPS = [
  { id: 1, title: "Account", description: "Create your account", icon: Mail },
  { id: 2, title: "Personal", description: "Your information", icon: User },
  { id: 3, title: "Type", description: "Account type", icon: Lock },
  { id: 4, title: "Business", description: "Business information", icon: Building2 },
];

export default function RegisterForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const signupMutation = useSignupMutation();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    phone: "",
    dateOfBirth: "",
    accountType: "",
    termsAccepted: false,
    privacyAccepted: false,
    // Business fields
    businessName: "",
    registrationNumber: "",
    businessType: "" as BusinessType | "",
    businessPhone: "",
    businessEmail: "",
  });

  // Calculate total steps based on account type
  const totalSteps = formData.accountType === "business" ? 4 : 3;
  const progress = ((currentStep - 1) / (totalSteps - 1)) * 100;

  const validateStep = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.email) newErrors.email = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Invalid email address";
      if (!formData.password) newErrors.password = "Password is required";
      else if (formData.password.length < 8) newErrors.password = "Password must be at least 8 characters";
      if (!formData.confirmPassword) newErrors.confirmPassword = "Please confirm your password";
      else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    } else if (currentStep === 2) {
      if (!formData.firstName || formData.firstName.length < 2) newErrors.firstName = "First name must be at least 2 characters";
      if (!formData.lastName || formData.lastName.length < 2) newErrors.lastName = "Last name must be at least 2 characters";
      if (!formData.phone || formData.phone.length < 10) newErrors.phone = "Please enter a valid phone number";
      if (!formData.dateOfBirth) newErrors.dateOfBirth = "Date of birth is required";
    } else if (currentStep === 3) {
      if (!formData.accountType) newErrors.accountType = "Please select an account type";
      if (!formData.termsAccepted) newErrors.termsAccepted = "You must accept the terms of service";
      if (!formData.privacyAccepted) newErrors.privacyAccepted = "You must accept the privacy policy";
    } else if (currentStep === 4) {
      // Business fields validation (only shown for business accounts)
      if (!formData.businessName || formData.businessName.length < 2) newErrors.businessName = "Business name is required";
      if (!formData.registrationNumber || formData.registrationNumber.length < 2) newErrors.registrationNumber = "Registration number is required";
      if (!formData.businessType) newErrors.businessType = "Please select a business type";
      if (!formData.businessPhone || formData.businessPhone.length < 10) newErrors.businessPhone = "Please enter a valid business phone number";
      if (!formData.businessEmail) newErrors.businessEmail = "Business email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.businessEmail)) newErrors.businessEmail = "Invalid business email address";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep()) return;

    if (!completedSteps.includes(currentStep)) {
      setCompletedSteps([...completedSteps, currentStep]);
    }

    // If selecting business account type, go to business step next
    if (currentStep === 3 && formData.accountType === "business") {
      setCurrentStep(4);
    } else if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const validateAllSteps = (): boolean => {
    const originalStep = currentStep;
    let allValid = true;

    // Validate step 1
    setCurrentStep(1);
    const step1Valid = validateStep();
    if (!step1Valid) allValid = false;

    // Validate step 2
    setCurrentStep(2);
    const step2Valid = validateStep();
    if (!step2Valid) allValid = false;

    // Validate step 3
    setCurrentStep(3);
    const step3Valid = validateStep();
    if (!step3Valid) allValid = false;

    // Validate step 4 (business) if account type is business
    if (formData.accountType === "business") {
      setCurrentStep(4);
      const step4Valid = validateStep();
      if (!step4Valid) allValid = false;
    }

    // Restore original step
    setCurrentStep(originalStep);

    return allValid;
  };

  const handleSubmit = async () => {
    // Validate all steps before submit
    if (!validateAllSteps()) {
      toast.error("Please complete all required fields");
      // Navigate to first invalid step
      if (!formData.email || !formData.password || !formData.confirmPassword) {
        setCurrentStep(1);
      } else if (!formData.firstName || !formData.lastName || !formData.phone || !formData.dateOfBirth) {
        setCurrentStep(2);
      } else if (!formData.accountType || !formData.termsAccepted || !formData.privacyAccepted) {
        setCurrentStep(3);
      } else if (formData.accountType === "business" && (!formData.businessName || !formData.registrationNumber || !formData.businessType || !formData.businessPhone || !formData.businessEmail)) {
        setCurrentStep(4);
      }
      return;
    }

    // Build payload
    const payload: any = {
      email: formData.email,
      password: formData.password,
      accountType: (formData.accountType === "business" ? "BUSINESS" : "STANDARD") as "STANDARD" | "BUSINESS",
      phone: formData.phone,
      dateOfBirth: formData.dateOfBirth, // Already in YYYY-MM-DD format from input type="date"
      firstName: formData.firstName,
      lastName: formData.lastName,
      termsAccepted: formData.termsAccepted,
      privacyPolicyAccepted: formData.privacyAccepted,
    };

    // Add business fields if account type is BUSINESS
    if (formData.accountType === "business") {
      payload.businessName = formData.businessName;
      payload.registrationNumber = formData.registrationNumber;
      payload.businessType = formData.businessType;
      payload.businessPhone = formData.businessPhone;
      payload.businessEmail = formData.businessEmail;
    }

    signupMutation.mutate(payload);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11 mt-1.5"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
              {errors.email && <p className="text-sm text-destructive mt-1.5">{errors.email}</p>}
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="h-11 mt-1.5 pr-10"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-[0.375rem] h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
              {errors.password && <p className="text-sm text-destructive mt-1.5">{errors.password}</p>}
            </div>
            <div>
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="h-11 mt-1.5 pr-10"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-[0.375rem] h-full px-3 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
              {errors.confirmPassword && <p className="text-sm text-destructive mt-1.5">{errors.confirmPassword}</p>}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  autoComplete="given-name"
                  className="h-11 mt-1.5"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
                {errors.firstName && <p className="text-sm text-destructive mt-1.5">{errors.firstName}</p>}
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  autoComplete="family-name"
                  className="h-11 mt-1.5"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
                {errors.lastName && <p className="text-sm text-destructive mt-1.5">{errors.lastName}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  autoComplete="tel"
                  className="h-11 mt-1.5"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
                {errors.phone && <p className="text-sm text-destructive mt-1.5">{errors.phone}</p>}
              </div>
              <div>
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  className="h-11 mt-1.5"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                />
                {errors.dateOfBirth && <p className="text-sm text-destructive mt-1.5">{errors.dateOfBirth}</p>}
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div>
              <Label>Account Type</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, accountType: "individual" });
                    // If switching from business to individual, reset business fields
                    if (formData.accountType === "business") {
                      setFormData(prev => ({
                        ...prev,
                        accountType: "individual",
                        businessName: "",
                        registrationNumber: "",
                        businessType: "" as BusinessType | "",
                        businessPhone: "",
                        businessEmail: "",
                      }));
                    }
                  }}
                  className={cn(
                    "relative rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50",
                    formData.accountType === "individual"
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border bg-card"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Individual Account</h3>
                    {formData.accountType === "individual" && <Check className="h-5 w-5 text-primary" />}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, accountType: "business" })}
                  className={cn(
                    "relative rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50",
                    formData.accountType === "business"
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border bg-card"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Business Account</h3>
                    {formData.accountType === "business" && <Check className="h-5 w-5 text-primary" />}
                  </div>
                </button>
              </div>
              {errors.accountType && <p className="text-sm text-destructive mt-1.5">{errors.accountType}</p>}
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-start space-x-3">
                <Checkbox
                  id="terms"
                  checked={formData.termsAccepted}
                  onCheckedChange={(checked) => setFormData({ ...formData, termsAccepted: checked === true })}
                />
                <div className="space-y-1 leading-none">
                  <label htmlFor="terms" className="text-sm font-normal cursor-pointer">
                    I agree to the{" "}
                    <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      Terms of Service
                    </a>
                  </label>
                  {errors.termsAccepted && <p className="text-sm text-destructive">{errors.termsAccepted}</p>}
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Checkbox
                  id="privacy"
                  checked={formData.privacyAccepted}
                  onCheckedChange={(checked) => setFormData({ ...formData, privacyAccepted: checked === true })}
                />
                <div className="space-y-1 leading-none">
                  <label htmlFor="privacy" className="text-sm font-normal cursor-pointer">
                    I agree to the{" "}
                    <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      Privacy Policy
                    </a>
                  </label>
                  {errors.privacyAccepted && <p className="text-sm text-destructive">{errors.privacyAccepted}</p>}
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="businessName">Business Name</Label>
              <Input
                id="businessName"
                placeholder="Acme Corporation"
                className="h-11 mt-1.5"
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
              />
              {errors.businessName && <p className="text-sm text-destructive mt-1.5">{errors.businessName}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="registrationNumber">Registration Number</Label>
                <Input
                  id="registrationNumber"
                  placeholder="RC123456"
                  className="h-11 mt-1.5"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                />
                {errors.registrationNumber && <p className="text-sm text-destructive mt-1.5">{errors.registrationNumber}</p>}
              </div>
              <div>
                <Label htmlFor="businessType">Business Type</Label>
                <Select
                  value={formData.businessType}
                  onValueChange={(value) => setFormData({ ...formData, businessType: value as BusinessType })}
                >
                  <SelectTrigger className="mt-1.5 !w-full" style={{ height: '2.75rem', minHeight: '2.75rem' }}>
                    <SelectValue placeholder="Select business type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SOLE_PROPRIETORSHIP">Sole Proprietorship</SelectItem>
                    <SelectItem value="PARTNERSHIP">Partnership</SelectItem>
                    <SelectItem value="LIMITED_LIABILITY">Limited Liability (Ltd)</SelectItem>
                    <SelectItem value="PUBLIC_LIMITED_COMPANY">Public Limited Company (PLC)</SelectItem>
                    <SelectItem value="BRANCH_OF_FOREIGN_COMPANY">Branch of Foreign Company</SelectItem>
                    <SelectItem value="EXTERNAL_COMPANY">External Company</SelectItem>
                    <SelectItem value="NGO">NGO</SelectItem>
                    <SelectItem value="COOPERATIVE">Cooperative</SelectItem>
                    <SelectItem value="TRUST">Trust</SelectItem>
                    <SelectItem value="ASSOCIATION">Association</SelectItem>
                  </SelectContent>
                </Select>
                {errors.businessType && <p className="text-sm text-destructive mt-1.5">{errors.businessType}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="businessPhone">Business Phone</Label>
                <Input
                  id="businessPhone"
                  type="tel"
                  placeholder="+233 XX XXX XXXX"
                  className="h-11 mt-1.5"
                  value={formData.businessPhone}
                  onChange={(e) => setFormData({ ...formData, businessPhone: e.target.value })}
                />
                {errors.businessPhone && <p className="text-sm text-destructive mt-1.5">{errors.businessPhone}</p>}
              </div>
              <div>
                <Label htmlFor="businessEmail">Business Email</Label>
                <Input
                  id="businessEmail"
                  type="email"
                  placeholder="business@example.com"
                  className="h-11 mt-1.5"
                  value={formData.businessEmail}
                  onChange={(e) => setFormData({ ...formData, businessEmail: e.target.value })}
                />
                {errors.businessEmail && <p className="text-sm text-destructive mt-1.5">{errors.businessEmail}</p>}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="w-full max-w-2xl border-0 shadow-none">
      <CardHeader className="space-y-4 pb-6">
        <div className="space-y-2">
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>Follow the steps below to complete your registration</CardDescription>
        </div>

          <div className="relative">
          <div className="absolute left-0 top-5 h-0.5 w-full bg-muted" />
          <div
            className="absolute left-0 top-5 h-0.5 bg-primary transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
          <div className="relative flex justify-between">
            {STEPS.filter(step => {
              // Show step 4 (business) only if account type is business or we're past step 3
              if (step.id === 4) {
                return formData.accountType === "business" || currentStep >= 4;
              }
              return true;
            }).map((step) => {
              const Icon = step.icon;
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
          <div className="min-h-[280px]">
            <div className="space-y-1 mb-6">
              <h3 className="font-semibold text-lg">
                Step {currentStep} of {totalSteps}: {STEPS[currentStep - 1].title}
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
              disabled={currentStep === 1 || signupMutation.isPending}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </Button>

            {currentStep < totalSteps ? (
              <Button type="button" onClick={handleNext} disabled={signupMutation.isPending} className="gap-2">
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSubmit} disabled={signupMutation.isPending || signupMutation.isSuccess} className="gap-2">
                {signupMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Account
                    <Check className="h-4 w-4" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
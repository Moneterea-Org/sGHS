"use client";

import { useState } from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  User,
  UserCircle,
} from "lucide-react";
import ReCAPTCHA from "react-google-recaptcha";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSignup } from "@/hooks/use-auth";
import { getContentByPath } from "@/lib/content";
import { cn } from "@/lib/utils";
import {
  AccountType,
  BusinessType,
  signupFormSchema,
  type SignupFormData,
  type SignupSubmitData,
  type BusinessSignupData,
} from "./signup-schema";

type SignupFormProps = React.ComponentProps<"div">;

const STEPS = {
  ACCOUNT_TYPE: 0,
  PERSONAL_INFO: 1,
  ACCOUNT_DETAILS: 2,
  TERMS: 3,
} as const;

export function SignupForm({ className, ...props }: SignupFormProps) {
  const router = useRouter();
  const signupMutation = useSignup();
  const [currentStep, setCurrentStep] = useState(0);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] =
    useState(false);

  // Check if reCAPTCHA is enabled
  const isRecaptchaEnabled = process.env.NEXT_PUBLIC_RECAPTCHA !== "false";

  const form = useForm<SignupFormData>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: {
      accountType: undefined as AccountType | undefined,
      email: "",
      phone: "",
      password: "",
      passwordConfirmation: "",
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      businessName: "",
      registrationNumber: "",
      businessType: undefined,
      businessPhone: "",
      businessEmail: "",
      termsAccepted: false,
      privacyPolicyAccepted: false,
    },
    mode: "onChange",
  });

  const accountType = form.watch("accountType");

  // Watch all form fields for validation
  const email = form.watch("email");
  const phone = form.watch("phone");
  const password = form.watch("password");
  const passwordConfirmation = form.watch("passwordConfirmation");
  const firstName = form.watch("firstName");
  const lastName = form.watch("lastName");
  const dateOfBirth = form.watch("dateOfBirth");
  const businessName = form.watch("businessName");
  const registrationNumber = form.watch("registrationNumber");
  const businessType = form.watch("businessType");
  const businessPhone = form.watch("businessPhone");
  const businessEmail = form.watch("businessEmail");
  const termsAccepted = form.watch("termsAccepted");
  const privacyPolicyAccepted = form.watch("privacyPolicyAccepted");

  const { errors } = form.formState;

  // Check if current step is valid
  const isStepValid = () => {
    if (currentStep === STEPS.ACCOUNT_TYPE) {
      return !!accountType;
    } else if (currentStep === STEPS.PERSONAL_INFO) {
      return !!(
        email &&
        phone &&
        password &&
        passwordConfirmation &&
        firstName &&
        lastName &&
        dateOfBirth &&
        !errors.email &&
        !errors.phone &&
        !errors.password &&
        !errors.passwordConfirmation &&
        !errors.firstName &&
        !errors.lastName &&
        !errors.dateOfBirth
      );
    } else if (currentStep === STEPS.ACCOUNT_DETAILS) {
      // This step only exists for BUSINESS accounts
      // Access business-specific error fields safely
      const businessErrors = errors as Partial<
        Record<keyof BusinessSignupData, { message?: string }>
      >;

      return !!(
        businessName &&
        registrationNumber &&
        businessType &&
        businessPhone &&
        businessEmail &&
        !businessErrors.businessName &&
        !businessErrors.registrationNumber &&
        !businessErrors.businessType &&
        !businessErrors.businessPhone &&
        !businessErrors.businessEmail
      );
    } else if (currentStep === STEPS.TERMS) {
      return (
        termsAccepted &&
        privacyPolicyAccepted &&
        (!isRecaptchaEnabled || !!captchaToken)
      );
    }
    return false;
  };

  const handleNext = async () => {
    if (currentStep === STEPS.ACCOUNT_TYPE) {
      const isValid = await form.trigger("accountType");
      if (isValid) {
        setCurrentStep((prev) => prev + 1);
      }
    } else if (currentStep === STEPS.PERSONAL_INFO) {
      const isValid = await form.trigger([
        "email",
        "phone",
        "password",
        "passwordConfirmation",
        "firstName",
        "lastName",
        "dateOfBirth",
      ]);
      if (isValid) {
        // For STANDARD accounts, skip ACCOUNT_DETAILS step and go directly to TERMS
        if (accountType === "STANDARD") {
          setCurrentStep(STEPS.TERMS);
        } else {
          setCurrentStep((prev) => prev + 1);
        }
      }
    } else if (currentStep === STEPS.ACCOUNT_DETAILS) {
      // This step only exists for BUSINESS accounts
      if (accountType === "BUSINESS") {
        // Type assertion through unknown for business fields
        const businessFields = [
          "businessName",
          "registrationNumber",
          "businessType",
          "businessPhone",
          "businessEmail",
        ] as unknown as Array<keyof SignupFormData>;

        const isValid = await form.trigger(
          businessFields as Parameters<typeof form.trigger>[0],
        );
        if (isValid) {
          setCurrentStep((prev) => prev + 1);
        }
      }
    }
  };

  const handleBack = () => {
    if (currentStep === STEPS.TERMS && accountType === "STANDARD") {
      // For STANDARD accounts, go back to PERSONAL_INFO (skipping ACCOUNT_DETAILS)
      setCurrentStep(STEPS.PERSONAL_INFO);
    } else {
      setCurrentStep((prev) => Math.max(0, prev - 1));
    }
  };

  // Prevent form submission on Enter key for non-final steps
  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const isFinalStep = currentStep === STEPS.TERMS;
    if (e.key === "Enter" && !isFinalStep) {
      e.preventDefault();
      e.stopPropagation();
      handleNext();
    }
  };

  const onSubmit = async (data: SignupFormData) => {
    // Only allow submission on the final step
    if (currentStep !== STEPS.TERMS) {
      return;
    }
    if (isRecaptchaEnabled && !captchaToken) {
      toast.error(getContentByPath("auth.validation.recaptchaRequired"));
      return;
    }

    try {
      // Remove passwordConfirmation before sending to backend
      const { passwordConfirmation, ...submitData } = data;
      await signupMutation.mutateAsync(submitData as SignupSubmitData);
      toast.success(getContentByPath("pages.register.accountCreated"));
      router.push("/auth/login");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === "object" && error !== null && "message" in error
            ? String(error.message)
            : getContentByPath("auth.messages.accountCreationFailed");
      toast.error(errorMessage);
    }
  };

  // Calculate total steps based on account type
  const totalSteps = accountType === "STANDARD" ? 3 : 4;
  // Calculate progress: map current step to display step number
  const getDisplayStep = () => {
    if (currentStep === STEPS.TERMS) {
      return accountType === "STANDARD" ? 3 : 4;
    } else if (currentStep === STEPS.ACCOUNT_DETAILS) {
      return 3; // Only BUSINESS accounts reach this step
    } else if (currentStep === STEPS.PERSONAL_INFO) {
      return 2;
    } else {
      return 1;
    }
  };
  const progress = (getDisplayStep() / totalSteps) * 100;

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <div className="p-6 md:p-8">
            {/* Progress Bar */}
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Step {getDisplayStep()} of {totalSteps}
                </span>
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <Form {...form}>
              <form
                onSubmit={(e) => {
                  // Only allow submission on the final step
                  if (currentStep !== STEPS.TERMS) {
                    e.preventDefault();
                    e.stopPropagation();
                    // Instead of submitting, move to next step if valid
                    void handleNext();
                    return;
                  }
                  // On final step, proceed with normal form submission
                  form.handleSubmit(onSubmit)(e);
                }}
                onKeyDown={handleFormKeyDown}
              >
                {/* Step 1: Account Type Selection */}
                {currentStep === STEPS.ACCOUNT_TYPE && (
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center text-center">
                      <h1 className="text-2xl font-bold">
                        {getContentByPath("pages.register.step1Title")}
                      </h1>
                      <p className="text-muted-foreground text-sm">
                        {getContentByPath("pages.register.step1Description")}
                      </p>
                    </div>

                    <FormField
                      control={form.control}
                      name="accountType"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <div className="grid gap-4 md:grid-cols-2">
                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("STANDARD");
                                  form.clearErrors("accountType");
                                }}
                                className={cn(
                                  "border-2 rounded-lg p-6 text-left transition-all hover:border-primary",
                                  field.value === "STANDARD"
                                    ? "border-primary bg-primary/5"
                                    : "border-border",
                                )}
                              >
                                <UserCircle className="mb-3 size-8 text-primary" />
                                <h3 className="mb-2 font-semibold">
                                  {getContentByPath(
                                    "auth.accountType.standard.title",
                                  )}
                                </h3>
                                <p className="text-muted-foreground text-sm">
                                  {getContentByPath(
                                    "auth.accountType.standard.description",
                                  )}
                                </p>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  field.onChange("BUSINESS");
                                  form.clearErrors("accountType");
                                }}
                                className={cn(
                                  "border-2 rounded-lg p-6 text-left transition-all hover:border-primary",
                                  field.value === "BUSINESS"
                                    ? "border-primary bg-primary/5"
                                    : "border-border",
                                )}
                              >
                                <Building2 className="mb-3 size-8 text-primary" />
                                <h3 className="mb-2 font-semibold">
                                  {getContentByPath(
                                    "auth.accountType.business.title",
                                  )}
                                </h3>
                                <p className="text-muted-foreground text-sm">
                                  {getContentByPath(
                                    "auth.accountType.business.description",
                                  )}
                                </p>
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Step 2: Personal Information */}
                {currentStep === STEPS.PERSONAL_INFO && (
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center text-center">
                      <h1 className="text-2xl font-bold">
                        {getContentByPath("pages.register.step2Title")}
                      </h1>
                      <p className="text-muted-foreground text-sm">
                        {getContentByPath("pages.register.step2Description")}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {getContentByPath("ui.label.firstName")}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={getContentByPath(
                                  "ui.placeholder.firstName",
                                )}
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {getContentByPath("ui.label.lastName")}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={getContentByPath(
                                  "ui.placeholder.lastName",
                                )}
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {getContentByPath("ui.label.email")}
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder={getContentByPath(
                                  "ui.placeholder.email",
                                )}
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => {
                          // Extract digits after +233 for display
                          const displayValue =
                            field.value?.replace(/^\+233/, "") || "";

                          return (
                            <FormItem>
                              <FormLabel>
                                {getContentByPath("ui.label.phone")}
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                                    +233
                                  </span>
                                  <Input
                                    type="tel"
                                    placeholder={getContentByPath(
                                      "ui.placeholder.phone",
                                    )}
                                    className="pl-12"
                                    value={displayValue}
                                    onChange={(e) => {
                                      // Only allow digits
                                      const digits = e.target.value.replace(
                                        /\D/g,
                                        "",
                                      );
                                      // Limit to 10 digits
                                      const limitedDigits = digits.slice(0, 10);
                                      // Update field with +233 prefix
                                      field.onChange(
                                        limitedDigits
                                          ? `+233${limitedDigits}`
                                          : "",
                                      );
                                    }}
                                    onBlur={field.onBlur}
                                    maxLength={10}
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          );
                        }}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {getContentByPath("ui.label.dateOfBirth")}
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {getContentByPath("ui.label.password")}
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder={getContentByPath(
                                  "ui.placeholder.passwordPlaceholder",
                                )}
                                {...field}
                                value={field.value || ""}
                                className="pr-10"
                                onChange={(e) => {
                                  field.onChange(e);
                                  // Trigger password confirmation validation when password changes
                                  if (passwordConfirmation) {
                                    form.trigger("passwordConfirmation");
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowPassword(!showPassword)}
                              >
                                {showPassword ? (
                                  <EyeOff className="text-muted-foreground size-4" />
                                ) : (
                                  <Eye className="text-muted-foreground size-4" />
                                )}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                          <p className="text-muted-foreground text-xs">
                            {getContentByPath(
                              "auth.validation.passwordComplexity",
                            )}
                          </p>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="passwordConfirmation"
                      render={({ field }) => {
                        const passwordMatch =
                          password && field.value && password === field.value;
                        const passwordMismatch =
                          password && field.value && password !== field.value;

                        return (
                          <FormItem>
                            <FormLabel>
                              {getContentByPath("ui.label.confirmPassword")}
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  type={
                                    showPasswordConfirmation
                                      ? "text"
                                      : "password"
                                  }
                                  placeholder={getContentByPath(
                                    "ui.placeholder.confirmPassword",
                                  )}
                                  {...field}
                                  value={field.value || ""}
                                  className={cn(
                                    "pr-10",
                                    passwordMismatch &&
                                    "border-destructive focus-visible:ring-destructive",
                                  )}
                                  onChange={(e) => {
                                    field.onChange(e);
                                    // Trigger validation when password confirmation changes
                                    if (password) {
                                      form.trigger("passwordConfirmation");
                                    }
                                  }}
                                />
                                {passwordMatch && (
                                  <div className="absolute right-10 top-1/2 -translate-y-1/2">
                                    <CheckCircle2 className="text-green-500 size-4" />
                                  </div>
                                )}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                  onClick={() =>
                                    setShowPasswordConfirmation(
                                      !showPasswordConfirmation,
                                    )
                                  }
                                >
                                  {showPasswordConfirmation ? (
                                    <EyeOff className="text-muted-foreground size-4" />
                                  ) : (
                                    <Eye className="text-muted-foreground size-4" />
                                  )}
                                </Button>
                              </div>
                            </FormControl>
                            <FormMessage />
                            {passwordMatch &&
                              !form.formState.errors.passwordConfirmation && (
                                <p className="text-green-600 text-xs flex items-center gap-1">
                                  <CheckCircle2 className="size-3" />
                                  {getContentByPath(
                                    "auth.messages.passwordMatch",
                                  )}
                                </p>
                              )}
                            {passwordMismatch && passwordConfirmation && (
                              <p className="text-destructive text-xs">
                                {getContentByPath(
                                  "auth.messages.passwordMismatch",
                                )}
                              </p>
                            )}
                          </FormItem>
                        );
                      }}
                    />
                  </div>
                )}

                {/* Step 3: Account-Specific Details */}
                {currentStep === STEPS.ACCOUNT_DETAILS && (
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center text-center">
                      <h1 className="text-2xl font-bold">
                        {getContentByPath("pages.register.step3Title")}
                      </h1>
                      <p className="text-muted-foreground text-sm">
                        {getContentByPath("pages.register.step3Description")}
                      </p>
                    </div>

                    {accountType === "BUSINESS" && (
                      <>
                        <FormField
                          control={form.control}
                          name="businessName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {getContentByPath("ui.label.businessName")}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={getContentByPath(
                                    "ui.placeholder.businessName",
                                  )}
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <FormField
                            control={form.control}
                            name="registrationNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>
                                  {getContentByPath(
                                    "ui.label.registrationNumber",
                                  )}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder={getContentByPath(
                                      "ui.placeholder.registrationNumber",
                                    )}
                                    {...field}
                                    value={field.value || ""}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="businessType"
                            render={({ field }) => (
                              <FormItem className="min-w-0">
                                <FormLabel>
                                  {getContentByPath("ui.label.businessType")}
                                </FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger className="w-full min-w-0">
                                      <SelectValue
                                        placeholder={getContentByPath(
                                          "ui.placeholder.selectBusinessType",
                                        )}
                                      />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="SOLE_PROPRIETORSHIP">
                                      {getContentByPath(
                                        "auth.businessTypes.SOLE_PROPRIETORSHIP",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="PARTNERSHIP">
                                      {getContentByPath(
                                        "auth.businessTypes.PARTNERSHIP",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="LIMITED_LIABILITY">
                                      {getContentByPath(
                                        "auth.businessTypes.LIMITED_LIABILITY",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="PUBLIC_LIMITED_COMPANY">
                                      {getContentByPath(
                                        "auth.businessTypes.PUBLIC_LIMITED_COMPANY",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="BRANCH_OF_FOREIGN_COMPANY">
                                      {getContentByPath(
                                        "auth.businessTypes.BRANCH_OF_FOREIGN_COMPANY",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="EXTERNAL_COMPANY">
                                      {getContentByPath(
                                        "auth.businessTypes.EXTERNAL_COMPANY",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="NGO">
                                      {getContentByPath(
                                        "auth.businessTypes.NGO",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="COOPERATIVE">
                                      {getContentByPath(
                                        "auth.businessTypes.COOPERATIVE",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="TRUST">
                                      {getContentByPath(
                                        "auth.businessTypes.TRUST",
                                      )}
                                    </SelectItem>
                                    <SelectItem value="ASSOCIATION">
                                      {getContentByPath(
                                        "auth.businessTypes.ASSOCIATION",
                                      )}
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="businessPhone"
                          render={({ field }) => {
                            // Extract digits after +233 for display
                            const displayValue =
                              field.value?.replace(/^\+233/, "") || "";

                            return (
                              <FormItem>
                                <FormLabel>
                                  {getContentByPath("ui.label.businessPhone")}
                                </FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                                      +233
                                    </span>
                                    <Input
                                      type="tel"
                                      placeholder={getContentByPath(
                                        "ui.placeholder.businessPhone",
                                      )}
                                      className="pl-12"
                                      value={displayValue}
                                      onChange={(e) => {
                                        // Only allow digits
                                        const digits = e.target.value.replace(
                                          /\D/g,
                                          "",
                                        );
                                        // Limit to 10 digits
                                        const limitedDigits = digits.slice(
                                          0,
                                          10,
                                        );
                                        // Update field with +233 prefix
                                        field.onChange(
                                          limitedDigits
                                            ? `+233${limitedDigits}`
                                            : "",
                                        );
                                      }}
                                      onBlur={field.onBlur}
                                      maxLength={10}
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />

                        <FormField
                          control={form.control}
                          name="businessEmail"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {getContentByPath("ui.label.businessEmail")}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="email"
                                  placeholder={getContentByPath(
                                    "ui.placeholder.businessEmail",
                                  )}
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Step 4: Terms and Conditions */}
                {currentStep === STEPS.TERMS && (
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center text-center">
                      <h1 className="text-2xl font-bold">
                        {getContentByPath("pages.register.step4Title")}
                      </h1>
                      <p className="text-muted-foreground text-sm">
                        {getContentByPath("pages.register.step4Description")}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="termsAccepted"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>
                                {getContentByPath("auth.terms.termsLabel")}{" "}
                                <a
                                  href="#"
                                  className="underline underline-offset-4 hover:text-primary"
                                >
                                  {getContentByPath("auth.terms.termsLink")}
                                </a>
                              </FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="privacyPolicyAccepted"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>
                                {getContentByPath("auth.terms.privacyLabel")}{" "}
                                <a
                                  href="#"
                                  className="underline underline-offset-4 hover:text-primary"
                                >
                                  {getContentByPath("auth.terms.privacyLink")}
                                </a>
                              </FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>

                    {isRecaptchaEnabled && (
                      <div className="my-4">
                        <ReCAPTCHA
                          sitekey={
                            process.env.NEXT_PUBLIC_RECAPTCHA_KEY as string
                          }
                          onChange={(token: string | null) =>
                            setCaptchaToken(token)
                          }
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="mt-6 flex gap-3">
                  {currentStep > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBack}
                      className="flex-1"
                    >
                      <ChevronLeft className="mr-2 size-4" />
                      {getContentByPath("ui.button.back")}
                    </Button>
                  )}

                  {currentStep !== STEPS.TERMS ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={!isStepValid()}
                      className="flex-1"
                    >
                      {getContentByPath("ui.button.next")}
                      <ChevronRight className="ml-2 size-4" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={
                        signupMutation.isPending ||
                        !termsAccepted ||
                        !privacyPolicyAccepted ||
                        (isRecaptchaEnabled && !captchaToken)
                      }
                      className="flex-1"
                    >
                      {signupMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          {getContentByPath("pages.register.creatingAccount")}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="mr-2 size-4" />
                          {getContentByPath("ui.button.createAccount")}
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Already have account */}
                <div className="mt-4 text-center text-sm">
                  {getContentByPath("pages.register.alreadyHaveAccount")}{" "}
                  <a
                    href="/auth/login"
                    className="underline underline-offset-4"
                  >
                    {getContentByPath("ui.button.signIn")}
                  </a>
                </div>
              </form>
            </Form>
          </div>

          {/* Image */}
          <div className="bg-muted relative hidden md:block">
            <Image
              src="https://ui.shadcn.com/placeholder.svg"
              alt="Signup illustration"
              fill
              className="object-cover dark:brightness-[0.95] dark:invert"
            />
          </div>
        </CardContent>
      </Card>

      <div className="text-muted-foreground text-center text-xs">
        {getContentByPath("auth.terms.footerText")}{" "}
        <a href="#" className="underline hover:text-primary">
          {getContentByPath("auth.terms.footerTerms")}
        </a>{" "}
        and{" "}
        <a href="#" className="underline hover:text-primary">
          {getContentByPath("auth.terms.footerPrivacy")}
        </a>
        .
      </div>
    </div>
  );
}

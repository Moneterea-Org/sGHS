import { z } from "zod";
import { getContentByPath } from "@/lib/content";

// Account type enum
export const AccountType = z.enum(["STANDARD", "BUSINESS"]);
export type AccountType = z.infer<typeof AccountType>;

// Gender enum
export const Gender = z.enum(["MALE", "FEMALE", "OTHER"]);
export type Gender = z.infer<typeof Gender>;

// Business type enum
export const BusinessType = z.enum([
  "SOLE_PROPRIETORSHIP",
  "PARTNERSHIP",
  "LIMITED_LIABILITY",
  "PUBLIC_LIMITED_COMPANY",
  "BRANCH_OF_FOREIGN_COMPANY",
  "EXTERNAL_COMPANY",
  "NGO",
  "COOPERATIVE",
  "TRUST",
  "ASSOCIATION",
]);
export type BusinessType = z.infer<typeof BusinessType>;

// Base signup schema (common fields)
const baseSignupSchema = z.object({
  email: z.string().email(getContentByPath("auth.validation.emailRequired")),
  phone: z
    .string()
    .min(1, getContentByPath("auth.validation.phoneRequired"))
    .regex(/^\+233\d{9,10}$/, getContentByPath("auth.validation.phoneFormat")),
  password: z
    .string()
    .min(8, getContentByPath("auth.validation.passwordMinLength"))
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/,
      getContentByPath("auth.validation.passwordComplexity")
    ),
  passwordConfirmation: z.string().min(1, getContentByPath("auth.validation.passwordConfirmationRequired")),
  accountType: AccountType,
  firstName: z.string().min(1, getContentByPath("auth.validation.firstNameRequired")),
  lastName: z.string().min(1, getContentByPath("auth.validation.lastNameRequired")),
  dateOfBirth: z.string().min(1, getContentByPath("auth.validation.dateOfBirthRequired")),
  termsAccepted: z.boolean().refine((val) => val === true, {
    message: getContentByPath("auth.validation.termsRequired"),
  }),
  privacyPolicyAccepted: z.boolean().refine((val) => val === true, {
    message: getContentByPath("auth.validation.privacyRequired"),
  }),
});

// Standard account schema
const standardSignupSchema = baseSignupSchema.extend({
  accountType: z.literal("STANDARD"),
});

// Business account schema
const businessSignupSchema = baseSignupSchema.extend({
  accountType: z.literal("BUSINESS"),
  businessName: z.string().min(1, getContentByPath("auth.validation.businessNameRequired")),
  registrationNumber: z.string().min(1, getContentByPath("auth.validation.registrationNumberRequired")),
  businessType: BusinessType,
  businessPhone: z
    .string()
    .min(1, getContentByPath("auth.validation.businessPhoneRequired"))
    .regex(/^\+233\d{9,10}$/, getContentByPath("auth.validation.businessPhoneFormat")),
  businessEmail: z.string().email(getContentByPath("auth.validation.businessEmailRequired")),
});

// Union schema that validates based on accountType
const signupFormSchemaUnion = z.discriminatedUnion("accountType", [
  standardSignupSchema,
  businessSignupSchema,
]);

// Add password confirmation validation to the final schema
export const signupFormSchema = signupFormSchemaUnion.refine(
  (data) => data.password === data.passwordConfirmation,
  {
    message: getContentByPath("auth.validation.passwordsDoNotMatch"),
    path: ["passwordConfirmation"],
  }
);

export type SignupFormData = z.infer<typeof signupFormSchema>;

// Type for submitting to backend (without passwordConfirmation)
export type SignupSubmitData = Omit<SignupFormData, "passwordConfirmation">;

// Type helpers for discriminated union
export type StandardSignupData = z.infer<typeof standardSignupSchema>;
export type BusinessSignupData = z.infer<typeof businessSignupSchema>;


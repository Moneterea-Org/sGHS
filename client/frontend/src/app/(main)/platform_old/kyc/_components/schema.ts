import { z } from "zod";

// Individual KYC schemas
export const IndividualPersonalInfoSchema = z.object({
  fullLegalName: z.string().min(2, "Full legal name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  nationality: z.string().min(1, "Nationality is required"),
  gender: z.string().min(1, "Gender is required"),
});

export const IndividualAddressInfoSchema = z.object({
  residentialAddress: z.string().min(10, "Residential address is required"),
  proofOfAddress: z.instanceof(File).optional(),
});

export const IndividualIdentityInfoSchema = z.object({
  idType: z.string().min(1, "ID type is required"),
  idNumber: z.string().min(1, "ID number is required"),
  idExpiryDate: z.string().optional(),
  idDocumentFront: z.instanceof(File).optional(),
  idDocumentBack: z.instanceof(File).optional(),
  selfieVerification: z.instanceof(File).optional(),
});

export const IndividualContactInfoSchema = z.object({
  emailAddress: z.string().email("Valid email address is required"),
  phoneNumber: z.string().min(10, "Valid phone number is required"),
});

export const IndividualFinancialInfoSchema = z.object({
  occupation: z.string().min(1, "Occupation is required"),
  sourceOfFunds: z.string().min(1, "Source of funds is required"),
});

export const IndividualKYCFormSchema = IndividualPersonalInfoSchema.merge(
  IndividualAddressInfoSchema,
)
  .merge(IndividualIdentityInfoSchema)
  .merge(IndividualContactInfoSchema)
  .merge(IndividualFinancialInfoSchema);

// Business KYC schemas
export const BusinessCompanyInfoSchema = z.object({
  legalEntityName: z.string().min(2, "Legal entity name is required"),
  businessRegistrationNumber: z
    .string()
    .min(1, "Business registration number is required"),
  businessType: z.string().min(1, "Business type is required"),
  taxIdentificationNumber: z
    .string()
    .min(1, "Tax identification number is required"),
});

export const BusinessAddressInfoSchema = z.object({
  registeredAddress: z.string().min(10, "Registered address is required"),
  operationalAddress: z.string().optional(),
});

export const BusinessIdentityInfoSchema = z.object({
  idType: z.string().min(1, "Representative ID type is required"),
  idNumber: z.string().min(1, "Representative ID number is required"),
  idExpiryDate: z.string().optional(),
});

export const BusinessDocumentInfoSchema = z.object({
  certificateOfIncorporation: z.instanceof(File).optional(),
  certificateToCommenceBusiness: z.instanceof(File).optional(),
  companyConstitution: z.instanceof(File).optional(),
  businessBankAccountProof: z.instanceof(File).optional(),
});

export const DirectorSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  nationality: z.string().min(1, "Nationality is required"),
  idType: z.string().min(1, "ID type is required"),
  idNumber: z.string().min(1, "ID number is required"),
  position: z.string().min(1, "Position is required"),
});

export const ShareholderSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  ownershipPercentage: z
    .number()
    .min(0)
    .max(100, "Ownership percentage must be between 0-100"),
  shareholderType: z.enum(["Individual", "Corporate"]),
});

export const AuthorizedSignatorySchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  position: z.string().min(1, "Position is required"),
  idType: z.string().min(1, "ID type is required"),
  idNumber: z.string().min(1, "ID number is required"),
});

export const BusinessPersonnelInfoSchema = z.object({
  directors: z
    .array(DirectorSchema)
    .min(1, "At least one director is required"),
  shareholders: z
    .array(ShareholderSchema)
    .min(1, "At least one shareholder is required"),
  authorizedSignatories: z
    .array(AuthorizedSignatorySchema)
    .min(1, "At least one authorized signatory is required"),
});

export const BusinessContactInfoSchema = z.object({
  contactEmail: z.string().email("Valid business email is required"),
  contactPhoneNumber: z
    .string()
    .min(10, "Valid business phone number is required"),
});

export const BusinessFinancialInfoSchema = z.object({
  sourceOfFunds: z.string().min(10, "Source of funds description is required"),
});

export const BusinessKYCFormSchema = BusinessCompanyInfoSchema.merge(
  BusinessAddressInfoSchema,
)
  .merge(BusinessIdentityInfoSchema)
  .merge(BusinessDocumentInfoSchema)
  .merge(BusinessPersonnelInfoSchema)
  .merge(BusinessContactInfoSchema)
  .merge(BusinessFinancialInfoSchema);

// Main KYC form schema
export const KYCFormSchema = z.discriminatedUnion("userType", [
  z.object({
    userType: z.literal("individual"),
    ...IndividualKYCFormSchema.shape,
  }),
  z.object({
    userType: z.literal("business"),
    ...BusinessKYCFormSchema.shape,
  }),
]);

// Compliance step schema
export const ComplianceStepSchema = z.object({
  step: z.number(),
  title: z.string(),
  description: z.string(),
  status: z.enum(["pending", "in_progress", "completed", "failed"]),
  rejectionReason: z.string().optional(),
});

// Risk level schema
export const RiskLevelSchema = z.object({
  label: z.string(),
  description: z.string(),
  color: z.enum(["green", "yellow", "red"]),
});

// KYC data schema
export const KYCDataSchema = z.object({
  kycRequirements: z.object({
    individual: z.record(z.any()),
    business: z.record(z.any()),
  }),
  complianceSteps: z.array(ComplianceStepSchema),
  riskLevels: z.record(RiskLevelSchema),
});

// Type exports
export type IndividualKYCFormData = z.infer<typeof IndividualKYCFormSchema>;
export type BusinessKYCFormData = z.infer<typeof BusinessKYCFormSchema>;
export type KYCFormData = z.infer<typeof KYCFormSchema>;
export type ComplianceStep = z.infer<typeof ComplianceStepSchema>;
export type RiskLevel = z.infer<typeof RiskLevelSchema>;
export type KYCData = z.infer<typeof KYCDataSchema>;
export type Director = z.infer<typeof DirectorSchema>;
export type Shareholder = z.infer<typeof ShareholderSchema>;
export type AuthorizedSignatory = z.infer<typeof AuthorizedSignatorySchema>;

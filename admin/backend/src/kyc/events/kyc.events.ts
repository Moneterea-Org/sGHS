/**
 * KYC Event System (Admin Backend)
 *
 * Defines all events emitted during KYC lifecycle for event-driven architecture.
 * These events enable decoupled notification, automation, and audit trail.
 *
 * Note: Submission events are emitted from client backend.
 * Approval/rejection events are emitted from admin backend.
 */

export enum KycEventType {
  // Submission events (emitted from client backend)
  SUBMITTED = 'kyc.submitted',
  RESUBMITTED = 'kyc.resubmitted',

  // Verification step events (emitted from admin backend)
  STEP_STARTED = 'kyc.step.started',
  STEP_COMPLETED = 'kyc.step.completed',
  STEP_FAILED = 'kyc.step.failed',

  // Status change events (emitted from admin backend)
  IN_PROGRESS = 'kyc.in_progress',
  APPROVED = 'kyc.approved',
  REJECTED = 'kyc.rejected',
  VERIFIED = 'kyc.verified',

  // Document events
  DOCUMENT_UPLOADED = 'kyc.document.uploaded',
  DOCUMENT_VERIFIED = 'kyc.document.verified',
  DOCUMENT_FAILED = 'kyc.document.failed',

  // Business KYC specific
  BUSINESS_SUBMITTED = 'kyc.business.submitted',
  BUSINESS_APPROVED = 'kyc.business.approved',
  BUSINESS_REJECTED = 'kyc.business.rejected',
}

export enum KycType {
  STANDARD = 'STANDARD',
  BUSINESS = 'BUSINESS',
}

export enum VerificationStep {
  // Individual KYC steps
  DOCUMENT_VALIDATION = 'documentValidation',
  FACE_MATCH = 'faceMatch',
  SANCTIONS_SCREENING = 'sanctionsScreening',
  ADDRESS_VALIDATION = 'addressValidation',
  RISK_SCORING = 'riskScoring',
  APPROVAL_AUDIT = 'approvalAudit',

  // Business KYC steps
  BUSINESS_REGISTRATION = 'businessRegistration',
  COMPANY_DOCUMENTS = 'companyDocuments',
  DIRECTORS_KYC = 'directorsKyc',
  UBO_VERIFICATION = 'uboVerification',
  BUSINESS_ADDRESS = 'businessAddress',
  SANCTIONS_AML = 'sanctionsAml',
  BUSINESS_ACTIVITY = 'businessActivity',
  RISK_ASSESSMENT = 'riskAssessment',
}

// ============================================================================
// EVENT CLASSES
// ============================================================================

export class KycSubmittedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly kycType: KycType,
    public readonly idType?: string,
    public readonly nationality?: string,
  ) {}
}

export class KycResubmittedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly kycType: KycType,
    public readonly previousStatus: string,
  ) {}
}

export class KycStepCompletedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly step: VerificationStep,
    public readonly kycType: KycType,
    public readonly progress: number,
  ) {}
}

export class KycStepFailedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly step: VerificationStep,
    public readonly kycType: KycType,
    public readonly reason: string,
  ) {}
}

export class KycApprovedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly kycType: KycType,
    public readonly reviewedBy: string,
    public readonly tier?: string,
  ) {}
}

export class KycRejectedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly kycType: KycType,
    public readonly reviewedBy: string,
    public readonly reason: string,
  ) {}
}

export class KycDocumentUploadedEvent {
  constructor(
    public readonly userId: string,
    public readonly kycRecordId: string,
    public readonly documentType: string,
    public readonly documentUrl: string,
  ) {}
}

export class BusinessKycSubmittedEvent {
  constructor(
    public readonly userId: string,
    public readonly businessKycId: string,
    public readonly businessProfileId: string,
    public readonly legalEntityName: string,
    public readonly businessType: string,
  ) {}
}

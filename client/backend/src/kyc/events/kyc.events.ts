/**
 * KYC Event System (Client Backend)
 *
 * Defines events emitted during KYC submission for event-driven architecture.
 * These events enable decoupled notification and automation.
 *
 * Note: Step events, approval/rejection events are handled in admin backend.
 */

export enum KycEventType {
  // Submission events (emitted from client backend)
  SUBMITTED = 'kyc.submitted',
  RESUBMITTED = 'kyc.resubmitted',
  BUSINESS_SUBMITTED = 'kyc.business.submitted',
}

export enum KycType {
  STANDARD = 'STANDARD',
  BUSINESS = 'BUSINESS',
}

// VerificationStep enum removed - not used in client backend
// Step-related events are handled in admin backend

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

// Step, approval, rejection, and document events removed
// These are handled in admin backend

export class BusinessKycSubmittedEvent {
  constructor(
    public readonly userId: string,
    public readonly businessKycId: string,
    public readonly businessProfileId: string,
    public readonly legalEntityName: string,
    public readonly businessType: string,
  ) {}
}

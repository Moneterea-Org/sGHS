import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  KycEventType,
  KycSubmittedEvent,
  KycResubmittedEvent,
  BusinessKycSubmittedEvent,
} from './kyc.events';
import { MailService } from '../../mail/mail.service';

/**
 * KYC Event Listeners
 *
 * Handles all KYC events for:
 * - Email notifications
 * - Analytics tracking
 * - Third-party integrations
 * - Audit logging (handled by services)
 */
@Injectable()
export class KycEventListeners {
  private readonly logger = new Logger(KycEventListeners.name);

  constructor(private readonly mailService: MailService) {}

  // ============================================================================
  // SUBMISSION EVENTS
  // ============================================================================

  @OnEvent(KycEventType.SUBMITTED)
  handleKycSubmitted(event: KycSubmittedEvent) {
    this.logger.log(
      `KYC submitted: User ${event.userId}, Type: ${event.kycType}, Record: ${event.kycRecordId}`,
    );

    try {
      // Send submission confirmation email
      this.mailService.sendKycSubmissionEmail(
        event.userId,
        event.kycType,
        event.kycRecordId,
      );

      this.logger.log(
        `Submission email sent for KYC record ${event.kycRecordId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send submission email for ${event.kycRecordId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    // TODO: Trigger automated verification workflow
    // TODO: Track analytics
  }

  @OnEvent(KycEventType.BUSINESS_SUBMITTED)
  handleBusinessKycSubmitted(event: BusinessKycSubmittedEvent) {
    this.logger.log(
      `Business KYC submitted: User ${event.userId}, Business: ${event.legalEntityName}`,
    );

    try {
      this.mailService.sendBusinessKycSubmissionEmail(
        event.userId,
        event.legalEntityName,
        event.businessKycId,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send business KYC submission email`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @OnEvent(KycEventType.RESUBMITTED)
  handleKycResubmitted(event: KycResubmittedEvent) {
    this.logger.log(
      `KYC resubmitted: User ${event.userId}, Record: ${event.kycRecordId}, Previous: ${event.previousStatus}`,
    );

    try {
      this.mailService.sendKycResubmissionEmail(
        event.userId,
        event.kycRecordId,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send resubmission email for ${event.kycRecordId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  // ============================================================================
  // NOTE: Step events and approval/rejection events are handled in admin backend
  // ============================================================================
  // The client backend only handles submission events for user notifications.
  // Step completion/failure and approval/rejection are admin backend concerns.
  // ============================================================================
}

import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  KycEventType,
  KycApprovedEvent,
  KycRejectedEvent,
  KycStepCompletedEvent,
  KycStepFailedEvent,
} from './kyc.events';
import { MailService } from '../../mail/mail.service';

/**
 * KYC Event Listeners (Admin Backend)
 *
 * Handles KYC events for admin operations:
 * - Approval/rejection email notifications
 * - Step completion/failure notifications
 * - Post-approval actions (limits, features, etc.)
 *
 * Note: Submission events are handled in client backend.
 */
@Injectable()
export class KycEventListeners {
  private readonly logger = new Logger(KycEventListeners.name);

  constructor(private readonly mailService: MailService) {}

  // ============================================================================
  // VERIFICATION STEP EVENTS
  // ============================================================================

  @OnEvent(KycEventType.STEP_COMPLETED)
  handleStepCompleted(event: KycStepCompletedEvent) {
    this.logger.log(
      `KYC step completed: ${event.step} for record ${event.kycRecordId}, Progress: ${event.progress}`,
    );

    // Send progress update email (optional - can be batched)
    if (event.progress % 2 === 0) {
      // Send at 33%, 66%, 100%
      try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call
        this.mailService.sendKycStepCompletedEmail(
          event.userId,
          event.step,
          event.progress,
          event.kycType,
        );
      } catch (error) {
        this.logger.error(
          `Failed to send progress email for ${event.kycRecordId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  @OnEvent(KycEventType.STEP_FAILED)
  handleStepFailed(event: KycStepFailedEvent) {
    this.logger.warn(
      `KYC step failed: ${event.step} for record ${event.kycRecordId}, Reason: ${event.reason}`,
    );

    // Notify user of step failure
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      this.mailService.sendKycStepFailedEmail(
        event.userId,
        event.step,
        event.reason,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send step failure email for ${event.kycRecordId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  // ============================================================================
  // APPROVAL/REJECTION EVENTS
  // ============================================================================

  @OnEvent(KycEventType.APPROVED)
  handleKycApproved(event: KycApprovedEvent) {
    this.logger.log(
      `KYC APPROVED: User ${event.userId}, Record: ${event.kycRecordId}, Tier: ${event.tier || 'N/A'}`,
    );

    try {
      // Send approval email
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      this.mailService.sendKycApprovalEmail(
        event.userId,
        event.kycRecordId,
        event.tier || '',
      );

      this.logger.log(`Approval email sent to user ${event.userId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send approval email for ${event.kycRecordId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    // TODO: Trigger post-approval actions
    // - Update user limits
    // - Grant platform features
    // - Send welcome to verified users email
  }

  @OnEvent(KycEventType.REJECTED)
  handleKycRejected(event: KycRejectedEvent) {
    this.logger.log(
      `KYC REJECTED: User ${event.userId}, Record: ${event.kycRecordId}, Reason: ${event.reason}`,
    );

    try {
      // Send rejection email with reason and instructions
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      this.mailService.sendKycRejectionEmail(
        event.userId,
        event.kycRecordId,
        event.reason,
      );

      this.logger.log(`Rejection email sent to user ${event.userId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send rejection email for ${event.kycRecordId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @OnEvent(KycEventType.BUSINESS_APPROVED)
  handleBusinessKycApproved(event: KycApprovedEvent) {
    this.logger.log(
      `Business KYC APPROVED: User ${event.userId}, Record: ${event.kycRecordId}`,
    );

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      this.mailService.sendBusinessKycApprovalEmail(
        event.userId,
        event.kycRecordId,
        event.tier || '',
      );
    } catch (error) {
      this.logger.error(
        `Failed to send business approval email`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @OnEvent(KycEventType.BUSINESS_REJECTED)
  handleBusinessKycRejected(event: KycRejectedEvent) {
    this.logger.log(
      `Business KYC REJECTED: User ${event.userId}, Reason: ${event.reason}`,
    );

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      this.mailService.sendBusinessKycRejectionEmail(
        event.userId,
        event.kycRecordId,
        event.reason,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send business rejection email`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}

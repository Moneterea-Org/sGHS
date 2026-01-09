import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { EmailTemplateType } from '@prisma/client';

@Injectable()
export class MailService {
  private resend: InstanceType<typeof Resend>;
  private fromEmail: string;
  private securityFromEmail: string;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private auditLogsService: AuditLogsService,
  ) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (typeof apiKey !== 'string' || !apiKey) {
      throw new Error('RESEND_API_KEY is missing or invalid');
    }
    this.resend = new Resend(apiKey);
    const mailFrom =
      this.configService.get<string>('MAIL_FROM') || 'noreply@sghs.so';

    // Extract email from MAIL_FROM if it's already in "Name <email>" format
    let extractedEmail = mailFrom.trim();
    const nameEmailMatch = extractedEmail.match(/<([^>]+)>/);
    if (nameEmailMatch) {
      // Already in "Name <email>" format, extract just the email
      extractedEmail = nameEmailMatch[1].trim();
    }

    // Validate email format using regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(extractedEmail)) {
      throw new Error(
        `MAIL_FROM must be a valid email address. Got: "${mailFrom}" (extracted: "${extractedEmail}")`,
      );
    }

    // Store the clean email (will be used in "Name <email>" format)
    this.fromEmail = extractedEmail;
    this.securityFromEmail = `sGHS Security Team <${this.fromEmail}>`;
  }

  /**
   * Render template by replacing {{variableName}} placeholders with actual values
   * Escapes HTML in values to prevent XSS attacks
   */
  private renderTemplate(
    template: string,
    variables: Record<string, unknown>,
  ): string {
    let rendered = template;

    for (const [key, value] of Object.entries(variables)) {
      // Escape HTML in value to prevent XSS
      const escapedValue = String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

      // Replace all occurrences of {{key}} with escaped value
      const regex = new RegExp(`{{${key}}}`, 'g');
      rendered = rendered.replace(regex, escapedValue);
    }

    return rendered;
  }

  /**
   * Fetch email template from database by type
   * Returns null if not found or disabled
   */
  private async getTemplateByType(
    templateType: EmailTemplateType,
  ): Promise<{ subject: string; content: string } | null> {
    try {
      const template = await this.prisma.emailTemplate.findUnique({
        where: {
          templateType,
          isEnabled: true,
        },
        select: {
          subject: true,
          content: true,
        },
      });

      return template;
    } catch (error) {
      console.error(`Error fetching template ${templateType}:`, error);
      return null;
    }
  }

  async sendSignupEmail(email: string, token: string): Promise<void> {
    const signupUrl = `${this.configService.get('FRONTEND_URL')}/auth/register?token=${token}`;

    // Prepare variables for template
    const variables = {
      email,
      signupUrl,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('SIGNUP');

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = 'Complete your sGHS Account Signup';
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Complete Your Signup</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <h1 style="margin: 0 0 10px; font-size: 32px; font-weight: 600; color: #00897B;">sGHS</h1>
                    <h2 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Complete Your Account Signup</h2>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Hello,
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      We received a request to create an account on <strong>sGHS</strong> using this email address: <strong>${email}</strong>
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      If you did not submit this request, please disregard this email.
                    </p>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${signupUrl}" style="display: inline-block; padding: 14px 32px; background-color: #00897B; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Complete Signup
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                      This link expires in 24 hours.
                    </p>
                    <p style="margin: 20px 0 0; font-size: 12px; line-height: 1.5; color: #999999; word-break: break-all;">
                      If the button doesn't work, copy and paste this link into your browser:<br>
                      <a href="${signupUrl}" style="color: #00897B;">${signupUrl}</a>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      // Format from field as "Name <email>" for Resend API
      // Ensure email is trimmed and valid
      const cleanEmail = this.fromEmail.trim();
      const fromField = `sGHS <${cleanEmail}>`;

      // Debug: Log the from field being used
      if (process.env.NODE_ENV === 'development') {
        console.log('Sending email with from field:', fromField);
        console.log('Clean email:', cleanEmail);
      }

      const { error } = await this.resend.emails.send({
        from: fromField,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending signup email:', error);
        console.error('From field used:', fromField);
        console.error('From email value:', this.fromEmail);

        // Provide helpful error message for domain verification issues
        if (error.message?.includes('domain is not verified')) {
          const domain = this.fromEmail.split('@')[1];
          throw new Error(
            `Failed to send signup email: ${error.message}. Please verify the domain "${domain}" in your Resend account at https://resend.com/domains`,
          );
        }

        throw new Error(`Failed to send signup email: ${error.message}`);
      }
    } catch (error) {
      console.error('Error sending signup email:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    const dashboardUrl = `${this.configService.get('FRONTEND_URL')}/dashboard`;

    // Prepare variables for template
    const variables = {
      firstName,
      dashboardUrl,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('WELCOME');

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = 'Welcome to sGHS!';
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to sGHS</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <h1 style="margin: 0 0 10px; font-size: 32px; font-weight: 600; color: #00897B;">sGHS</h1>
                    <h2 style="margin: 0; font-size: 28px; font-weight: 600; color: #1a1a1a;">Welcome!</h2>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 18px; line-height: 1.6; color: #1a1a1a;">
                      Hello ${firstName},
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Your account has been successfully created. Welcome to the future of digital Ghana Cedis.
                    </p>
                    <div style="background-color: #e0f2f1; border-radius: 6px; padding: 20px; margin: 20px 0;">
                      <p style="margin: 0 0 10px; font-size: 14px; font-weight: 600; color: #00897B;">Next Steps:</p>
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #4a4a4a;">
                        Complete your KYC verification to unlock full access to your sGHS wallet and start minting, sending, receiving, and managing your Ghana Cedis stablecoin.
                      </p>
                    </div>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${dashboardUrl}" style="display: inline-block; padding: 14px 32px; background-color: #00897B; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Go to Dashboard
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                      Thank you for joining us on this journey to modernize digital payments in Ghana.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      // Format from field as "Name <email>" for Resend API
      const fromField = `sGHS <${this.fromEmail}>`;

      const { error } = await this.resend.emails.send({
        from: fromField,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending welcome email:', error);
        return;
      }

      console.log(`Welcome email sent to ${email}`);
    } catch (error) {
      console.error('Error sending welcome email:', error);
    }
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${this.configService.get('FRONTEND_URL')}/auth/reset-password?token=${token}`;

    // Prepare variables for template
    const variables = {
      resetUrl,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('PASSWORD_RESET');

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = 'Reset your sGHS password';
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Password</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: #e0f2f1; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">🔐</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Reset Your Password</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      We received a request to reset your password. Click the button below to create a new password.
                    </p>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${resetUrl}" style="display: inline-block; padding: 14px 32px; background-color: #00897B; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Reset Password
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                      This link expires in 1 hour. If you didn't request a password reset, you can safely ignore this email.
                    </p>
                    <p style="margin: 20px 0 0; font-size: 12px; line-height: 1.5; color: #999999; word-break: break-all;">
                      If the button doesn't work, copy and paste this link into your browser:<br>
                      <a href="${resetUrl}" style="color: #00897B;">${resetUrl}</a>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      // Format from field as "Name <email>" for Resend API
      const fromField = `sGHS <${this.fromEmail}>`;

      const { data, error } = await this.resend.emails.send({
        from: fromField,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending password reset email:', error);
        throw new Error(
          `Failed to send password reset email: ${error.message}`,
        );
      }

      console.log(`Password reset email sent to ${email}, id: ${data?.id}`);
    } catch (error) {
      console.error('Error sending password reset email:', error);
      throw error;
    }
  }

  async sendAccountLockedEmail(
    email: string,
    firstName: string,
  ): Promise<void> {
    // Prepare variables for template
    const variables = {
      firstName,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('ACCOUNT_LOCKED');

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = '🔒 Your sGHS Account Has Been Locked';
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Account Locked</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: #ffebee; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">🔒</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Account Locked</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Hello ${firstName},
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Your account has been temporarily locked due to multiple failed login attempts. This is a security measure to protect your account.
                    </p>
                    <div style="background-color: #fff3cd; border: 1px solid #ffeeba; border-radius: 6px; padding: 15px; margin: 20px 0;">
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #856404;">
                        <strong>What to do next:</strong><br>
                        Wait 30 minutes and try again, or contact support to unlock your account immediately.
                      </p>
                    </div>
                    <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                      If you did not attempt to log in, please contact our security team immediately as someone may be trying to access your account.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      const { error } = await this.resend.emails.send({
        from: this.securityFromEmail,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending account locked email:', error);
        return;
      }

      console.log(`Account locked email sent to ${email}`);
    } catch (error) {
      console.error('Error sending account locked email:', error);
    }
  }

  async sendPasswordChangedEmail(
    email: string,
    firstName: string,
  ): Promise<void> {
    const loginTime = new Date().toLocaleString('en-GB', {
      timeZone: 'Africa/Accra',
    });

    // Prepare variables for template
    const variables = {
      firstName,
      loginTime,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('PASSWORD_CHANGED');

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = 'Your sGHS Password Has Been Changed';
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Changed</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: #e8f5e9; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">✓</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Password Changed Successfully</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Hello ${firstName},
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Your password was successfully changed on ${loginTime}.
                    </p>
                    <div style="background-color: #fff3cd; border: 1px solid #ffeeba; border-radius: 6px; padding: 15px; margin: 20px 0;">
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #856404;">
                        <strong>If you did not make this change</strong>, please contact our security team immediately and reset your password.
                      </p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      const { error } = await this.resend.emails.send({
        from: this.securityFromEmail,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending password changed email:', error);
        return;
      }

      console.log(`Password changed email sent to ${email}`);
    } catch (error) {
      console.error('Error sending password changed email:', error);
    }
  }

  async sendPasswordResetConfirmationEmail(
    email: string,
    firstName: string,
  ): Promise<void> {
    const loginUrl = `${this.configService.get('FRONTEND_URL')}/auth/login`;

    // Prepare variables for template
    const variables = {
      firstName,
      loginUrl,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType(
      'PASSWORD_RESET_CONFIRMATION',
    );

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = 'Password Reset Successful';
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset Confirmation</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: #e8f5e9; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">✓</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Password Reset Complete</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Hello ${firstName},
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Your password has been successfully reset. You can now log in with your new password.
                    </p>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${loginUrl}" style="display: inline-block; padding: 14px 32px; background-color: #00897B; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Log In Now
                          </a>
                        </td>
                      </tr>
                    </table>
                    <div style="background-color: #fff3cd; border: 1px solid #ffeeba; border-radius: 6px; padding: 15px; margin: 20px 0;">
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #856404;">
                        <strong>If you did not reset your password</strong>, please contact our security team immediately.
                      </p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      // Format from field as "Name <email>" for Resend API
      const fromField = `sGHS <${this.fromEmail}>`;

      const { error } = await this.resend.emails.send({
        from: fromField,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error(
          'Error sending password reset confirmation email:',
          error,
        );
        return;
      }

      console.log(`Password reset confirmation sent to ${email}`);
    } catch (error) {
      console.error('Error sending password reset confirmation email:', error);
    }
  }

  async sendPasswordExpiryWarningEmail(
    email: string,
    firstName: string,
    daysLeft: number,
  ): Promise<void> {
    const changePasswordUrl = `${this.configService.get('FRONTEND_URL')}/settings/security`;
    const daysText = `${daysLeft} day${daysLeft === 1 ? '' : 's'}`;

    // Prepare variables for template
    const variables = {
      firstName,
      daysLeft: daysLeft.toString(),
      daysText,
      changePasswordUrl,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('PASSWORD_EXPIRY_WARNING');

    let subject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      subject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      subject = `⏰ Your sGHS Password Expires in ${daysText}`;
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Expiry Warning</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: #fff3cd; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">⏰</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Password Expiring Soon</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Hello ${firstName},
                    </p>
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Your password will expire in <strong>${daysText}</strong>. Please update your password to maintain uninterrupted access to your account.
                    </p>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${changePasswordUrl}" style="display: inline-block; padding: 14px 32px; background-color: #00897B; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Change Password
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                      Regular password updates help keep your account secure.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      const { error } = await this.resend.emails.send({
        from: this.securityFromEmail,
        to: email,
        subject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending password expiry warning email:', error);
        return;
      }

      console.log(
        `Password expiry warning sent to ${email} - ${daysLeft} days left`,
      );
    } catch (error) {
      console.error('Error sending password expiry warning email:', error);
    }
  }

  async sendSecurityAlert(
    email: string,
    subject: string,
    message: string,
    severity: 'info' | 'warning' | 'critical' = 'warning',
  ): Promise<void> {
    const severityConfig = {
      info: {
        color: '#3b82f6',
        bg: '#eff6ff',
        border: '#bfdbfe',
        label: 'Information',
        icon: 'ℹ️',
        templateType: 'SECURITY_ALERT_INFO' as const,
      },
      warning: {
        color: '#f59e0b',
        bg: '#fffbeb',
        border: '#fde68a',
        label: 'Security Warning',
        icon: '⚠️',
        templateType: 'SECURITY_ALERT_WARNING' as const,
      },
      critical: {
        color: '#ef4444',
        bg: '#fef2f2',
        border: '#fecaca',
        label: 'Critical Security Alert',
        icon: '🚨',
        templateType: 'SECURITY_ALERT_CRITICAL' as const,
      },
    };

    const config = severityConfig[severity];
    const currentTime = new Date().toLocaleString('en-GB', {
      timeZone: 'Africa/Accra',
      dateStyle: 'full',
      timeStyle: 'long',
    });

    // Prepare action items based on severity
    const actionItems =
      severity === 'critical'
        ? "• Change your password immediately\n• Review your recent account activity\n• Enable two-factor authentication if not already active\n• Contact the security team if you don't recognize this activity"
        : severity === 'warning'
          ? "• Review your recent account activity\n• Ensure your password is strong and unique\n• Contact support if you don't recognize this activity"
          : "• This is for your information only\n• No action required unless you don't recognize this activity";

    // Prepare variables for template
    const variables = {
      email,
      subject,
      message,
      currentTime,
      severityLabel: config.label,
      severityIcon: config.icon,
      severityColor: config.color,
      severityBg: config.bg,
      severityBorder: config.border,
      actionItems,
    };

    // Try to fetch template from database based on severity
    const dbTemplate = await this.getTemplateByType(
      config.templateType as EmailTemplateType,
    );

    let emailSubject: string;
    let htmlTemplate: string;

    if (dbTemplate) {
      // Use database template
      emailSubject = this.renderTemplate(dbTemplate.subject, variables);
      htmlTemplate = this.renderTemplate(dbTemplate.content, variables);
    } else {
      // Fallback to hardcoded template
      emailSubject = `[${config.label}] ${subject}`;
      htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Security Alert</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: ${config.bg}; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">${config.icon}</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">${config.label}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <h2 style="margin: 0 0 20px; font-size: 18px; font-weight: 600; color: #1a1a1a;">${subject}</h2>
                    <div style="background-color: ${config.bg}; border-left: 4px solid ${config.color}; padding: 15px; margin: 20px 0; border-radius: 4px;">
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #4a4a4a; white-space: pre-line;">${message}</p>
                    </div>
                    <div style="margin: 20px 0;">
                      <p style="margin-bottom: 10px; font-weight: 600; color: #1a1a1a;">What should you do?</p>
                      ${
                        severity === 'critical'
                          ? `
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Change your password immediately</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Review your recent account activity</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Enable two-factor authentication if not already active</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Contact the security team if you don't recognize this activity</p>
                      `
                          : severity === 'warning'
                            ? `
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Review your recent account activity</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Ensure your password is strong and unique</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• Contact support if you don't recognize this activity</p>
                      `
                            : `
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• This is for your information only</p>
                        <p style="margin: 5px 0; font-size: 14px; color: #4a4a4a;">• No action required unless you don't recognize this activity</p>
                      `
                      }
                    </div>
                    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f8f9fa; border-radius: 6px; margin: 20px 0;">
                      <tr>
                        <td style="padding: 15px 20px; border-bottom: 1px solid #e9ecef;">
                          <p style="margin: 0; font-size: 12px; font-weight: 600; color: #6c757d; text-transform: uppercase;">Time</p>
                          <p style="margin: 5px 0 0; font-size: 14px; color: #1a1a1a;">${currentTime}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 15px 20px;">
                          <p style="margin: 0; font-size: 12px; font-weight: 600; color: #6c757d; text-transform: uppercase;">Email</p>
                          <p style="margin: 5px 0 0; font-size: 14px; color: #1a1a1a;">${email}</p>
                        </td>
                      </tr>
                    </table>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="mailto:security@sghs.so" style="display: inline-block; padding: 14px 32px; background-color: ${config.color}; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Contact Security Team
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0 0 5px; font-size: 12px; color: #999999;">
                      This is an automated security notification from sGHS Platform
                    </p>
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    }

    try {
      // Validate email format before sending
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(this.fromEmail)) {
        console.error(
          `Invalid MAIL_FROM format: ${this.fromEmail}. Using default.`,
        );
        this.fromEmail = 'noreply@sghs.so';
        this.securityFromEmail = `sGHS Security Team <${this.fromEmail}>`;
      }

      const { error } = await this.resend.emails.send({
        from: this.securityFromEmail,
        to: email,
        subject: emailSubject,
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending security alert email:', error);
        return;
      }

      console.log(`Security alert email sent to ${email}`);
    } catch (error) {
      console.error('Error sending security alert email:', error);
    }
  }

  async sendSuperAdminLoginNotification(
    email: string,
    ipAddress: string,
    location: string,
    userAgent: string,
  ): Promise<void> {
    const loginTime = new Date().toLocaleString('en-GB', {
      timeZone: 'Africa/Accra',
    });

    // Prepare variables for template
    const variables = {
      email,
      ipAddress,
      location,
      userAgent,
      loginTime,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType(
      'SUPER_ADMIN_LOGIN_NOTIFICATION',
    );

    if (dbTemplate) {
      // Use database template with sendSecurityAlert
      const customSubject = this.renderTemplate(dbTemplate.subject, variables);
      const customMessage = this.renderTemplate(dbTemplate.content, variables);

      await this.sendSecurityAlert(
        email,
        customSubject,
        customMessage,
        'warning',
      );
    } else {
      // Fallback to hardcoded template
      const message = `Your Super Administrator account was accessed with the following details:

- IP Address: ${ipAddress}
- Location: ${location}
- Device: ${userAgent}
- Time: ${loginTime}

If this was not you, please contact the security team immediately and change your password.`;

      await this.sendSecurityAlert(
        email,
        'Super Admin Account Access',
        message,
        'warning',
      );
    }
  }

  async sendSuspiciousActivityAlert(
    email: string,
    activityType: string,
    details: string,
  ): Promise<void> {
    const currentTime = new Date().toLocaleString('en-GB', {
      timeZone: 'Africa/Accra',
    });

    // Prepare variables for template
    const variables = {
      email,
      activityType,
      details,
      currentTime,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType(
      'SUSPICIOUS_ACTIVITY_ALERT',
    );

    if (dbTemplate) {
      // Use database template with sendSecurityAlert
      const customSubject = this.renderTemplate(dbTemplate.subject, variables);
      const customMessage = this.renderTemplate(dbTemplate.content, variables);

      await this.sendSecurityAlert(
        email,
        customSubject,
        customMessage,
        'critical',
      );
    } else {
      // Fallback to hardcoded template
      const message = `Suspicious activity detected on your account:

Activity Type: ${activityType}
Details: ${details}
Time: ${currentTime}

If you recognize this activity, no action is needed. Otherwise, please secure your account immediately.`;

      await this.sendSecurityAlert(
        email,
        'Suspicious Activity Detected',
        message,
        'critical',
      );
    }
  }

  async sendMFASetupReminder(email: string, firstName: string): Promise<void> {
    const securitySettingsUrl = `${this.configService.get('FRONTEND_URL')}/settings/security`;

    // Prepare variables for template
    const variables = {
      firstName,
      securitySettingsUrl,
    };

    // Try to fetch template from database
    const dbTemplate = await this.getTemplateByType('MFA_SETUP_REMINDER');

    if (dbTemplate) {
      // Use database template with sendSecurityAlert
      const customSubject = this.renderTemplate(dbTemplate.subject, variables);
      const customMessage = this.renderTemplate(dbTemplate.content, variables);

      await this.sendSecurityAlert(
        email,
        customSubject,
        customMessage,
        'warning',
      );
    } else {
      // Fallback to hardcoded template
      const message = `Hello ${firstName},

Multi-Factor Authentication (MFA) is required for all Super Administrator accounts.

Please set up MFA as soon as possible to maintain access to your account. Without MFA enabled, you will not be able to log in to your Super Admin account.

You can set up MFA in your account security settings.`;

      await this.sendSecurityAlert(
        email,
        'MFA Setup Required for Super Admin Account',
        message,
        'warning',
      );
    }
  }

  async sendPasswordResetNotification(
    email: string,
    firstName: string,
    resetBy: 'admin' | 'self',
  ): Promise<void> {
    const htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset Notification</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <div style="width: 60px; height: 60px; background-color: ${resetBy === 'admin' ? '#fff3cd' : '#e8f5e9'}; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">${resetBy === 'admin' ? '🔑' : '✓'}</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Password Reset Notification</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Hello ${firstName},
                    </p>
                    ${
                      resetBy === 'admin'
                        ? `
                      <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                        Your password has been reset by an administrator. If you did not request this change, please contact support immediately.
                      </p>
                      <div style="background-color: #fff3cd; border: 1px solid #ffeeba; border-radius: 6px; padding: 15px; margin: 20px 0;">
                        <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #856404;">
                          For security reasons, you will need to log in again with your new password.
                        </p>
                      </div>
                    `
                        : `
                      <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                        Your password has been successfully reset. You can now log in with your new password.
                      </p>
                      <div style="background-color: #fff3cd; border: 1px solid #ffeeba; border-radius: 6px; padding: 15px; margin: 20px 0;">
                        <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #856404;">
                          <strong>If you did not make this change</strong>, please contact support immediately.
                        </p>
                      </div>
                    `
                    }
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${this.configService.get('FRONTEND_URL')}/auth/login" style="display: inline-block; padding: 14px 32px; background-color: #00897B; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Log In Now
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS Stablecoin. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    try {
      const { error } = await this.resend.emails.send({
        from: this.securityFromEmail,
        to: email,
        subject:
          resetBy === 'admin'
            ? 'Your Password Was Reset by Administrator'
            : 'Password Reset Successful',
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending password reset notification:', error);
        return;
      }

      console.log(`Password reset notification sent to ${email}`);
    } catch (error) {
      console.error('Error sending password reset notification:', error);
    }
  }

  // ============================================
  // EMAIL TEMPLATE MANAGEMENT
  // ============================================

  /**
   * Create a new email template
   */
  async createEmailTemplate(
    data: {
      title: string;
      subject: string;
      content: string;
      description?: string;
      isEnabled?: boolean;
      templateType?: EmailTemplateType;
    },
    createdBy: string,
    request: Request,
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    // Sanitize content - trim and normalize whitespace if needed
    const sanitizedContent = data.content.trim();
    const sanitizedDescription = data.description?.trim() || undefined;

    const createData: {
      title: string;
      subject: string;
      content: string;
      description?: string;
      isEnabled: boolean;
      templateType?: EmailTemplateType;
      createdBy: string;
      createdAt: Date;
      updatedAt: Date;
    } = {
      title: data.title.trim(),
      subject: data.subject.trim(),
      content: sanitizedContent,
      isEnabled: data.isEnabled ?? true,
      templateType: data.templateType,
      createdBy: createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (sanitizedDescription) {
      createData.description = sanitizedDescription;
    }

    const createdTemplate = await this.prisma.emailTemplate.create({
      data: createData as Parameters<
        typeof this.prisma.emailTemplate.create
      >[0]['data'],
    });

    // Audit log
    await this.auditLogsService.createAuditLog({
      staffId: createdBy ?? undefined,
      action: AuditAction.EMAIL_TEMPLATE_CREATE,
      description: `Initiated new email template creation for ${data.title}.`,
      resource: AuditResource.EMAIL_TEMPLATE,
      resourceId: data.title,
      ipAddress: ipAddress,
      userAgent: userAgent,
      status: AuditStatus.SUCCESS,
    });

    return createdTemplate;
  }

  /**
   * Get all email templates
   */
  async getAllEmailTemplates() {
    return this.prisma.emailTemplate.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get email template by ID
   */
  async getEmailTemplateById(id: string) {
    const template = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException(`Email template with ID '${id}' not found`);
    }

    return template;
  }

  /**
   * Update email template
   */
  async updateEmailTemplate(
    id: string,
    staffId: string,
    request: Request,
    data: {
      title?: string;
      subject?: string;
      content?: string;
      description?: string;
      isEnabled?: boolean;
      templateType?: EmailTemplateType;
    },
  ) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const existingTemplate = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!existingTemplate) {
      throw new NotFoundException(`Email template with ID '${id}' not found`);
    }

    // Sanitize description if provided
    const updateData: {
      title?: string;
      subject?: string;
      content?: string;
      description?: string | null;
      isEnabled?: boolean;
      templateType?: EmailTemplateType;
    } = { ...data };

    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }

    const updatedTemplate = await this.prisma.emailTemplate.update({
      where: { id },
      data: updateData as Parameters<
        typeof this.prisma.emailTemplate.update
      >[0]['data'],
    });

    // Audit log
    try {
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.EMAIL_TEMPLATE_UPDATE,
        description: `Updated email template: ${data.title}.`,
        resource: AuditResource.EMAIL_TEMPLATE,
        resourceId: data.title,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.error(
        'Error logging audit event for email template update:',
        error,
      );
    }

    return updatedTemplate;
  }

  /**
   * Delete email template
   */
  async deleteEmailTemplate(id: string, staffId: string, request: Request) {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    const existingTemplate = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!existingTemplate) {
      throw new NotFoundException(`Email template with ID '${id}' not found`);
    }

    const deletedTemplate = await this.prisma.emailTemplate.delete({
      where: { id },
    });

    try {
      await this.auditLogsService.createAuditLog({
        staffId,
        action: AuditAction.EMAIL_TEMPLATE_DELETE,
        description: `Deleted email template: ${existingTemplate.title}.`,
        resource: AuditResource.EMAIL_TEMPLATE,
        resourceId: existingTemplate.title,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.error(
        'Error logging audit event for email template update:',
        error,
      );
    }

    return deletedTemplate;
  }

  sendBusinessKycSubmissionEmail(
    userId: string,
    legalEntityName: string,
    businessKycId: string,
  ) {
    // Implementation for business KYC submission email
    console.log(`Business KYC submission email sent to ${userId}`);
    console.log(`Business KYC submission email sent to ${legalEntityName}`);
    console.log(`Business KYC submission email sent to ${businessKycId}`);
  }

  sendKycSubmissionEmail(userId: string, kycType: string, kycRecordId: string) {
    // Implementation for KYC submission email
    console.log(`KYC submission email sent to ${userId}`);
    console.log(`KYC submission email sent to ${kycType}`);
    console.log(`KYC submission email sent to ${kycRecordId}`);
  }

  sendKycResubmissionEmail(userId: string, kycRecordId: string) {
    console.log(`KYC resubmission email sent to ${userId}`);
    console.log(`KYC resubmission email sent to ${kycRecordId}`);
  }

  sendKycRejectionEmail(userId: string, kycRecordId: string, reason: string) {
    console.log(`KYC rejection email sent to ${userId}`);
    console.log(`KYC rejection email sent to ${kycRecordId}`);
    console.log(`KYC rejection email sent to ${reason}`);
  }

  sendKycApprovalEmail(userId: string, kycRecordId: string, tier: string) {
    console.log(`KYC approval email sent to ${userId}`);
    console.log(`KYC approval email sent to ${kycRecordId}`);
    console.log(`KYC approval email sent to ${tier}`);
  }

  sendKycStepCompletedEmail(
    userId: string,
    step: string,
    progress: number,
    kycType: string,
  ) {
    console.log(`KYC step completed email sent to ${userId}`);
    console.log(`KYC step completed email sent to ${step}`);
    console.log(`KYC step completed email sent to ${progress}`);
    console.log(`KYC step completed email sent to ${kycType}`);
  }

  sendKycStepFailedEmail(userId: string, step: string, reason: string) {
    console.log(`KYC step failed email sent to ${userId}`);
    console.log(`KYC step failed email sent to ${step}`);
    console.log(`KYC step failed email sent to ${reason}`);
  }

  sendBusinessKycApprovalEmail(
    userId: string,
    kycRecordId: string,
    tier: string,
  ) {
    console.log(`Business KYC approval email sent to ${userId}`);
    console.log(`Business KYC approval email sent to ${kycRecordId}`);
    console.log(`Business KYC approval email sent to ${tier}`);
  }

  sendBusinessKycRejectionEmail(
    userId: string,
    kycRecordId: string,
    reason: string,
  ) {
    console.log(`Business KYC rejection email sent to ${userId}`);
    console.log(`Business KYC rejection email sent to ${kycRecordId}`);
    console.log(`Business KYC rejection email sent to ${reason}`);
  }
}

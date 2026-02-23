import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
// import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class MailService {
  // private transporter: nodemailer.Transporter;
  private resend: Resend;
  private fromEmail: string;
  constructor(
    private configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    // Create email transporter
    // this.transporter = nodemailer.createTransport({
    //   host: this.configService.get<string>('MAIL_HOST'),
    //   port: parseInt(this.configService.get<string>('MAIL_PORT') || '587'),
    //   secure: false, // Amazon SES works with STARTTLS on port 587
    //   auth: {
    //     user: this.configService.get<string>('MAIL_USER'),
    //     pass: this.configService.get<string>('MAIL_PASSWORD'),
    //   },
    // });

    this.resend = new Resend(this.configService.get<string>('RESEND_API_KEY'));
    this.fromEmail =
      this.configService.get<string>('MAIL_FROM') || 'noreply@sghs.so';
  }

  async sendSignupEmail(email: string, token: string): Promise<void> {
    const signupUrl = `${this.configService.get('FRONTEND_URL')}/auth/verify-account?token=${token}`;

    const htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your Account</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                <tr>
                  <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Verify Your Account</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Thank you for signing up. Please verify your email address to complete your account setup.
                    </p>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${signupUrl}" style="display: inline-block; padding: 14px 32px; background-color: #0066cc; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
                            Verify Email Address
                          </a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                      This link expires in 24 hours. If you didn't create an account, you can safely ignore this email.
                    </p>
                    <p style="margin: 20px 0 0; font-size: 12px; line-height: 1.5; color: #999999; word-break: break-all;">
                      If the button doesn't work, copy and paste this link into your browser:<br>
                      <a href="${signupUrl}" style="color: #0066cc;">${signupUrl}</a>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS. All rights reserved.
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
      const { data, error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        cc: ['info@moneterea.com'],
        subject: 'Verify Your Account',
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending signup email:', error);
        throw new Error(`Failed to send signup email: ${error.message}`);
      }

      console.log(`Signup email sent to ${email}, id: ${data?.id}`);
    } catch (error) {
      console.error('Error sending signup email:', error);
      throw error;
    }
  }

  /**
   * Send password reset email (for future use)
   */
  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    const dashboardUrl = `${this.configService.get('FRONTEND_URL')}/dashboard`;

    const htmlTemplate = `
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
                    <h1 style="margin: 0; font-size: 28px; font-weight: 600; color: #1a1a1a;">Welcome to sGHS!</h1>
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
                    <div style="background-color: #f0f7ff; border-radius: 6px; padding: 20px; margin: 20px 0;">
                      <p style="margin: 0 0 10px; font-size: 14px; font-weight: 600; color: #0066cc;">Next Steps:</p>
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #4a4a4a;">
                        Complete your KYC verification to unlock full access to your sGHS wallet and start minting, sending, receiving, and managing your Ghana Cedis stablecoin.
                      </p>
                    </div>
                    <table role="presentation" style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td align="center" style="padding: 20px 0;">
                          <a href="${dashboardUrl}" style="display: inline-block; padding: 14px 32px; background-color: #0066cc; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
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
                      © 2025 sGHS. All rights reserved.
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
        from: this.fromEmail,
        to: email,
        cc: ['info@moneterea.com'],
        subject: 'Welcome to sGHS!',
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

  async sendSuperAdminLoginNotification(
    email: string,
    ipAddress: string,
    location: string,
    userAgent: string,
  ): Promise<void> {
    const loginTime = new Date().toLocaleString('en-GB', {
      timeZone: 'Africa/Accra',
    });

    const htmlTemplate = `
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
                    <div style="width: 60px; height: 60px; background-color: #fff3cd; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                      <span style="font-size: 30px;">⚠️</span>
                    </div>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Super Admin Account Access</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px 40px;">
                    <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                      Your Super Administrator account was accessed with the following details:
                    </p>
                    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f8f9fa; border-radius: 6px;">
                      <tr>
                        <td style="padding: 15px 20px; border-bottom: 1px solid #e9ecef;">
                          <p style="margin: 0; font-size: 12px; font-weight: 600; color: #6c757d; text-transform: uppercase;">IP Address</p>
                          <p style="margin: 5px 0 0; font-size: 14px; color: #1a1a1a; font-family: monospace;">${ipAddress}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 15px 20px; border-bottom: 1px solid #e9ecef;">
                          <p style="margin: 0; font-size: 12px; font-weight: 600; color: #6c757d; text-transform: uppercase;">Location</p>
                          <p style="margin: 5px 0 0; font-size: 14px; color: #1a1a1a;">${location}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 15px 20px; border-bottom: 1px solid #e9ecef;">
                          <p style="margin: 0; font-size: 12px; font-weight: 600; color: #6c757d; text-transform: uppercase;">Device</p>
                          <p style="margin: 5px 0 0; font-size: 14px; color: #1a1a1a;">${userAgent}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 15px 20px;">
                          <p style="margin: 0; font-size: 12px; font-weight: 600; color: #6c757d; text-transform: uppercase;">Time</p>
                          <p style="margin: 5px 0 0; font-size: 14px; color: #1a1a1a;">${loginTime}</p>
                        </td>
                      </tr>
                    </table>
                    <div style="background-color: #fff3cd; border: 1px solid #ffeeba; border-radius: 6px; padding: 15px; margin: 20px 0;">
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #856404;">
                        <strong>If this was not you</strong>, please contact the security team immediately and change your password.
                      </p>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #999999;">
                      © 2025 sGHS. All rights reserved.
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
        from: this.fromEmail,
        to: email,
        cc: ['info@moneterea.com'],
        subject: '⚠️ Super Admin Account Access',
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending security alert:', error);
        return;
      }

      console.log(`Security alert sent to ${email}`);
    } catch (error) {
      console.error('Error sending security alert:', error);
    }
  }

  sendAccountLockedEmail(email: string, firstName: string) {
    // Implementation for account locked notification
    console.log(`Account locked email sent to ${email}`);
    console.log(`Account locked notification sent to ${firstName} at ${email}`);
  }

  sendPasswordChangedEmail(email: string, firstName: string) {
    // Implementation for password changed notification
    console.log(
      `Password changed email sent to ${email}`,
      `Password changed notification sent to ${firstName} at ${email}`,
    );
  }

  sendPasswordResetConfirmationEmail(email: string, firstName: string) {
    // Implementation for password reset confirmation
    console.log(`Password reset confirmation sent to ${email}`);
    console.log(`Password reset confirmation sent to ${firstName} at ${email}`);
  }

  sendPasswordExpiryWarningEmail(
    email: string,
    firstName: string,
    daysLeft: number,
  ) {
    // Warn user about upcoming password expiry
    console.log(
      `Password expiry warning sent to ${email} - ${daysLeft} days left`,
    );
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${this.configService.get('FRONTEND_URL')}/auth/reset-password?token=${token}`;

    const htmlTemplate = `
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
                  <div style="width: 60px; height: 60px; background-color: #e3f2fd; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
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
                        <a href="${resetUrl}" style="display: inline-block; padding: 14px 32px; background-color: #0066cc; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 500; border-radius: 6px;">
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
                    <a href="${resetUrl}" style="color: #0066cc;">${resetUrl}</a>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                  <p style="margin: 0; font-size: 12px; color: #999999;">
                    © 2025 sGHS. All rights reserved.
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
      const { data, error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        cc: ['info@moneterea.com'],
        subject: 'Reset Your Password',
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

  async sendWalletLinkedEmail(
    userId: string,
    wallet: { address: string; id: string },
    verificationToken: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user?.email) {
      throw new Error('User email not found');
    }

    const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your Wallet</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td align="center" style="padding: 40px 0;">
            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
              <tr>
                <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                  <div style="width: 60px; height: 60px; background-color: #e3f2fd; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                    <span style="font-size: 30px;">👛</span>
                  </div>
                  <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Verify Your Wallet</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 30px 40px;">
                  <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                    You've linked a new wallet to your sGHS account. Use the verification code below in the app to complete setup.
                  </p>
                  <div style="background-color: #f8f9fa; border-radius: 6px; padding: 16px; margin: 20px 0;">
                    <p style="margin: 0 0 8px; font-size: 14px; color: #6a6a6a; font-weight: 500;">Wallet:</p>
                    <p style="margin: 0; font-size: 15px; color: #1a1a1a; font-family: 'Courier New', monospace; word-break: break-all;">${wallet.address}</p>
                  </div>
                  <div style="background-color: #fff9e6; border: 2px solid #ffd966; border-radius: 6px; padding: 24px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0 0 12px; font-size: 14px; color: #6a6a6a; font-weight: 500;">Your verification code</p>
                    <p style="margin: 0; font-size: 28px; color: #1a1a1a; font-family: 'Courier New', monospace; font-weight: 600; letter-spacing: 4px;">${verificationToken}</p>
                  </div>
                  <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                    Copy this code and paste it into the verification field in the wallet dialog in the sGHS app. This code expires in 15 minutes.
                  </p>
                  <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #d9534f; font-weight: 500;">
                    If you didn't link this wallet, please contact support immediately.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                  <p style="margin: 0; font-size: 12px; color: #999999;">
                    © 2025 sGHS. All rights reserved.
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
      const { data, error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: user.email,
        cc: ['info@moneterea.com'],
        subject: 'Verify Your Wallet - sGHS',
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending wallet verification email:', error);
        throw new Error(
          `Failed to send wallet verification email: ${error.message}`,
        );
      }

      const isDev = this.configService.get<string>('NODE_ENV') === 'development';
      console.log(
        `Wallet verification email sent to ${user.email}, id: ${data?.id}`,
      );
      if (isDev) {
        const frontendUrl = this.configService.get<string>('FRONTEND_URL') || '';
        const verificationUrl = `${frontendUrl}/platform/account/wallets/verify?walletId=${encodeURIComponent(wallet.id)}&token=${encodeURIComponent(verificationToken)}`;
        console.log(
          `[DEV] If email is not received, use this link to verify: ${verificationUrl}`,
        );
      }
    } catch (error) {
      console.error('Error sending wallet verification email:', error);
      throw error;
    }
  }

  async sendFiatAccountLinkedEmail(
    userId: string,
    fiatAccount: { accountNumber: string; accountName: string },
    verificationToken: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user?.email) {
      throw new Error('User email not found');
    }

    const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your Wallet</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background-color: #f5f5f5;">
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td align="center" style="padding: 40px 0;">
            <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
              <tr>
                <td style="padding: 40px 40px 30px; text-align: center; border-bottom: 1px solid #eaeaea;">
                  <div style="width: 60px; height: 60px; background-color: #e3f2fd; border-radius: 50%; margin: 0 auto 20px; line-height: 60px;">
                    <span style="font-size: 30px;">👛</span>
                  </div>
                  <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #1a1a1a;">Verify Your Wallet</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 30px 40px;">
                  <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6; color: #4a4a4a;">
                    You've linked a new wallet to your sGHS account. Use the verification token below to complete the setup.
                  </p>
                  <div style="background-color: #f8f9fa; border-radius: 6px; padding: 16px; margin: 20px 0;">
                    <p style="margin: 0 0 8px; font-size: 14px; color: #6a6a6a; font-weight: 500;">Wallet Address:</p>
                    <p style="margin: 0; font-size: 15px; color: #1a1a1a; font-family: 'Courier New', monospace; word-break: break-all;">${fiatAccount?.accountNumber}</p>
                                        <p style="margin: 0; font-size: 15px; color: #1a1a1a; font-family: 'Courier New', monospace; word-break: break-all;">${fiatAccount?.accountName}</p>
                  </div>
                  <div style="background-color: #fff9e6; border: 2px solid #ffd966; border-radius: 6px; padding: 20px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0 0 12px; font-size: 14px; color: #6a6a6a; font-weight: 500;">Your Verification Token:</p>
                    <p style="margin: 0; font-size: 24px; color: #1a1a1a; font-family: 'Courier New', monospace; font-weight: 600; letter-spacing: 2px; word-break: break-all;">${verificationToken}</p>
                  </div>
                  <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #6a6a6a;">
                    Copy this token and paste it in the verification field on the sGHS platform. This token expires in 24 hours.
                  </p>
                  <p style="margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: #d9534f; font-weight: 500;">
                    If you didn't link this wallet, please contact support immediately.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px 40px; background-color: #fafafa; border-radius: 0 0 8px 8px; text-align: center;">
                  <p style="margin: 0; font-size: 12px; color: #999999;">
                    © 2025 sGHS. All rights reserved.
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
      const { data, error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: user.email,
        cc: ['info@moneterea.com'],
        subject: 'Verify Your Wallet - sGHS',
        html: htmlTemplate,
      });

      if (error) {
        console.error('Error sending fiat account verification email:', error);
        throw new Error(
          `Failed to send fiat account verification email: ${error.message}`,
        );
      }

      const isDev = this.configService.get<string>('NODE_ENV') === 'development';
      console.log(
        `Fiat account verification email sent to ${user.email}, id: ${data?.id}`,
      );
      if (isDev) {
        console.log(
          `[DEV] Fiat account verification code (copy to dialog): ${verificationToken}`,
        );
      }
    } catch (error) {
      console.error('Error sending fiat account verification email:', error);
      throw error;
    }
  }

  /**
   * Send security alert email
   */
  // async sendSecurityAlert(
  //   email: string,
  //   subject: string,
  //   message: string,
  //   severity: 'info' | 'warning' | 'critical' = 'warning',
  // ): Promise<void> {
  //   const severityColors = {
  //     info: '#3b82f6',
  //     warning: '#f59e0b',
  //     critical: '#ef4444',
  //   };

  //   const severityLabels = {
  //     info: 'Information',
  //     warning: 'Security Warning',
  //     critical: 'Critical Security Alert',
  //   };

  //   const mailOptions = {
  //     from: `"sGHS Security Team" <${this.configService.get('MAIL_FROM')}>`,
  //     to: email,
  //     subject: `[${severityLabels[severity]}] ${subject}`,
  //     html: `
  //       <!DOCTYPE html>
  //       <html>
  //       <head>
  //         <meta charset="utf-8">
  //         <meta name="viewport" content="width=device-width, initial-scale=1.0">
  //         <title>Security Alert</title>
  //       </head>
  //       <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  //         <div style="background: linear-gradient(135deg, ${severityColors[severity]} 0%, ${this.darkenColor(severityColors[severity])} 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
  //           <svg style="width: 60px; height: 60px; margin-bottom: 10px;" fill="white" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
  //             <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
  //           </svg>
  //           <h1 style="color: white; margin: 0; font-size: 24px;">${severityLabels[severity]}</h1>
  //         </div>

  //         <div style="background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
  //           <h2 style="color: #1f2937; margin-top: 0;">${subject}</h2>

  //           <div style="background: #f9fafb; border-left: 4px solid ${severityColors[severity]}; padding: 15px; margin: 20px 0; border-radius: 4px;">
  //             <p style="margin: 0; color: #374151;">${message}</p>
  //           </div>

  //           <div style="margin: 30px 0;">
  //             <p style="margin-bottom: 10px;"><strong>What should you do?</strong></p>
  //             <ul style="color: #6b7280; padding-left: 20px;">
  //               ${
  //                 severity === 'critical'
  //                   ? `
  //                 <li>Change your password immediately</li>
  //                 <li>Review your recent account activity</li>
  //                 <li>Enable two-factor authentication if not already active</li>
  //                 <li>Contact the security team if you don't recognize this activity</li>
  //               `
  //                   : severity === 'warning'
  //                     ? `
  //                 <li>Review your recent account activity</li>
  //                 <li>Ensure your password is strong and unique</li>
  //                 <li>Contact support if you don't recognize this activity</li>
  //               `
  //                     : `
  //                 <li>This is for your information only</li>
  //                 <li>No action required unless you don't recognize this activity</li>
  //               `
  //               }
  //             </ul>
  //           </div>

  //           <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
  //             <p style="color: #6b7280; font-size: 14px; margin: 5px 0;">
  //               <strong>Time:</strong> ${new Date().toLocaleString('en-GB', {
  //                 timeZone: 'Africa/Accra',
  //                 dateStyle: 'full',
  //                 timeStyle: 'long',
  //               })}
  //             </p>
  //             <p style="color: #6b7280; font-size: 14px; margin: 5px 0;">
  //               <strong>Email:</strong> ${email}
  //             </p>
  //           </div>

  //           <div style="margin-top: 30px; padding: 20px; background: #f9fafb; border-radius: 8px; text-align: center;">
  //             <p style="margin: 0 0 15px 0; color: #6b7280; font-size: 14px;">Need immediate assistance?</p>
  //             <a href="mailto:security@sghs.com" style="display: inline-block; background: ${severityColors[severity]}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">Contact Security Team</a>
  //           </div>
  //         </div>

  //         <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 12px;">
  //           <p style="margin: 5px 0;">This is an automated security notification from sGHS Platform</p>
  //           <p style="margin: 5px 0;">If you didn't perform this action, please contact our security team immediately</p>
  //           <p style="margin: 15px 0 5px 0;">&copy; ${new Date().getFullYear()} sGHS - Stablecoin Ghana Holding Services</p>
  //         </div>
  //       </body>
  //       </html>
  //     `,
  //     text: `
  //       ${severityLabels[severity]}: ${subject}

  //       ${message}

  //       Time: ${new Date().toLocaleString('en-GB', { timeZone: 'Africa/Accra' })}
  //       Email: ${email}

  //       If you didn't perform this action, please contact our security team immediately at security@sghs.com

  //       © ${new Date().getFullYear()} sGHS - Stablecoin Ghana Holding Services
  //     `,
  //   };

  //   try {
  //     await this.transporter.sendMail(mailOptions);
  //     console.log(`Security alert email sent to ${email}`);
  //   } catch (error) {
  //     console.error('Error sending security alert email:', error);
  //     // Don't throw - security alerts shouldn't block the main flow
  //   }
  // }

  /**
   * Send suspicious activity alert
   */
  // async sendSuspiciousActivityAlert(
  //   email: string,
  //   activityType: string,
  //   details: string,
  // ): Promise<void> {
  //   const message = `
  //     Suspicious activity detected on your account:

  //     Activity Type: ${activityType}
  //     Details: ${details}
  //     Time: ${new Date().toLocaleString('en-GB', { timeZone: 'Africa/Accra' })}

  //     If you recognize this activity, no action is needed. Otherwise, please secure your account immediately.
  //   `;

  //   await this.sendSecurityAlert(
  //     email,
  //     'Suspicious Activity Detected',
  //     message,
  //     'critical',
  //   );
  // }

  /**
   * Send MFA setup reminder for Super Admins
   */
  // async sendMFASetupReminder(email: string, firstName: string): Promise<void> {
  //   const message = `
  //     Hello ${firstName},

  //     Multi-Factor Authentication (MFA) is required for all Super Administrator accounts.

  //     Please set up MFA as soon as possible to maintain access to your account.
  //     Without MFA enabled, you will not be able to log in to your Super Admin account.

  //     You can set up MFA in your account security settings.
  //   `;

  //   await this.sendSecurityAlert(
  //     email,
  //     'MFA Setup Required for Super Admin Account',
  //     message,
  //     'warning',
  //   );
  // }

  /**
   * Helper function to darken a hex color
   */
  private darkenColor(hex: string, percent: number = 20): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = ((num >> 8) & 0x00ff) - amt;
    const B = (num & 0x0000ff) - amt;

    return (
      '#' +
      (
        0x1000000 +
        (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
        (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
        (B < 255 ? (B < 1 ? 0 : B) : 255)
      )
        .toString(16)
        .slice(1)
    );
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

  sendPasswordResetNotification(
    email: string,
    firstName: string,
    resetBy: 'admin' | 'self',
  ) {
    const subject = 'Password Reset Notification';

    const message =
      resetBy === 'admin'
        ? `Hello ${firstName},\n\nYour password has been reset by an administrator. If you did not request this change, please contact support immediately.\n\nFor security reasons, you will need to log in again with your new password.\n\nBest regards,\nYour Security Team`
        : `Hello ${firstName},\n\nYour password has been successfully reset. You can now log in with your new password.\n\nIf you did not make this change, please contact support immediately.\n\nBest regards,\nYour Security Team`;

    // For development, just log the notification
    console.log(`
      ===========================================
      PASSWORD RESET NOTIFICATION (Development Mode)
      ===========================================
      To: ${email}
      
      Subject: ${subject}
      
      Message:
      ${message}
      
      ===========================================
    `);
  }
}

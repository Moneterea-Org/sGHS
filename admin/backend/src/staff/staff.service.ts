import {
  BadRequestException,
  NotFoundException,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  UpdateStaffDto,
  StaffResponseDto,
  StaffListItemDto,
  StaffDocumentDto,
  UploadStaffDocumentDto,
} from './dto/staff.dto';
import { StaffMapper } from './staff.mapper';
import { PrismaService } from 'src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { MailService } from 'src/mail/mail.service';
import { DocumentsService } from 'src/documents/documents.service';
import * as bcrypt from 'bcrypt';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { Request } from 'express';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import { Prisma } from '@prisma/client';

@Injectable()
export class StaffService {
  // Password expiry in days
  private static readonly PASSWORD_EXPIRY_DAYS: number = 90;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailService: MailService,
    private auditLogsService: AuditLogsService,
    private documentsService: DocumentsService,
  ) {}

  /**
   * Retrieves all staff members, ordered by creation date descending.
   * @returns An array of StaffResponseDto representing all staff members.
   */
  async findAll(): Promise<StaffListItemDto[]> {
    const staffList = await this.prisma.staff.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        status: true,
        profileImage: true,
        lastLogin: true,
        createdAt: true,
        role: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
            permissions: {
              select: {
                permission: {
                  select: {
                    id: true,
                    name: true,
                    value: true,
                    resource: true,
                    action: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return staffList.map((staff) => StaffMapper.toListItemDto(staff));
  }

  /**
   * Retrieves a single staff member by ID.
   * @param id The ID of the staff member.
   * @returns The staff member as a StaffResponseDto.
   */
  async findOne(id: string): Promise<StaffResponseDto> {
    const staff = await this.prisma.staff.findUnique({
      where: { id },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    });

    if (!staff) {
      throw new NotFoundException(`Staff member with id ${id} not found`);
    }

    return StaffMapper.toResponseDto(staff);
  }

  /**
   * Retrieves staff documents for a staff member.
   * @param staffId The ID of the staff member.
   * @returns Array of StaffDocumentDto.
   */
  async getDocuments(staffId: string): Promise<StaffDocumentDto[]> {
    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      select: { id: true },
    });

    if (!staff) {
      throw new NotFoundException(`Staff member with id ${staffId} not found`);
    }

    const documents = await this.prisma.staffDocument.findMany({
      where: { staffId },
      orderBy: { uploadDate: 'desc' },
    });

    return documents.map((doc) => ({
      id: doc.id,
      staffId: doc.staffId,
      name: doc.name,
      type: doc.type,
      status: doc.status,
      uploadDate: doc.uploadDate.toISOString(),
      expiryDate: doc.expiryDate?.toISOString(),
      fileSize: doc.fileSize,
      fileType: doc.fileType,
      fileUrl: doc.fileUrl ?? undefined,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    }));
  }

  /**
   * Uploads a staff document and creates a staff document record.
   * @param staffId The ID of the staff member.
   * @param file Uploaded document file.
   * @param dto Document metadata.
   */
  async uploadDocument(
    staffId: string,
    file: Express.Multer.File,
    dto: UploadStaffDocumentDto,
  ): Promise<StaffDocumentDto> {
    if (!file) {
      throw new BadRequestException('No document provided');
    }

    const staff = await this.prisma.staff.findUnique({
      where: { id: staffId },
      select: { id: true },
    });

    if (!staff) {
      throw new NotFoundException(`Staff member with id ${staffId} not found`);
    }

    const fileUrl = await this.documentsService.uploadImageDocument(file);

    const fileSizeMb = Math.max(file.size / (1024 * 1024), 0.01);
    const formattedSize = `${fileSizeMb.toFixed(2)} MB`;

    const document = await this.prisma.staffDocument.create({
      data: {
        staffId,
        name: dto.name ?? file.originalname,
        type: dto.type,
        status: dto.status,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
        fileSize: formattedSize,
        fileType: file.mimetype,
        fileUrl,
      },
    });

    return {
      id: document.id,
      staffId: document.staffId,
      name: document.name,
      type: document.type,
      status: document.status,
      uploadDate: document.uploadDate.toISOString(),
      expiryDate: document.expiryDate?.toISOString(),
      fileSize: document.fileSize,
      fileType: document.fileType,
      fileUrl: document.fileUrl ?? undefined,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
    };
  }

  /**
   * Updates a staff member's details.
   * NOTE: Permissions for *who* can update *whom* are handled by PermissionsGuard.
   * The service level logic here focuses on checking if the updating user
   * has permissions to modify sensitive role/status fields, regardless of whether
   * they are updating themselves or another staff member.
   * @param updatedBy The ID of the staff member performing the update (for auditing).
   * @param updatingId The ID of the staff member whose record is being updated.
   * @param dto The data transfer object containing updated staff details.
   * @param request The express request object for IP/User-Agent extraction.
   * @returns The updated staff member as a StaffResponseDto.
   */
  async updateProfile(
    updatingId: string,
    dto: UpdateStaffDto,
    request: Request,
    updatedBy?: string,
  ): Promise<StaffResponseDto> {
    // Extract IP address and User-Agent for auditing
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    let originalStaff: Awaited<
      ReturnType<PrismaService['staff']['findUnique']>
    >;

    try {
      // Fetch the staff member to update (original data for diffing)
      originalStaff = await this.prisma.staff.findUnique({
        where: { id: updatingId },
      });

      if (!originalStaff) {
        throw new NotFoundException(
          `Staff member with id ${updatingId} not found`,
        );
      }

      // Prepare update data
      const updateData: Prisma.StaffUpdateInput = {
        // Basic fields - everyone can update these
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        phone: dto.phone,
        address: dto.address,

        // Emergency contact
        emergencyContactName: dto.emergencyContactName,
        emergencyContactRelationship: dto.emergencyContactRelationship,
        emergencyContactPhone: dto.emergencyContactPhone,

        // Employment details
        employeeId: dto.employeeId,
        hireDate: dto.hireDate ? new Date(dto.hireDate) : undefined,
        salary: dto.salary,
        contractType: dto.contractType,
        workLocation: dto.workLocation,

        // Profile
        bio: dto.bio,

        // Tracking
        updatedAt: new Date(),
        updatedBy: updatedBy,
      };

      // Remove undefined values to avoid overwriting with null
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      // Perform the update
      const updatedStaff = await this.prisma.staff.update({
        where: { id: updatingId },
        data: updateData,
        include: {
          role: {
            include: {
              permissions: { include: { permission: true } },
            },
          },
        },
      });

      // Prepare Audit Log description with changed fields
      const changedFields = Object.keys(updateData).filter(
        (key) => originalStaff && updateData[key] !== originalStaff[key],
      );
      const auditDescription =
        changedFields.length > 0
          ? `Staff record updated for ${updatedStaff.firstName} ${updatedStaff.lastName}. Fields changed: ${changedFields.join(', ')}.`
          : `Staff record update called for ${updatedStaff.firstName} ${updatedStaff.lastName} but no fields were modified.`;

      // Create primary Audit Log
      await this.auditLogsService.createAuditLog({
        staffId: updatedBy || updatingId,
        action: AuditAction.STAFF_UPDATE,
        description: auditDescription,
        resource: AuditResource.STAFF,
        resourceId: updatingId,
        ipAddress: ipAddress, // USED extracted IP
        userAgent: userAgent, // USED extracted UserAgent
        status: AuditStatus.SUCCESS,
      });

      // Create recent activity log entry for the ACTOR
      await this.prisma.recentActivity.create({
        data: {
          staffId: updatedBy ?? updatingId,
          type: 'UPDATE',
          description: `Updated staff record for ${updatedStaff.firstName} ${updatedStaff.lastName}.`,
          timestamp: new Date(),
          icon: 'edit',
        },
      });

      return StaffMapper.toResponseDto(updatedStaff);
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException ||
        error instanceof UnauthorizedException
      ) {
        // Log the failed update attempt
        await this.auditLogsService.createAuditLog({
          staffId: updatedBy || updatingId,
          action: AuditAction.STAFF_UPDATE,
          description: `Failed to update staff ID ${updatingId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          resource: AuditResource.STAFF,
          resourceId: updatingId,
          ipAddress: ipAddress, // USED extracted IP
          userAgent: userAgent, // USED extracted UserAgent
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        typeof error.code === 'string'
      ) {
        if (error.code === 'P2025') {
          throw new NotFoundException(
            `Resource not found: Staff member with id ${updatingId} or provided Role ID.`,
          );
        }
        if (error.code === 'P2002') {
          throw new BadRequestException(
            'A staff member with this email or employee ID already exists',
          );
        }
      }

      if (error instanceof Error) {
        console.error('Update staff error:', error.message, error.stack);
      } else {
        console.error('Update staff error:', error);
      }
      throw new BadRequestException('Failed to update staff member');
    }
  }
  /**
   * Update staff member by admin
   */
  async updateByAdmin(
    updatingId: string,
    dto: UpdateStaffDto,
    request: Request,
    updatedBy?: string,
  ): Promise<StaffResponseDto> {
    // Extract IP address and User-Agent for auditing
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
    let originalStaff: Awaited<
      ReturnType<PrismaService['staff']['findUnique']>
    >;

    try {
      // Fetch the staff member to update (original data for diffing)
      originalStaff = await this.prisma.staff.findUnique({
        where: { id: updatingId },
      });

      if (!originalStaff) {
        throw new NotFoundException(
          `Staff member with id ${updatingId} not found`,
        );
      }

      // Fetch the user performing the update's role details
      const updatingUserWithRole = await this.prisma.staff.findUnique({
        where: { id: updatedBy },
        select: {
          role: {
            select: {
              name: true,
              type: true,
            },
          },
        },
      });

      if (!updatingUserWithRole || !updatingUserWithRole.role) {
        throw new UnauthorizedException('Updating user role not found');
      }

      // Prepare update data
      const updateData: Prisma.StaffUpdateInput = {
        // Basic fields - everyone can update these
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        phone: dto.phone,
        address: dto.address,

        // Emergency contact
        emergencyContactName: dto.emergencyContactName,
        emergencyContactRelationship: dto.emergencyContactRelationship,
        emergencyContactPhone: dto.emergencyContactPhone,

        // Employment details
        employeeId: dto.employeeId,
        hireDate: dto.hireDate ? new Date(dto.hireDate) : undefined,
        salary: dto.salary,
        contractType: dto.contractType,
        workLocation: dto.workLocation,

        // Profile
        bio: dto.bio,

        // Tracking
        updatedAt: new Date(),
        updatedBy: updatedBy,
      };

      // Remove undefined values to avoid overwriting with null
      Object.keys(updateData).forEach((key) => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      // Perform the update
      const updatedStaff = await this.prisma.staff.update({
        where: { id: updatingId },
        data: updateData,
        include: {
          role: {
            include: {
              permissions: { include: { permission: true } },
            },
          },
        },
      });

      // Prepare Audit Log description with changed fields
      const changedFields = Object.keys(updateData).filter(
        (key) => originalStaff && updateData[key] !== originalStaff[key],
      );
      const auditDescription =
        changedFields.length > 0
          ? `Staff record updated for ${updatedStaff.firstName} ${updatedStaff.lastName}. Fields changed: ${changedFields.join(', ')}.`
          : `Staff record update called for ${updatedStaff.firstName} ${updatedStaff.lastName} but no fields were modified.`;

      // Create primary Audit Log
      await this.auditLogsService.createAuditLog({
        staffId: updatedBy || updatingId,
        action: AuditAction.STAFF_UPDATE,
        description: auditDescription,
        resource: AuditResource.STAFF,
        resourceId: updatingId,
        ipAddress: ipAddress, // USED extracted IP
        userAgent: userAgent, // USED extracted UserAgent
        status: AuditStatus.SUCCESS,
      });

      // Create recent activity log entry for the ACTOR
      await this.prisma.recentActivity.create({
        data: {
          staffId: updatedBy ?? updatingId,
          type: 'UPDATE',
          description: `Updated staff record for ${updatedStaff.firstName} ${updatedStaff.lastName}.`,
          timestamp: new Date(),
          icon: 'edit',
        },
      });

      return StaffMapper.toResponseDto(updatedStaff);
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException ||
        error instanceof UnauthorizedException
      ) {
        // Log the failed update attempt
        await this.auditLogsService.createAuditLog({
          staffId: updatedBy || updatingId,
          action: AuditAction.STAFF_UPDATE,
          description: `Failed to update staff ID ${updatingId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          resource: AuditResource.STAFF,
          resourceId: updatingId,
          ipAddress: ipAddress, // USED extracted IP
          userAgent: userAgent, // USED extracted UserAgent
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        typeof error.code === 'string'
      ) {
        if (error.code === 'P2025') {
          throw new NotFoundException(
            `Resource not found: Staff member with id ${updatingId} or provided Role ID.`,
          );
        }
        if (error.code === 'P2002') {
          throw new BadRequestException(
            'A staff member with this email or employee ID already exists',
          );
        }
      }

      if (error instanceof Error) {
        console.error('Update staff error:', error.message, error.stack);
      } else {
        console.error('Update staff error:', error);
      }
      throw new BadRequestException('Failed to update staff member');
    }
  }

  /**
   * Updates the profile picture URL of a staff member.
   * @param staffId The ID of the staff member.
   * @param profilePictureUrl The new profile picture URL.
   * @param request The express request object for IP/User-Agent extraction.
   * @returns The updated staff member as a StaffResponseDto.
   */
  async updateProfilePicture(
    staffId: string,
    profilePictureUrl: string,
    request: Request,
  ): Promise<StaffResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      const updatedStaff = await this.prisma.staff.update({
        where: { id: staffId },
        data: {
          profileImage: profilePictureUrl,
          updatedAt: new Date(),
        },
        include: {
          role: {
            include: {
              permissions: { include: { permission: true } },
            },
          },
        },
      });

      // Create Audit Log (Success)
      await this.auditLogsService.createAuditLog({
        staffId: staffId,
        action: AuditAction.STAFF_UPDATE,
        description: `Profile image updated successfully.`,
        resource: AuditResource.STAFF,
        resourceId: staffId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.SUCCESS,
      });

      // Create recent activity log entry
      await this.prisma.recentActivity.create({
        data: {
          staffId,
          type: 'UPDATE',
          description: `Profile image updated.`,
          timestamp: new Date(),
          icon: 'image',
        },
      });

      return StaffMapper.toResponseDto(updatedStaff);
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          // Log the failed attempt BEFORE throwing the exception
          await this.auditLogsService.createAuditLog({
            staffId: staffId,
            action: AuditAction.STAFF_UPDATE,
            description: `Profile image update failed: Staff member not found.`,
            resource: AuditResource.STAFF,
            resourceId: staffId,
            ipAddress: ipAddress,
            userAgent: userAgent,
            status: AuditStatus.FAILED,
          });
          throw new NotFoundException(
            `Staff member with id ${staffId} not found`,
          );
        }
      }

      // Log generic failure
      await this.auditLogsService.createAuditLog({
        staffId: staffId,
        action: AuditAction.STAFF_UPDATE,
        description: `Profile image update failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }.`,
        resource: AuditResource.STAFF,
        resourceId: staffId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.FAILED,
      });

      if (error instanceof Error) {
        console.error(
          'Update profile picture error:',
          error.message,
          error.stack,
        );
      } else {
        console.error('Update profile picture error:', error);
      }
      throw new BadRequestException('Failed to update profile picture');
    }
  }

  /**
   * Allows an authenticated staff member to change their password, requiring the current password.
   * Logic includes current password verification, policy enforcement, transaction, session invalidation, and auditing.
   * @param staffId The ID of the authenticated staff member.
   * @param dto Contains currentPassword and newPassword.
   * @param request The express request object for IP/User-Agent extraction.
   */
  async changePassword(
    staffId: string,
    dto: { currentPassword: string; newPassword: string },
    request: Request,
  ): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // Password Policy Enforcement for new password
      if (
        dto.newPassword.length < 12 ||
        !/\d/.test(dto.newPassword) ||
        !/[a-zA-Z]/.test(dto.newPassword)
      ) {
        throw new BadRequestException(
          'New password complexity failed. Password must be at least 12 characters and include both letters and numbers.',
        );
      }

      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(dto.newPassword, saltRounds);

      await this.prisma.$transaction(async (tx) => {
        // Lookup staff to get current hash and password history
        const staff = await tx.staff.findUnique({
          where: { id: staffId },
          select: {
            id: true,
            password: true,
            passwordHistory: true, // Add password history
          },
        });

        if (!staff) {
          throw new NotFoundException(
            `Staff member with id ${staffId} not found`,
          );
        }

        // Critical: Verify Current Password
        const isCurrentPasswordValid = await bcrypt.compare(
          dto.currentPassword,
          staff.password,
        );

        if (!isCurrentPasswordValid) {
          await tx.auditLog.create({
            data: {
              staffId: staff.id,
              action: 'SECURITY_ALERT',
              description: `Failed password change attempt (incorrect current password).`,
              resource: 'staff',
              resourceId: staff.id,
              timestamp: new Date(),
              ipAddress: ipAddress,
              userAgent: userAgent,
              status: 'failed',
            },
          });
          throw new BadRequestException('Current password is incorrect');
        }

        // Password History Check (New vs Current)
        const isSameAsCurrent = await bcrypt.compare(
          dto.newPassword,
          staff.password,
        );
        if (isSameAsCurrent) {
          throw new BadRequestException(
            'New password cannot be the same as the current password.',
          );
        }

        // Password History Check (New vs Last 5 passwords)
        if (staff.passwordHistory && staff.passwordHistory.length > 0) {
          for (const oldPasswordHash of staff.passwordHistory) {
            const matchesOldPassword = await bcrypt.compare(
              dto.newPassword,
              oldPasswordHash,
            );
            if (matchesOldPassword) {
              throw new BadRequestException(
                'New password cannot be the same as any of your last 5 passwords.',
              );
            }
          }
        }

        // Update password history: add current password, keep last 5
        const updatedPasswordHistory = [
          ...(staff.passwordHistory || []),
          staff.password,
        ].slice(-5);

        // Calculate password expiry (90 days from now)
        const passwordExpiry = new Date();
        passwordExpiry.setDate(passwordExpiry.getDate() + 90);

        // Update Staff Record
        await tx.staff.update({
          where: { id: staffId },
          data: {
            password: hashedNewPassword,
            passwordHistory: updatedPasswordHistory, // Update history
            passwordExpiry: passwordExpiry, // Set expiry
            updatedAt: new Date(),
            lastPasswordChange: new Date(),
            tokenVersion: { increment: 1 },
          },
        });

        // Audit Logging (Success)
        await this.auditLogsService.createAuditLog({
          staffId: staffId,
          action: AuditAction.STAFF_UPDATE,
          description: `Password successfully changed by authenticated staff member.`,
          resource: AuditResource.STAFF,
          resourceId: staffId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });

        // Activity Log for actor
        await tx.recentActivity.create({
          data: {
            staffId: staffId,
            type: 'SECURITY_UPDATE',
            description: `Password successfully changed.`,
            timestamp: new Date(),
            icon: 'lock-change',
          },
        });
      });
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      // Generic error logging and re-throwing
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        console.error(
          'Prisma error during password change:',
          error.code,
          error.message,
        );
        await this.auditLogsService.createAuditLog({
          staffId: staffId,
          action: AuditAction.STAFF_UPDATE,
          description: `Password change failed: Database error.`,
          resource: AuditResource.STAFF,
          resourceId: staffId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
        throw new InternalServerErrorException(
          'Database operation failed during password change.',
        );
      }

      if (error instanceof Error) {
        console.error(
          'Generic change password error:',
          error.message,
          error.stack,
        );
      } else {
        console.error('Unknown change password error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete password change due to a server error.',
      );
    }
  }

  /**
   * Resets a staff member's password without requiring the current password.
   * @param staffId The ID of the staff member whose password is being reset.
   * @param newPassword The new password to set.
   * @param request The express request object for IP/User-Agent extraction.
   */
  async resetPassword(
    staffId: string,
    newPassword: string,
    request: Request,
    resetBy?: string, // Admin who is resetting the password
  ): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      // Password Policy Enforcement
      if (
        newPassword.length < 12 ||
        !/\d/.test(newPassword) ||
        !/[a-zA-Z]/.test(newPassword)
      ) {
        throw new BadRequestException(
          'Password complexity failed. Password must be at least 12 characters and include both letters and numbers.',
        );
      }

      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      const passwordExpiryDate = new Date();
      passwordExpiryDate.setDate(
        passwordExpiryDate.getDate() + StaffService.PASSWORD_EXPIRY_DAYS,
      );

      await this.prisma.$transaction(async (tx) => {
        // Lookup staff to get current hash
        const staff = await tx.staff.findUnique({
          where: { id: staffId },
          select: {
            id: true,
            password: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        });

        if (!staff) {
          await this.auditLogsService.createAuditLog({
            staffId: resetBy || staffId,
            action: AuditAction.STAFF_UPDATE,
            description: `Password reset failed: Staff ID ${staffId} not found`,
            resource: AuditResource.STAFF,
            resourceId: staffId,
            ipAddress: ipAddress,
            userAgent: userAgent,
            status: AuditStatus.FAILED,
          });
          throw new NotFoundException(
            `Staff member with id ${staffId} not found`,
          );
        }

        // NOTE: Not need to check history when admin resets password

        // Update Staff Record
        await tx.staff.update({
          where: { id: staffId },
          data: {
            password: hashedNewPassword,
            updatedAt: new Date(),
            lastPasswordChange: new Date(),
            passwordExpiry: passwordExpiryDate,
            updatedBy: resetBy,
            tokenVersion: { increment: 1 },
            failedLoginAttempts: 0,
            accountLocked: false,
          },
        });

        // Log successful password reset
        await this.auditLogsService.createAuditLog({
          staffId: resetBy || staff.id,
          action: AuditAction.PASSWORD_RESET,
          description: resetBy
            ? `Admin reset password for ${staff.firstName} ${staff.lastName} (ID: ${staffId})`
            : `Password reset successfully for ${staff.firstName} ${staff.lastName}`,
          resource: AuditResource.STAFF,
          resourceId: staff.id,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });

        // Create Recent Activity Log for the admin
        if (resetBy) {
          await tx.recentActivity.create({
            data: {
              staffId: resetBy,
              type: 'UPDATE',
              description: `Reset password for ${staff.firstName} ${staff.lastName}`,
              timestamp: new Date(),
              icon: 'lock',
            },
          });
        }

        // Send email notification to the staff member
        void this.mailService.sendPasswordResetNotification(
          staff.email,
          staff.firstName,
          resetBy ? 'admin' : 'self',
        );
      });
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      // Generic error logging
      await this.auditLogsService.createAuditLog({
        staffId: resetBy || staffId,
        action: AuditAction.PASSWORD_RESET_FAILED,
        description: `Critical failure resetting password for staff ID ${staffId}`,
        resource: AuditResource.STAFF,
        resourceId: staffId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.FAILED,
      });

      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        console.error(
          'Prisma error during password reset:',
          error.code,
          error.message,
        );
        throw new InternalServerErrorException(
          'Database operation failed during password reset.',
        );
      }

      if (error instanceof Error) {
        console.error(
          'Generic reset password error:',
          error.message,
          error.stack,
        );
      } else {
        console.error('Unknown reset password error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete password reset due to a server error.',
      );
    }
  }

  /**
   * Activates a staff member by setting their status to 'Active'.
   * @param staffId The ID of the staff member to activate.
   * @param activatedBy The ID of the user performing the activation (for auditing).
   * @param req The express request object for IP/User-Agent extraction.
   * @returns The activated staff member as a StaffResponseDto.
   */
  async activateStaff(
    staffId: string,
    activatedBy: string,
    req: Request,
  ): Promise<StaffResponseDto> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(req);

    try {
      const updatedStaff = await this.prisma.$transaction(async (tx) => {
        // Verify staff member exists
        const staff = await tx.staff.findUnique({
          where: { id: staffId },
        });

        if (!staff) {
          throw new NotFoundException(
            `Staff member with ID ${staffId} not found`,
          );
        }

        if (staff.status === 'ACTIVE') {
          throw new BadRequestException('Staff member is already active');
        }

        // Activate the staff member
        const activated = await tx.staff.update({
          where: { id: staffId },
          data: {
            status: 'ACTIVE',
            deactivatedAt: null,
            updatedBy: activatedBy,
            updatedAt: new Date(),
            accountLocked: false,
            failedLoginAttempts: 0,
            tokenVersion: { increment: 1 },
          },
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        });

        // Create Audit Log (Success)
        await this.auditLogsService.createAuditLog({
          staffId: activatedBy,
          action: AuditAction.STAFF_ACTIVATE,
          description: `Activated staff member: ${staff.firstName} ${staff.lastName} (ID: ${staffId})`,
          resource: AuditResource.STAFF,
          resourceId: staffId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });

        // Create Recent Activity Log for the ACTOR
        await tx.recentActivity.create({
          data: {
            staffId: activatedBy,
            type: 'UPDATE',
            description: `Activated staff account for ${staff.firstName} ${staff.lastName}`,
            timestamp: new Date(),
            icon: 'user-check',
          },
        });

        return activated;
      });

      return StaffMapper.toResponseDto(updatedStaff);
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        // Log the failed attempt
        await this.auditLogsService.createAuditLog({
          staffId: activatedBy,
          action: AuditAction.STAFF_ACTIVATE,
          description: `Failed activation attempt on staff ID ${staffId}: ${error.message}`,
          resource: AuditResource.STAFF,
          resourceId: staffId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      // Log generic failure
      await this.auditLogsService.createAuditLog({
        staffId: activatedBy,
        action: AuditAction.STAFF_ACTIVATE,
        description: `Critical failure activating staff ID ${staffId}`,
        resource: AuditResource.STAFF,
        resourceId: staffId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.FAILED,
      });

      if (error instanceof Error) {
        console.error('Activate staff error:', error.message, error.stack);
      } else {
        console.error('Unknown activate staff error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete staff activation due to a server error.',
      );
    }
  }

  /**
   * Soft deletes a staff member by setting the 'deletedAt' timestamp.
   * This is a critical action requiring auditing and is handled within a transaction.
   * @param staffId The ID of the staff member to delete.
   * @param deactivatedBy The ID of the user performing the deletion (for auditing).
   * @param request The express request object for IP/User-Agent extraction.
   */
  async deactivateStaff(
    staffId: string,
    deactivatedBy: string,
    request: Request,
  ): Promise<void> {
    const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

    try {
      await this.prisma.$transaction(async (tx) => {
        // Verify staff member exists and is not already deleted
        const staff = await tx.staff.findUnique({
          where: { id: staffId, deactivatedAt: null },
        });

        if (!staff) {
          throw new NotFoundException(
            `Staff member with id ${staffId} not found or already deleted`,
          );
        }

        // Perform Soft Delete
        await tx.staff.update({
          where: { id: staffId },
          data: {
            deactivatedAt: new Date(),
            updatedBy: deactivatedBy,
            status: 'INACTIVE',
          },
        });

        // Logout the user from all devices by incrementing tokenVersion
        await tx.staff.update({
          where: { id: staffId },
          data: {
            tokenVersion: { increment: 1 },
          },
        });

        // Create Audit Log (Success)
        await this.auditLogsService.createAuditLog({
          staffId: deactivatedBy,
          action: AuditAction.STAFF_DELETE,
          description: `Soft deleted staff member: ${staff.firstName} ${staff.lastName} (ID: ${staffId}).`,
          resource: AuditResource.STAFF,
          resourceId: staffId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.SUCCESS,
        });

        // Create Recent Activity Log for the ACTOR
        await tx.recentActivity.create({
          data: {
            staffId: deactivatedBy,
            type: 'DELETE',
            description: `Deleted staff record for ${staff.firstName} ${staff.lastName}.`,
            timestamp: new Date(),
            icon: 'delete',
          },
        });
      });
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        // Log the failed attempt
        await this.auditLogsService.createAuditLog({
          staffId: deactivatedBy,
          action: AuditAction.STAFF_DELETE,
          description: `Failed deletion attempt on staff ID ${staffId}: Not found.`,
          resource: AuditResource.STAFF,
          resourceId: staffId,
          ipAddress: ipAddress,
          userAgent: userAgent,
          status: AuditStatus.FAILED,
        });
        throw error;
      }

      // Log generic failure
      await this.auditLogsService.createAuditLog({
        staffId: deactivatedBy,
        action: AuditAction.STAFF_DELETE,
        description: `Critical failure deleting staff ID ${staffId}.`,
        resource: AuditResource.STAFF,
        resourceId: staffId,
        ipAddress: ipAddress,
        userAgent: userAgent,
        status: AuditStatus.FAILED,
      });

      if (error instanceof Error) {
        console.error('Delete staff error:', error.message, error.stack);
      } else {
        console.error('Unknown delete staff error:', error);
      }
      throw new InternalServerErrorException(
        'Failed to complete staff deletion due to a server error.',
      );
    }
  }
}

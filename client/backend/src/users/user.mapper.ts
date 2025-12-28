import { User, BusinessProfile } from '../../prisma/generated';
import { UsersResponseDto } from './dto/users.dto';

type UserWithBusinessProfile = User & {
  businessProfile?: BusinessProfile | null;
  fiatAccounts?:
    | Array<{
        accountNumber: string;
        type: string;
        accountName: string;
        currency: string;
      }>
    | undefined;
};

export class UsersMapper {
  // CONVERT PRISMA users TO FULL FRONTEND DTO
  static toResponseDto(user: UserWithBusinessProfile): UsersResponseDto {
    return {
      // Basic Info
      id: user.id,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      middleName: user.middleName ?? undefined,
      email: user.email,
      phone: user.phone ?? undefined,
      status: this.mapStatusToFrontend(user.status),
      type: user.type,
      preferredLanguage: user.preferredLanguage ?? undefined,
      businessProfile: {
        id: user.businessProfile?.id ?? '',
        businessName: user.businessProfile?.businessName ?? '',
        businessType: user.businessProfile?.businessType ?? '',
        registrationNumber: user.businessProfile?.registrationNumber ?? '',
      },
      fiatAccounts:
        user.fiatAccounts?.map((account) => ({
          accountNumber: account.accountNumber,
          type: account.type,
          accountName: account.accountName,
          currency: account.currency,
        })) ?? undefined,

      // Personal Info

      dateOfBirth: user.dateOfBirth?.toISOString(),
      gender: user.gender ?? undefined,
      kycStatus: user.kycStatus ?? undefined,
      kycVerifiedAt: user.kycVerifiedAt?.toISOString(),

      // Security Info
      securityInfo: {
        twoFactorEnabled: user.twoFactorEnabled ?? false,
        totpSecretIV: user.totpSecretIV ?? '',
        totpSecretKeyVersion: user.totpSecretKeyVersion ?? 0,
        totpBackupCodes: Array.isArray(user.totpBackupCodes)
          ? user.totpBackupCodes.map((code) => {
              if (
                code &&
                typeof code === 'object' &&
                'hash' in code &&
                'salt' in code &&
                'usedAt' in code
              ) {
                return {
                  hash: (code as { hash?: string }).hash ?? '',
                  salt: (code as { salt?: string }).salt ?? '',
                  usedAt: (code as { usedAt?: Date | null }).usedAt ?? null,
                };
              }
              return { hash: '', salt: '', usedAt: null };
            })
          : [],
        mfaEnforcedAt: user.mfaEnforcedAt ?? null,
        lastPasswordResetRequest: user.lastPasswordResetRequest ?? null,
        failedLoginCount: user.failedLoginCount ?? 0,
        accountLocked: user.accountLocked,
        lastMfaVerifiedAt: user.lastMfaVerifiedAt ?? null,
        lastFailedLoginAt: user.lastFailedLoginAt ?? null,
        accountLockedAt: user.accountLockedAt ?? null,
      },
      // Tracking
      lastLogin: user.lastLogin?.toISOString(),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt?.toISOString() ?? '',
      createdBy: user.createdBy,
    };
  }

  static mapStatusToFrontend(status: string): 'Active' | 'Inactive' {
    // Example mapping, adjust as needed for your application
    switch (status) {
      case 'ACTIVE':
        return 'Active';
      case 'INACTIVE':
        return 'Inactive';
      default:
        return 'Inactive'; // or throw an error if appropriate
    }
  }

  // static toListItemDto(user: User): usersListItemDto {
  //   return {
  //     id: user.id,
  //     email: user.email,
  //     phone: user.phone ?? undefined,
  //     status: this.mapStatusToFrontend(user.status),
  //     lastLogin: user.lastLogin?.toISOString(),
  //     createdAt: user.createdAt.toISOString(),
  //   };
  // }
}

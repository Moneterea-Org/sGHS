import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class InitializeSystemDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Super password must be at least 8 characters' })
  superPassword: string;
}

export class InitializationStatusDto {
  initialized: boolean;
  stats: {
    staff: number;
    roles: number;
    permissions: number;
    superAdminRole: {
      id: string;
      permissionsCount: number;
      staffCount: number;
    } | null;
  };
}

export class InitializationCheckDto {
  initialized: boolean;
  message: string;
}

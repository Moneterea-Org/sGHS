export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

export interface SignupJwtPayload {
  email: string;
  purpose: string;
  roleId: string;
  iat?: number;
  exp?: number;
  createdBy?: string | null;
  createdAt?: string;
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  roleId: string;
  permissions: string[];
}

export interface LoginAttempt {
  timestamp: Date;
  ipAddress: string;
  success: boolean;
}

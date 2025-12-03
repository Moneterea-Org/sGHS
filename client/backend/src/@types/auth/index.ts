import { Request } from 'express';

export type AuthenticatedRequest = Request & {
  user: {
    sub: string;
    sessionId?: string;
  };
};

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

export interface SignupJwtPayload {
  email: string;
  purpose: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  iat?: number;
  exp?: number;
  createdBy?: string | null;
  createdAt?: string;
}
export interface AccessTokenPayload {
  sub: string; // Standard JWT claim (subject → user ID)
  email: string; // User email for context
  sessionId: string; // Identifies which session/device the token belongs to
  tokenVersion: number; // Used to revoke old tokens when security changes
  jti: string; // Unique JWT ID, helps with blacklisting or audit logs
  scope: 'access'; // Helps differentiate between access, refresh, or other token types
  iat?: number; // Issued-at timestamp (added automatically by JWT)
  exp?: number; // Expiration timestamp (added automatically by JWT)
  iss?: string; // Issuer (who created the token)
  aud?: string; // Audience (who the token is intended for)
}

export interface LoginAttempt {
  timestamp: Date;
  ipAddress: string;
  success: boolean;
}

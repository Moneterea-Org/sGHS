export interface SessionData {
  id: string;
  userId: string;
  ipAddress: string;
  userAgent: string;
  deviceFingerprint?: string;
  lastActivityAt: Date;
  createdAt: Date;
  expiresAt: Date;
  isActive: boolean;
}

export interface UserSessionData {
  sub: string;
  _sghs_userId: string;
}

export interface SuspiciousActivityMetadata {
  original: string;
  current: string;
  currentIp?: string;
}

export interface SecurityViolationMetadata {
  _sghs_userId: string;
  originalIp: string;
  suspiciousIp: string;
  reason: string;
}

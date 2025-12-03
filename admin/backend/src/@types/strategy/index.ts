export interface SessionData {
  id: string;
  staffId: string;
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
  _sghs_staffId: string;
}

export interface SuspiciousActivityMetadata {
  original: string;
  current: string;
  currentIp?: string;
}

export interface SecurityViolationMetadata {
  _sghs_staffId: string;
  originalIp: string;
  suspiciousIp: string;
  reason: string;
}

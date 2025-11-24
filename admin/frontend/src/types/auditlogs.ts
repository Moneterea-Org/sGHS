export interface AuditLogPayload {
  // Core Audit Log Fields
  id: string;
  staffId: string;
  action: string;
  description: string;
  resource: string | null;
  resourceId: string | null;

  // Request & Status Details
  ipAddress: string;
  userAgent: string | null;
  status: "success" | "failed";
  metadata: {
    loginMethod: "password";
    twoFactorEnabled: true;
    firstLogin: true;
  };
  timestamp: string;

  userName: string; // Derived from Staff firstName and lastName
  userEmail: string;
  department: string;

  // Custom Fields added by backend heuristic
  severity: "low" | "medium" | "high"; // Calculated based on action/status
  location: string; // Placeholder or derived from IP lookup
  sessionId: string; // Placeholder or derived from session management
}

export interface ActivityLogPayload {
  id: string;
  staffId: string;
  type: string;
  description: string;
  timestamp: Date;
  icon: string | null;
}

export interface AuditLogMetadata {
  loginMethod?: string;
  twoFactorEnabled?: boolean;
  deviceType?: string;
  browser?: string;
  os?: string;
  screenResolution?: string;
  timezone?: string;
  language?: string;
  // ... other dynamic metadata keys
}

export interface DetailedAuditLog {
  id: string;
  timestamp: string; // ISO string
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  description: string;
  resource: string;
  resourceId: string;
  ipAddress: string;
  userAgent: string;
  status: "success" | "failed";
  severity: "low" | "medium" | "high";
  department: string;
  location: string;
  sessionId: string;
  metadata: AuditLogMetadata;
}

// Interface for related/secondary logs
export interface RelatedLog {
  id: string;
  timestamp: string; // ISO string
  action: string;
  description: string;
  status: "success" | "failed";
  severity: "low" | "medium" | "high";
}

// Interface for a single recent action in the user activity summary
export interface RecentAction {
  action: string;
  timestamp: string; // ISO string
  description: string;
}

// Interface for the user activity summary block
export interface UserActivitySummary {
  totalLogins: number;
  lastLogin: string; // ISO string
  averageSessionDuration: string;
  failedLoginAttempts: number;
  accountLockouts: number;
  permissionsChanged: number;
  recentActions: RecentAction[];
}

// Interface for the security analysis block
export interface SecurityAnalysis {
  riskScore: number;
  riskLevel: "low" | "medium" | "high";
  threatIndicators: string[];
  anomalies: string[];
  recommendations: string[];
}

// Interface for the system context block
export interface SystemContext {
  serverVersion: string;
  environment: string;
  region: string;
  deploymentId: string;
  buildNumber: string;
}

// === THE FINAL RETURN TYPE INTERFACE ===
export interface AuditLogDetailContext {
  auditLog: DetailedAuditLog;
  relatedLogs: RelatedLog[];
  userActivity: UserActivitySummary;
  securityAnalysis: SecurityAnalysis;
  systemContext: SystemContext;
}

/**
 * Severity levels for audit logs
 */
export enum AuditSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high', // Critical severity
}

/**
 * Audit log status
 */
export enum AuditStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
}

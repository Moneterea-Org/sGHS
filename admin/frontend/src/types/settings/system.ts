export interface AuditLoggingConfig {
  enabled: boolean;
  environment: string; // e.g., "development", "production"
  region: string; // e.g., "us-east-1"
  deploymentId: string; // e.g., "deploy-2024-12-19-001"
  retentionDays: number; // Days to retain audit logs
  logLevel: "debug" | "info" | "warn" | "error";
  includeRequestPayload: boolean;
  includeResponsePayload: boolean;
}

export interface CleanupJobConfig {
  enabled: boolean;
  schedule: string; // Cron expression
  retentionDays: number; // Days to retain data before cleanup
  dryRun: boolean; // Test mode without actual deletion
}

export interface CleanupJobs {
  auditLogs: CleanupJobConfig;
  expiredSessions: CleanupJobConfig;
  oldNotifications: CleanupJobConfig;
  temporaryFiles: CleanupJobConfig;
}

export interface HealthCheckConfig {
  enabled: boolean;
  interval: number; // Minutes between health checks
  timeout: number; // Seconds before timeout
  endpoints: {
    database: boolean;
    redis: boolean;
    externalApis: boolean;
  };
  alertOnFailure: boolean;
  alertEmail: string | null;
}

export interface SystemSettings {
  auditLogging: AuditLoggingConfig;
  cleanupJobs: CleanupJobs;
  healthCheck: HealthCheckConfig;
}

export interface UpdateSystemSettingsDto {
  auditLogging?: Partial<AuditLoggingConfig>;
  cleanupJobs?: Partial<CleanupJobs>;
  healthCheck?: Partial<HealthCheckConfig>;
}


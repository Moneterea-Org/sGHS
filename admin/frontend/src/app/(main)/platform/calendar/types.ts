export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  time: string;
  duration: string;
  type:
    | "compliance_review"
    | "audit_check"
    | "staff_meeting"
    | "client_onboarding"
    | "kyc_verification"
    | "aml_monitoring"
    | "system_maintenance"
    | "regulatory_submission"
    | "training_session"
    | "incident_response";
  attendees: string[];
  location: string;
  color: string;
  description?: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  department:
    | "operations"
    | "compliance"
    | "finance"
    | "technology"
    | "customer_support";
  relatedClientId?: string;
  relatedStaffId?: string;
  complianceRequired: boolean;
  auditTrail: {
    createdBy: string;
    createdAt: Date;
    updatedBy?: string;
    updatedAt?: Date;
  };
}

export interface Calendar {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  type:
    | "compliance"
    | "operations"
    | "audit"
    | "training"
    | "client_management";
  department:
    | "operations"
    | "compliance"
    | "finance"
    | "technology"
    | "customer_support";
  permissions: string[];
  createdBy: string;
  createdAt: Date;
}

export interface ComplianceEvent {
  id: string;
  title: string;
  date: Date;
  type:
    | "kyc_review"
    | "aml_check"
    | "sanctions_screening"
    | "risk_assessment"
    | "regulatory_reporting";
  clientId?: string;
  staffId: string;
  status: "pending" | "in_progress" | "completed" | "failed";
  priority: "low" | "medium" | "high" | "critical";
  dueDate: Date;
  assignedTo: string;
  description: string;
  complianceScore?: number;
  riskLevel?: "low" | "medium" | "high" | "critical";
}

export interface AuditEvent {
  id: string;
  title: string;
  date: Date;
  type:
    | "internal_audit"
    | "external_audit"
    | "regulatory_inspection"
    | "system_audit"
    | "compliance_review";
  auditor: string;
  scope: string[];
  status: "planned" | "in_progress" | "completed" | "follow_up_required";
  findings?: string[];
  recommendations?: string[];
  nextAuditDate?: Date;
}

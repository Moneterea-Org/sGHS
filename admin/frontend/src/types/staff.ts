// Minimal Permission for lists
export interface MinimalPermission {
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
}

// Minimal Role for lists
export interface MinimalRole {
  id: string;
  name: string;
  type: "System" | "Custom";
  status: "Active" | "Pending" | "Inactive";
  permissions: MinimalPermission[];
}

// Full Role for detail views
export interface Role {
  id: string;
  name: string;
  description?: string;
  type: "System" | "Custom";
  status: "Active" | "Pending" | "Inactive";
  createdAt: string;
  updatedAt: string;
  permissions: Permission[];
}

// Full Permission for detail views
export interface Permission {
  id: string;
  name: string;
  value: string;
  resource: string;
  action: string;
  category?: string;
  riskLevel: "Low" | "Medium" | "High";
  status: "Active" | "Critical" | "Deprecated";
  createdAt: string;
  updatedAt: string;
}

// Minimal Staff for list views
export interface StaffListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department:
    | "operations"
    | "compliance"
    | "finance"
    | "technology"
    | "customer_support";
  status: "active" | "inactive" | "suspended" | "pending_approval";
  role?: MinimalRole;
  profileImage?: string;
  lastLogin?: string;
  createdAt: string;
}

// Full Staff for detail views
export interface Staff {
  // Basic Info
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  phone?: string;
  address?: string;

  // Role & Department
  roleId: string;
  role?: Role;
  department:
    | "operations"
    | "compliance"
    | "finance"
    | "technology"
    | "customer_support";
  status: "active" | "inactive" | "suspended" | "pending_approval";

  // Emergency Contact
  emergencyContact?: {
    name: string;
    relationship?: string;
    phone?: string;
  };

  // Employment Details
  employmentDetails: {
    employeeId?: string;
    hireDate?: string;
    salary?: number;
    contractType?: string;
    workLocation?: string;
  };

  // Profile
  profileImage?: string;
  bio?: string;

  // Security Info
  securityInfo: {
    twoFactorEnabled: boolean;
    lastPasswordChange?: string;
    passwordExpiry?: string;
    failedLoginAttempts: number;
    accountLocked: boolean;
    securityQuestions: number;
  };

  // Performance Metrics
  performanceMetrics: {
    totalLogins: number;
    averageSessionDuration?: string;
    tasksCompleted: number;
    complianceScore: number;
    lastPerformanceReview?: string;
    rating?: string;
  };

  // Tracking
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// Update DTO
export interface UpdateStaffDto {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  employeeId?: string;
  hireDate?: string;
  salary?: string;
  contractType?: string;
  workLocation?: string;
  bio?: string;
  twoFactorEnabled?: boolean;
  complianceScore?: number;
  performanceRating?: string;
}

// API Response types
export interface StaffFilters {
  search?: string;
  department?: string;
  status?: string;
  roleId?: string;
}

export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export interface InitiateStaffDto {
  email: string;
}

// Document interfaces
export interface StaffDocument {
  id: string;
  name: string;
  type:
    | "contract"
    | "identity"
    | "background_check"
    | "security_clearance"
    | "training";
  status: "active" | "verified" | "completed" | "expired" | "pending";
  uploadDate: string;
  expiryDate?: string;
  fileSize: string;
  fileType: string;
}

// Audit log interface
export interface AuditLog {
  id: string;
  action: string;
  description: string;
  timestamp: string;
  ipAddress: string;
  userAgent?: string;
  status: "success" | "failed";
}

// Recent activity interface
export interface RecentActivity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  icon: string;
}

// API Response types
export interface StaffListResponse {
  data: Staff[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StaffDetailResponse {
  staffDetails: Staff;
  documents: StaffDocument[];
  auditLogs: AuditLog[];
  recentActivity: RecentActivity[];
}

// API Error type
export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

// Error response type
export interface ApiErrorResponse {
  message: string;
  error?: string;
  statusCode?: number;
}

export interface newStaffData {
  token: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  roleId: string;
  middleName?: string | undefined;
  phone?: string | undefined;
  address?: string | undefined;
  emergencyContactName?: string | undefined;
  emergencyContactRelationship?: string | undefined;
  emergencyContactPhone?: string | undefined;
  employeeId?: string | undefined;
  bio?: string | undefined;
}

export interface StaffFilters {
  role?: string;
  department?: string;
  status?: string;
  search?: string;
}
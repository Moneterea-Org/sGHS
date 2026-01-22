"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Mail,
  MapPin,
  Phone,
  Settings,
  Shield,
  TrendingUp,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStaffActivityLogs, useStaffAuditLogs, useStaffDetails, useStaffDocuments } from "@/hooks/use-staff-details";
import { staffApi, type StaffStatus } from "@/lib/api/staff";
import { cn, getInitials } from "@/lib/utils";

const statusStyles: Record<StaffStatus, string> = {
  active: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  inactive: "border-muted-foreground/30 text-muted-foreground",
  suspended: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  pending_approval: "border-sky-500/40 text-sky-600 bg-sky-500/10",
};

const formatStatus = (status: StaffStatus) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

const formatDate = (value?: string | null, pattern: string = "MMM d, yyyy") => {
  if (!value) return "N/A";
  try {
    return format(new Date(value), pattern);
  } catch {
    return "N/A";
  }
};

const formatPermissionName = (name: string) =>
  name
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

function StaffDetailsSkeleton() {
  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-6 @xl/main:flex-row @xl/main:items-start @xl/main:justify-between">
            <div className="flex items-start gap-4">
              <Skeleton className="size-14 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-28" />
              <Skeleton className="h-9 w-28" />
            </div>
          </div>
        </CardHeader>
      </Card>
      <div className="flex gap-2 overflow-hidden">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-28" />
        <Skeleton className="h-9 w-28" />
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-24" />
      </div>
      <div className="grid gap-4 @2xl/main:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
      <Skeleton className="h-40" />
      <Skeleton className="h-56" />
    </div>
  );
}

function DocumentsTab({
  staffId,
  enabled,
}: {
  staffId: string;
  enabled: boolean;
}) {
  const { data, isLoading, error } = useStaffDocuments(staffId, { enabled });
  const documents = data ?? [];

  const statusBadge = (status: string) => {
    const normalized = status?.toLowerCase() || "unknown";
    const styles: Record<string, string> = {
      active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/40",
      verified: "bg-sky-500/10 text-sky-600 border-sky-500/40",
      completed: "bg-violet-500/10 text-violet-600 border-violet-500/40",
      expired: "bg-rose-500/10 text-rose-600 border-rose-500/40",
      pending: "bg-amber-500/10 text-amber-600 border-amber-500/40",
    };

    return (
      <Badge variant="outline" className={cn("px-2 py-0.5 text-xs capitalize", styles[normalized])}>
        {normalized || "unknown"}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="size-5" />
            Documents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Empty className="min-h-[240px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>Unable to load documents</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching staff documents.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (documents.length === 0) {
    return (
      <Empty className="min-h-[240px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>No documents yet</EmptyTitle>
          <EmptyDescription>Upload staff documents to keep everything in one place.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-5" />
          Documents ({documents.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {documents.map((doc) => (
          <div key={doc.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <FileText className="size-9 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">{doc.name}</p>
                <p className="text-xs text-muted-foreground">
                  {doc.fileType ?? "Document"} • {doc.fileSize ?? "N/A"} • Uploaded {formatDate(doc.uploadDate)}
                </p>
                {doc.expiryDate && (
                  <p className="text-xs text-muted-foreground">Expires {formatDate(doc.expiryDate)}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {statusBadge(doc.status)}
              <Button variant="ghost" size="icon" disabled={!doc.fileUrl} aria-label="Preview document">
                <Eye className="size-4" />
              </Button>
              <Button variant="ghost" size="icon" disabled={!doc.fileUrl} aria-label="Download document">
                <Download className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function AuditLogsTab({
  staffId,
  enabled,
}: {
  staffId: string;
  enabled: boolean;
}) {
  const { data, isLoading, error } = useStaffAuditLogs(staffId, { enabled });
  const auditLogs = data ?? [];

  const statusStylesMap: Record<string, string> = {
    success: "bg-emerald-500/10 text-emerald-600 border-emerald-500/40",
    failed: "bg-rose-500/10 text-rose-600 border-rose-500/40",
    warning: "bg-amber-500/10 text-amber-600 border-amber-500/40",
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-5" />
            Audit Logs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Empty className="min-h-[240px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Activity />
          </EmptyMedia>
          <EmptyTitle>Unable to load audit logs</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching audit activity.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (auditLogs.length === 0) {
    return (
      <Empty className="min-h-[240px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Activity />
          </EmptyMedia>
          <EmptyTitle>No audit logs yet</EmptyTitle>
          <EmptyDescription>Staff actions will appear here as they happen.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="size-5" />
          Audit Logs ({auditLogs.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {auditLogs.map((log) => {
          const status = log.status?.toLowerCase() ?? "success";
          return (
            <div key={log.id} className="flex gap-3 rounded-lg border p-4">
              <div className="pt-0.5">
                {status === "success" ? (
                  <CheckCircle2 className="size-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="size-4 text-rose-600" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{log.description}</p>
                  <Badge
                    variant="outline"
                    className={cn("px-2 py-0.5 text-xs capitalize", statusStylesMap[status])}
                  >
                    {status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {log.action} • {formatDate(log.timestamp, "MMM d, yyyy 'at' h:mm a")}
                </p>
                {log.ipAddress && (
                  <p className="text-xs text-muted-foreground">IP: {log.ipAddress}</p>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function ActivityTab({
  staffId,
  enabled,
}: {
  staffId: string;
  enabled: boolean;
}) {
  const { data, isLoading, error } = useStaffActivityLogs(staffId, { enabled });
  const activityLogs = data ?? [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-5" />
            Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Empty className="min-h-[240px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Clock />
          </EmptyMedia>
          <EmptyTitle>Unable to load activity</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching staff activity.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (activityLogs.length === 0) {
    return (
      <Empty className="min-h-[240px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Clock />
          </EmptyMedia>
          <EmptyTitle>No recent activity</EmptyTitle>
          <EmptyDescription>Once staff actions occur, they will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="size-5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {activityLogs.map((activity) => (
          <div key={activity.id} className="flex items-start gap-3 rounded-lg border p-4">
            <Activity className="size-4 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-sm font-medium">{activity.description}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(activity.timestamp, "MMM d, yyyy 'at' h:mm a")}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function StaffDetailsPageClient({ staffId }: { staffId: string }) {
  const [tab, setTab] = useState("overview");
  const [isExporting, setIsExporting] = useState(false);
  const { data: staff, isLoading, error } = useStaffDetails(staffId);

  const fullName = [staff?.firstName, staff?.middleName, staff?.lastName].filter(Boolean).join(" ").trim();
  const initials = getInitials(fullName);
  const permissions = staff?.role?.permissions ?? [];
  const permissionStats = useMemo(() => {
    const stats = { high: 0, medium: 0, low: 0, total: permissions.length };
    for (const permission of permissions) {
      const risk = permission.riskLevel?.toLowerCase();
      if (risk === "high") stats.high += 1;
      if (risk === "medium") stats.medium += 1;
      if (risk === "low") stats.low += 1;
    }
    return stats;
  }, [permissions]);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { blob, filename } = await staffApi.exportAuditLogs(staffId, "excel");
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success("Export ready", {
        description: "Audit logs downloaded successfully.",
      });
    } catch (err) {
      toast.error("Export failed", {
        description: "Unable to download audit logs. Try again.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading && !staff) {
    return <StaffDetailsSkeleton />;
  }

  if (error && !staff) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>Unable to load staff details</EmptyTitle>
          <EmptyDescription>We ran into an error while fetching staff information.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (!staff) {
    return (
      <Empty className="min-h-[320px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>Staff not found</EmptyTitle>
          <EmptyDescription>We could not locate this staff member.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const roleName = staff.role?.name ?? "Unassigned";
  const roleType = staff.role?.type ?? "Custom";

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-6 @xl/main:flex-row @xl/main:items-start @xl/main:justify-between">
            <div className="flex items-start gap-4">
              <Avatar className="size-14">
                <AvatarImage src={staff.profileImage ?? undefined} alt={fullName} />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="space-y-2">
                <div>
                  <CardTitle className="text-2xl">{fullName}</CardTitle>
                  <CardDescription className="text-sm">{staff.email}</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="gap-1 px-2 text-xs">
                    <Shield className="size-3" />
                    {roleName}
                  </Badge>
                  <Badge variant="outline" className={cn("px-2 text-xs font-medium capitalize", statusStyles[staff.status])}>
                    {formatStatus(staff.status)}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/platform/staff/edit/${staffId}`}>
                  <Settings />
                  Edit Profile
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport} disabled={isExporting}>
                {isExporting ? <Spinner /> : <Download />}
                Export Data
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="overflow-x-auto">
          <TabsList className="min-w-max">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="audit-logs">Audit Logs</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 @2xl/main:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="size-5" />
                  Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="size-4 text-muted-foreground" />
                  <span>{staff.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="size-4 text-muted-foreground" />
                  <span>{staff.phone ?? "Not provided"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="size-4 text-muted-foreground" />
                  <span>{staff.address ?? "Not provided"}</span>
                </div>
                <Separator />
                <div>
                  <p className="text-sm font-medium">Emergency Contact</p>
                  {staff.emergencyContact ? (
                    <div className="text-sm text-muted-foreground">
                      <p>{staff.emergencyContact.name}</p>
                      {staff.emergencyContact.relationship && (
                        <p>{staff.emergencyContact.relationship}</p>
                      )}
                      {staff.emergencyContact.phone && (
                        <p>{staff.emergencyContact.phone}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No emergency contact provided.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="size-5" />
                  Employment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Employee ID</p>
                  <p className="font-medium">{staff.employmentDetails.employeeId ?? "N/A"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Hire Date</p>
                  <p className="font-medium">{formatDate(staff.employmentDetails.hireDate)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Salary</p>
                  <p className="font-medium">
                    {staff.employmentDetails.salary !== undefined
                      ? staff.employmentDetails.salary.toLocaleString()
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contract</p>
                  <p className="font-medium">{staff.employmentDetails.contractType ?? "N/A"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p className="font-medium">{staff.employmentDetails.workLocation ?? "N/A"}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="size-5" />
                Performance Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 text-center sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-2xl font-semibold">{staff.performanceMetrics.totalLogins}</p>
                  <p className="text-xs text-muted-foreground">Total Logins</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold">{staff.performanceMetrics.averageSessionDuration ?? "N/A"}</p>
                  <p className="text-xs text-muted-foreground">Avg Session</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold">{staff.performanceMetrics.tasksCompleted}</p>
                  <p className="text-xs text-muted-foreground">Tasks Completed</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold">{staff.performanceMetrics.complianceScore}%</p>
                  <p className="text-xs text-muted-foreground">Compliance Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="size-5" />
                Permissions & Access
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 p-3">
                <div>
                  <p className="text-sm font-medium">Assigned Role</p>
                  <p className="text-sm text-muted-foreground">{roleName}</p>
                </div>
                <Badge variant={roleType.toLowerCase() === "system" ? "default" : "secondary"}>
                  {roleType}
                </Badge>
              </div>

              <div>
                <p className="text-sm font-medium">Permissions ({permissions.length})</p>
                {permissions.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {permissions.map((permission) => (
                      <Badge key={permission.id} variant="secondary" className="px-2 py-0.5 text-xs">
                        {formatPermissionName(permission.name)}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-6 text-sm text-muted-foreground">
                    <Shield className="size-6 opacity-50" />
                    No permissions assigned
                  </div>
                )}
              </div>

              {permissions.length > 0 && (
                <div className="grid gap-4 border-t pt-4 text-center sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-lg font-semibold text-rose-600">{permissionStats.high}</p>
                    <p className="text-xs text-muted-foreground">High Risk</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-amber-600">{permissionStats.medium}</p>
                    <p className="text-xs text-muted-foreground">Medium Risk</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-emerald-600">{permissionStats.low}</p>
                    <p className="text-xs text-muted-foreground">Low Risk</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-sky-600">{permissionStats.total}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsTab staffId={staffId} enabled={tab === "documents"} />
        </TabsContent>

        <TabsContent value="audit-logs">
          <AuditLogsTab staffId={staffId} enabled={tab === "audit-logs"} />
        </TabsContent>

        <TabsContent value="activity">
          <ActivityTab staffId={staffId} enabled={tab === "activity"} />
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="size-5" />
                Security Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Two-Factor Authentication</p>
                <div className="mt-2 flex items-center gap-2">
                  {staff.securityInfo.twoFactorEnabled ? (
                    <>
                      <CheckCircle2 className="size-4 text-emerald-600" />
                      <span className="font-medium text-emerald-600">Enabled</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="size-4 text-muted-foreground" />
                      <span className="font-medium text-muted-foreground">Not enabled</span>
                    </>
                  )}
                </div>
              </div>
              <div>
                <p className="text-muted-foreground">Account Status</p>
                <div className="mt-2 flex items-center gap-2">
                  {staff.securityInfo.accountLocked ? (
                    <>
                      <AlertCircle className="size-4 text-rose-600" />
                      <span className="font-medium text-rose-600">Locked</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4 text-emerald-600" />
                      <span className="font-medium text-emerald-600">Active</span>
                    </>
                  )}
                </div>
              </div>
              <div>
                <p className="text-muted-foreground">Failed Login Attempts</p>
                <p className="mt-2 font-medium">{staff.securityInfo.failedLoginAttempts}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Last Password Change</p>
                <p className="mt-2 font-medium">{formatDate(staff.securityInfo.lastPasswordChange)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Password Expiry</p>
                <p className="mt-2 font-medium">{formatDate(staff.securityInfo.passwordExpiry)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Last Login</p>
                <p className="mt-2 font-medium">{formatDate(staff.lastLogin)}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

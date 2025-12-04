import { auditlogsServerService } from "@/services/auditlogs.server";
import { AuditLogPayload } from "@/types/auditlogs";
import { AuditLogsDataTable } from "./_components/data-table";

export default async function Page() {
  // Fetch audit logs server-side on page load
  let initialData: AuditLogPayload[] = [];
  
  try {
    initialData = await auditlogsServerService.getAllAuditLogs();
  } catch (error) {
    console.error("Failed to fetch audit logs server-side:", error);
    // If server-side fetch fails, initialData will be empty array
    // Client-side React Query will handle retry
  }

  return (
    <div className="@container/main flex flex-col gap-4 md:gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            sGHS Platform Audit Logs
          </h1>
          <p className="text-muted-foreground">
            View audit logs for all actions performed on the sGHS platform.
          </p>
        </div>
      </div>
      <AuditLogsDataTable initialData={initialData} />
    </div>
  );
}

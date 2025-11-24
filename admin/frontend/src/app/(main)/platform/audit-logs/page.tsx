import { AuditLogsDataTable } from "./_components/data-table";

export default function Page() {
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
      <AuditLogsDataTable />
    </div>
  );
}

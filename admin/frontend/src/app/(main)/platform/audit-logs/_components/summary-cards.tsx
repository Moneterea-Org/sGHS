"use client";

import { AlertTriangle, CheckCircle, Clock, XCircle } from "lucide-react";

import { AuditLogPayload } from "@/types/auditlogs";

type SummaryCardsProps = {
  data: AuditLogPayload[] | undefined;
};

export function SummaryCards({ data }: SummaryCardsProps) {
  if (!data) return null;

  const successLogs = data.filter((log) => log.status === "success");
  const failedLogs = data.filter((log) => log.status === "failed");

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-card p-4 rounded-lg border">
        <div className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <div>
            <div className="text-2xl font-bold">{successLogs.length}</div>
            <div className="text-sm text-muted-foreground">
              Successful Actions
            </div>
          </div>
        </div>
      </div>
      <div className="bg-card p-4 rounded-lg border">
        <div className="flex items-center gap-2">
          <XCircle className="h-5 w-5 text-red-500" />
          <div>
            <div className="text-2xl font-bold">{failedLogs.length}</div>
            <div className="text-sm text-muted-foreground">Failed Actions</div>
          </div>
        </div>
      </div>
      <div className="bg-card p-4 rounded-lg border">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-blue-500" />
          <div>
            <div className="text-2xl font-bold">{data.length}</div>
            <div className="text-sm text-muted-foreground">Total Events</div>
          </div>
        </div>
      </div>
    </div>
  );
}

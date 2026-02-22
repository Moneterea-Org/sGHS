"use client";

import type { ReactNode } from "react";

import { format } from "date-fns";

import { Badge } from "@/components/ui/badge";
import type { ReconciliationRun } from "@/lib/api/reconciliation";
import { cn } from "@/lib/utils";

export type ReconciliationColumn = {
  key: string;
  header: string;
  className?: string;
  cell: (run: ReconciliationRun) => ReactNode;
};

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  try {
    return format(new Date(value), "MMM d, yyyy h:mm:ss a");
  } catch {
    return "-";
  }
};

const statusStyle: Record<ReconciliationRun["status"], string> = {
  MATCH: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
  MISMATCH: "border-amber-500/40 text-amber-600 bg-amber-500/10",
  HEALED: "border-sky-500/40 text-sky-600 bg-sky-500/10",
  FAILED: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const formatCheckType = (checkType: ReconciliationRun["checkType"]) => {
  switch (checkType) {
    case "SUPPLY":
      return "Supply";
    case "INDEXER_LAG":
      return "Indexer Lag";
    default:
      return checkType;
  }
};

export const columns: ReconciliationColumn[] = [
  {
    key: "chainId",
    header: "Chain",
    className: "font-medium",
    cell: (run) => run.chainId,
  },
  {
    key: "checkType",
    header: "Check",
    cell: (run) => formatCheckType(run.checkType),
  },
  {
    key: "status",
    header: "Status",
    cell: (run) => (
      <Badge variant="outline" className={cn("px-2 text-xs font-medium", statusStyle[run.status])}>
        {run.status}
      </Badge>
    ),
  },
  {
    key: "delta",
    header: "Delta",
    cell: (run) => run.delta ?? "-",
  },
  {
    key: "detectedAt",
    header: "Detected",
    cell: (run) => formatDate(run.detectedAt),
  },
  {
    key: "errorMessage",
    header: "Message",
    className: "max-w-[320px] truncate text-muted-foreground",
    cell: (run) => run.errorMessage ?? "-",
  },
];

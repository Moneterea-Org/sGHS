"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { formatCurrency } from "@/lib/utils";
import type { PendingPayout } from "@/lib/api/payouts";
import { PendingPayoutActionsCell } from "./pending-payout-actions-cell";

const formatDate = (v?: string | null) =>
  v ? (() => { try { return format(new Date(v), "MMM d, yyyy 'at' h:mm a"); } catch { return "-"; } })() : "-";

export const pendingPayoutColumns: ColumnDef<PendingPayout>[] = [
  { id: "select", header: ({ table }) => <div className="flex items-center justify-center"><Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} aria-label="Select all" /></div>, cell: ({ row }) => <div className="flex items-center justify-center"><Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} aria-label="Select row" /></div>, enableSorting: false, enableHiding: false },
  { id: "payoutId", accessorKey: "id", header: ({ column }) => <DataTableColumnHeader column={column} title="Payout ID" />, cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground truncate max-w-[120px] inline-block" title={row.original.id}>{row.original.id}</span> },
  { id: "redemptionId", accessorKey: "redemptionId", header: ({ column }) => <DataTableColumnHeader column={column} title="Redemption ID" />, cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground truncate max-w-[120px] inline-block" title={row.original.redemptionId ?? undefined}>{row.original.redemptionId ?? "-"}</span> },
  { id: "transactionId", accessorKey: "transactionId", header: ({ column }) => <DataTableColumnHeader column={column} title="Transaction ID" />, cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground truncate max-w-[120px] inline-block" title={row.original.transactionId ?? undefined}>{row.original.transactionId ?? "-"}</span> },
  { id: "user", accessorFn: (row) => `${row.user?.name ?? ""} ${row.user?.email ?? ""}`.trim(), header: ({ column }) => <DataTableColumnHeader column={column} title="User" />, cell: ({ row }) => <div className="flex flex-col"><span className="text-sm font-medium">{row.original.user?.name ?? "Unknown"}</span><span className="text-xs text-muted-foreground">{row.original.user?.email ?? "-"}</span></div> },
  { accessorKey: "amount", header: ({ column }) => <DataTableColumnHeader column={column} title="Amount" />, cell: ({ row }) => <span className="text-sm font-medium">{formatCurrency(row.original.amount, { currency: row.original.currency })}</span> },
  { id: "recipient", header: ({ column }) => <DataTableColumnHeader column={column} title="Recipient" />, cell: ({ row }) => <div className="flex flex-col"><span className="text-sm font-medium">{row.original.recipient?.provider ?? "-"}</span><span className="text-xs text-muted-foreground">{row.original.recipient?.accountNumber ?? "-"}</span></div> },
  { accessorKey: "reference", header: ({ column }) => <DataTableColumnHeader column={column} title="Reference" />, cell: ({ row }) => <span className="text-xs font-mono">{row.original.reference ?? "-"}</span> },
  { accessorKey: "status", header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />, cell: ({ row }) => <Badge variant="outline" className="px-2 text-xs font-medium">{row.original.status ?? "PENDING"}</Badge> },
  { accessorKey: "createdAt", header: ({ column }) => <DataTableColumnHeader column={column} title="Created" />, cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatDate(row.original.createdAt)}</span> },
  { id: "actions", header: ({ column }) => <DataTableColumnHeader column={column} title="Actions" />, cell: ({ row }) => <PendingPayoutActionsCell payout={row.original} />, enableSorting: false },
];

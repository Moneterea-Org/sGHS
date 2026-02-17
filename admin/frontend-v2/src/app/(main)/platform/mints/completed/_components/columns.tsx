"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { formatCurrency } from "@/lib/utils";
import type { CompletedMint } from "@/lib/api/mints";
import { CompletedMintActionsCell } from "./completed-mint-actions-cell";

const formatDate = (v?: string | null) =>
  v ? (() => { try { return format(new Date(v), "MMM d, yyyy 'at' h:mm a"); } catch { return "-"; } })() : "-";
const formatSghs = (value: number) =>
  new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export const completedMintColumns: ColumnDef<CompletedMint>[] = [
  { id: "select", header: ({ table }) => <div className="flex items-center justify-center"><Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} aria-label="Select all" /></div>, cell: ({ row }) => <div className="flex items-center justify-center"><Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} aria-label="Select row" /></div>, enableSorting: false, enableHiding: false },
  { id: "mintId", accessorKey: "id", header: ({ column }) => <DataTableColumnHeader column={column} title="Mint ID" />, cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground truncate max-w-[120px] inline-block" title={row.original.id}>{row.original.id}</span> },
  { id: "depositId", accessorKey: "depositId", header: ({ column }) => <DataTableColumnHeader column={column} title="Deposit ID" />, cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground truncate max-w-[120px] inline-block" title={row.original.depositId ?? undefined}>{row.original.depositId ?? "-"}</span> },
  { id: "user", accessorFn: (row) => `${row.user?.name ?? ""} ${row.user?.email ?? ""}`.trim(), header: ({ column }) => <DataTableColumnHeader column={column} title="User" />, cell: ({ row }) => <div className="flex flex-col"><span className="text-sm font-medium">{row.original.user?.name ?? "Unknown"}</span><span className="text-xs text-muted-foreground">{row.original.user?.email ?? "-"}</span></div> },
  { accessorKey: "fiatAmount", header: ({ column }) => <DataTableColumnHeader column={column} title="Fiat" />, cell: ({ row }) => <span className="text-sm font-medium">{formatCurrency(row.original.fiatAmount, { currency: row.original.currency })}</span> },
  { accessorKey: "cryptoAmount", header: ({ column }) => <DataTableColumnHeader column={column} title="sGHS" />, cell: ({ row }) => <span className="text-sm font-medium">{formatSghs(row.original.cryptoAmount)} sGHS</span> },
  { id: "txHash", header: ({ column }) => <DataTableColumnHeader column={column} title="Tx Hash" />, cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground">{row.original.txHash ? `${String(row.original.txHash).slice(0, 10)}...${String(row.original.txHash).slice(-8)}` : "-"}</span> },
  { accessorKey: "completedAt", header: ({ column }) => <DataTableColumnHeader column={column} title="Completed" />, cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatDate(row.original.completedAt ?? row.original.createdAt)}</span> },
  { id: "actions", header: ({ column }) => <DataTableColumnHeader column={column} title="Actions" />, cell: ({ row }) => <CompletedMintActionsCell mint={row.original} />, enableSorting: false },
];

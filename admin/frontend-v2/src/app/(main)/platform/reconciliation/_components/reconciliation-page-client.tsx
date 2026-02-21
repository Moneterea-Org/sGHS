"use client";

import { useState } from "react";

import { useMutation, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
    Activity,
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    TrendingUp,
    XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type ReconciliationRun = {
    id: string;
    chainId: string;
    checkType: "SUPPLY" | "INDEXER_LAG";
    status: "MATCH" | "MISMATCH" | "HEALED" | "FAILED";
    onchainValue: string;
    offchainValue: string;
    delta: string | null;
    detectedAt: string;
    healedAt: string | null;
    errorMessage: string | null;
};

type ReconciliationStats = {
    totalRuns: number;
    matchCount: number;
    mismatchCount: number;
    healedCount: number;
    failedCount: number;
    lastRunAt: string | null;
};

type ReconciliationRunsResponse = {
    runs: ReconciliationRun[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

type ReconciliationColumn = {
    key: string;
    header: string;
    className?: string;
    cell: (run: ReconciliationRun) => React.ReactNode;
};

const statusStyle: Record<ReconciliationRun["status"], string> = {
    MATCH: "border-emerald-500/40 text-emerald-600 bg-emerald-500/10",
    MISMATCH: "border-amber-500/40 text-amber-600 bg-amber-500/10",
    HEALED: "border-sky-500/40 text-sky-600 bg-sky-500/10",
    FAILED: "border-rose-500/40 text-rose-600 bg-rose-500/10",
};

const formatDate = (value?: string | null) => {
    if (!value) return "-";
    try {
        return format(new Date(value), "MMM d, yyyy h:mm:ss a");
    } catch {
        return "-";
    }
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

const columns: ReconciliationColumn[] = [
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

const reconciliationApi = {
    async getRuns(params: { status?: string; page?: number; limit?: number }): Promise<ReconciliationRunsResponse> {
        const searchParams = new URLSearchParams();
        if (params.status) searchParams.set("status", params.status);
        if (params.page) searchParams.set("page", params.page.toString());
        if (params.limit) searchParams.set("limit", params.limit.toString());

        const response = await apiClient.get(`/staff/reconciliation/runs?${searchParams.toString()}`);
        return response.data;
    },
    async getStats(): Promise<ReconciliationStats> {
        const response = await apiClient.get("/staff/reconciliation/stats");
        return response.data;
    },
    async trigger(): Promise<void> {
        await apiClient.get("/staff/reconciliation/trigger");
    },
};

function ReconciliationDataTable({
    data,
    isLoading,
    pagination,
}: {
    data: ReconciliationRun[];
    isLoading: boolean;
    pagination: { page: number; totalPages: number; onPageChange: (page: number) => void };
}) {
    if (isLoading && data.length === 0) {
        return (
            <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border">
                <Table>
                    <TableHeader className="bg-muted">
                        <TableRow>
                            {columns.map((column) => (
                                <TableHead key={column.key}>{column.header}</TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                                    No reconciliation runs found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            data.map((run) => (
                                <TableRow key={run.id}>
                                    {columns.map((column) => (
                                        <TableCell key={`${run.id}-${column.key}`} className={column.className}>
                                            {column.cell(run)}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                </p>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => pagination.onPageChange(pagination.page - 1)}
                        disabled={pagination.page <= 1}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        <span className="sr-only">Previous page</span>
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => pagination.onPageChange(pagination.page + 1)}
                        disabled={pagination.page >= pagination.totalPages}
                    >
                        <ChevronRight className="h-4 w-4" />
                        <span className="sr-only">Next page</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}

export function ReconciliationPageClient() {
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [page, setPage] = useState(1);

    const {
        data: stats,
        isLoading: statsLoading,
        refetch: refetchStats,
    } = useQuery({
        queryKey: ["reconciliation-stats"],
        queryFn: () => reconciliationApi.getStats(),
    });

    const {
        data: runsData,
        isLoading: runsLoading,
        refetch: refetchRuns,
    } = useQuery({
        queryKey: ["reconciliation-runs", statusFilter, page],
        queryFn: () =>
            reconciliationApi.getRuns({
                status: statusFilter === "all" ? undefined : statusFilter,
                page,
                limit: 20,
            }),
    });

    const { mutate: triggerReconciliation, isPending: triggering } = useMutation({
        mutationFn: () => reconciliationApi.trigger(),
        onSuccess: () => {
            refetchStats();
            refetchRuns();
        },
    });

    const handleRefresh = () => {
        refetchStats();
        refetchRuns();
    };

    const getHealthStatus = () => {
        if (!stats) return { label: "Unknown", color: "gray", icon: Activity };
        if (stats.totalRuns === 0) return { label: "Healthy", color: "green", icon: CheckCircle2 };
        const mismatchRate = stats.mismatchCount / stats.totalRuns;

        if (mismatchRate === 0) return { label: "Healthy", color: "green", icon: CheckCircle2 };
        if (mismatchRate < 0.1) return { label: "Warning", color: "yellow", icon: AlertCircle };
        return { label: "Critical", color: "red", icon: XCircle };
    };

    const health = getHealthStatus();
    const HealthIcon = health.icon;

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Reconciliation Monitor</h1>
                    <p className="text-muted-foreground">Monitor onchain and offchain data consistency</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleRefresh} disabled={statsLoading || runsLoading}>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Refresh
                    </Button>
                    <Button size="sm" onClick={() => triggerReconciliation()} disabled={triggering}>
                        <Activity className="mr-2 h-4 w-4" />
                        {triggering ? "Running..." : "Run Check"}
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">System Health</CardTitle>
                        <HealthIcon
                            className={`h-4 w-4 ${health.color === "green"
                                ? "text-green-600"
                                : health.color === "yellow"
                                    ? "text-yellow-600"
                                    : "text-red-600"
                                }`}
                        />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{health.label}</div>
                        <p className="text-xs text-muted-foreground">
                            {stats?.lastRunAt ? `Last check: ${new Date(stats.lastRunAt).toLocaleTimeString()}` : "No checks yet"}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Checks</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.totalRuns || 0}</div>
                        <p className="text-xs text-muted-foreground">All time</p>
                    </CardContent>
                </Card>

                <Card className="border-green-500/20 bg-green-500/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Matches</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{stats?.matchCount || 0}</div>
                        <p className="text-xs text-muted-foreground">Data in sync</p>
                    </CardContent>
                </Card>

                <Card className="border-yellow-500/20 bg-yellow-500/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Mismatches</CardTitle>
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-yellow-600">{stats?.mismatchCount || 0}</div>
                        <p className="text-xs text-muted-foreground">Needs attention</p>
                    </CardContent>
                </Card>

                <Card className="border-red-500/20 bg-red-500/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Failures</CardTitle>
                        <XCircle className="h-4 w-4 text-red-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{stats?.failedCount || 0}</div>
                        <p className="text-xs text-muted-foreground">Check errors</p>
                    </CardContent>
                </Card>
            </div>

            {/* Runs Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Reconciliation History</CardTitle>
                            <CardDescription>View detailed reconciliation check results</CardDescription>
                        </div>
                        <div className="flex gap-2">
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-35">
                                    <SelectValue placeholder="Filter status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="MATCH">Match</SelectItem>
                                    <SelectItem value="MISMATCH">Mismatch</SelectItem>
                                    <SelectItem value="HEALED">Healed</SelectItem>
                                    <SelectItem value="FAILED">Failed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <ReconciliationDataTable
                        data={runsData?.runs || []}
                        isLoading={runsLoading}
                        pagination={{
                            page: runsData?.pagination?.page || 1,
                            totalPages: runsData?.pagination?.totalPages || 1,
                            onPageChange: setPage,
                        }}
                    />
                </CardContent>
            </Card>
        </div>
    );
}

import { apiClient } from "./client";

export interface ReconciliationRun {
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
    metadata: unknown;
}

export interface ReconciliationStats {
    totalRuns: number;
    matchCount: number;
    mismatchCount: number;
    healedCount: number;
    failedCount: number;
    lastRunAt: string | null;
}

export interface GetRunsResponse {
    runs: ReconciliationRun[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface GetRunsParams {
    chainId?: string;
    status?: string;
    page?: number;
    limit?: number;
}

export const reconciliationApi = {
    async getRuns(params: GetRunsParams = {}): Promise<GetRunsResponse> {
        const searchParams = new URLSearchParams();
        if (params.chainId) searchParams.set("chainId", params.chainId);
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

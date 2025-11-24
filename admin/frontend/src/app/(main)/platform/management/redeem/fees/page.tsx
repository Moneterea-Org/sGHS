"use client";

import React from 'react'
import { DataTable } from './_components/data-table'
import { useRedeemFees } from '@/hooks/use-redeem-fees'
import { Loader2, AlertCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export default function RedeemFeesPage() {
    const { data, isLoading, isError, error } = useRedeemFees();

    return (
        <div className="@container/main flex flex-col gap-6 md:gap-8">
            <div className="w-full max-w-full lg:max-w-6xl mx-auto px-4">
                <div className="space-y-2 mb-6">
                    <h1 className="text-2xl font-bold tracking-tight">Redeem Fees</h1>
                    <p className="text-muted-foreground">Manage our fees for redeeming. Fees are charged to the user/client for each redeem transaction.</p>
                </div>
                
                {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="flex flex-col items-center gap-2">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                Loading redeem fees...
                            </p>
                        </div>
                    </div>
                ) : isError ? (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>
                            {error instanceof Error ? error.message : "Failed to load redeem fees"}
                        </AlertDescription>
                    </Alert>
                ) : !data || data.length === 0 ? (
                    <div className="flex items-center justify-center py-20 border rounded-lg border-dashed">
                        <div className="text-center">
                            <p className="text-muted-foreground">No redeem fees found.</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                Create your first redeem fee structure using the button above.
                            </p>
                        </div>
                    </div>
                ) : (
                    <DataTable data={data} />
                )}
            </div>
        </div>
    )
}
'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Archive, ArchiveRestore, Eye, AlertTriangle } from 'lucide-react';
import { apiClient } from '@/lib/api/client';

interface ArchivingStats {
  totalInitiated: number;
  archivableWithin7Days: number;
  archivableWithin30Days: number;
  archivableWithin90Days: number;
}

interface ArchivableRedemption {
  id: string;
  userId: string;
  userEmail: string;
  createdAt: string;
  cryptoAmount: number;
  fiatAmount: number;
  daysOld: number;
}

export function RedemptionArchivingActions() {
  const [showPreview, setShowPreview] = useState(false);
  const queryClient = useQueryClient();

  // Get archiving statistics
  const { data: stats } = useQuery({
    queryKey: ['redemption-archiving-stats'],
    queryFn: async () => {
      const response = await apiClient.get<ArchivingStats>('/staff/redemptions/archive/stats');
      return response.data;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Get preview of archivable redemptions
  const { data: preview } = useQuery({
    queryKey: ['redemption-archiving-preview'],
    queryFn: async () => {
      const response = await apiClient.get<ArchivableRedemption[]>('/staff/redemptions/archive/preview?olderThanDays=30&limit=10');
      return response.data;
    },
    enabled: showPreview,
  });

  // Auto archive mutation
  const autoArchiveMutation = useMutation({
    mutationFn: async (days: number) => {
      const response = await apiClient.post('/staff/redemptions/archive/auto', { olderThanDays: days });
      return response.data;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['redemption-archiving-stats'] });
      queryClient.invalidateQueries({ queryKey: ['initiated-redemptions'] });
      toast.success(`Archived ${result.archived} redemptions older than 30 days`);
    },
    onError: (error: any) => {
      toast.error(`Failed to archive redemptions: ${error.response?.data?.message || error.message}`);
    },
  });

  if (!stats) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Archive Management
          </CardTitle>
          <CardDescription>
            Clean up old initiated redemptions to reduce dashboard clutter
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Loading archiving statistics...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Archive className="h-5 w-5" />
          Archive Management
        </CardTitle>
        <CardDescription>
          Clean up old initiated redemptions to reduce dashboard clutter
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.totalInitiated}</div>
            <div className="text-sm text-muted-foreground">Total Initiated</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">{stats.archivableWithin7Days}</div>
            <div className="text-sm text-muted-foreground">7+ Days Old</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{stats.archivableWithin30Days}</div>
            <div className="text-sm text-muted-foreground">30+ Days Old</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-600">{stats.archivableWithin90Days}</div>
            <div className="text-sm text-muted-foreground">90+ Days Old</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => autoArchiveMutation.mutate(30)}
            disabled={autoArchiveMutation.isPending}
            variant="default"
            size="sm"
            className="flex items-center gap-2"
          >
            {autoArchiveMutation.isPending ? (
              <ArchiveRestore className="h-4 w-4 animate-spin" />
            ) : (
              <Archive className="h-4 w-4" />
            )}
            Archive 30+ Day Old
          </Button>

          <Button
            onClick={() => setShowPreview(!showPreview)}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            {showPreview ? 'Hide' : 'Preview'} Archive
          </Button>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              Redemptions that would be archived (30+ days old):
            </h4>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {preview?.map((redemption) => (
                <div key={redemption.id} className="flex justify-between items-center p-2 bg-muted rounded text-sm">
                  <div>
                    <span className="font-mono text-xs">{redemption.id.slice(0, 8)}...</span>
                    <span className="ml-2">{redemption.userEmail}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{redemption.daysOld} days</Badge>
                    <span className="font-mono">{redemption.cryptoAmount.toFixed(2)} sGHS</span>
                  </div>
                </div>
              ))}
              {preview?.length === 0 && (
                <div className="text-sm text-muted-foreground text-center py-4">
                  No redemptions found that would be archived
                </div>
              )}
            </div>
          </div>
        )}

        {/* Info */}
        <div className="text-xs text-muted-foreground bg-blue-50 p-3 rounded-lg">
          <strong>Auto-archiving:</strong> Redemptions are automatically archived daily at 2 AM if they're 30+ days old and still in "initiated" status.
          <br />
          <strong>Manual archiving:</strong> Use the buttons above to archive immediately, or check individual redemptions for manual archiving.
        </div>
      </CardContent>
    </Card>
  );
}
'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Loader2, RotateCcw, Save } from 'lucide-react';
import { apiClient } from '@/lib/api/client';

interface CleanupSettings {
  id: string;
  loginAttemptsCron: string;
  auditLogsCron: string;
  refreshTokensCron: string;
  signupTokensCron: string;
  recentActivitiesCron: string;
  failedLoginResetCron: string;
  passwordExpiryCron: string;
  orphanedDocumentsCron: string;
  databaseOptimizeCron: string;
  anonymizeStaffCron: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

const timingOptions = [
  { label: 'Every Hour', value: '0 * * * *' },
  { label: 'Every 6 Hours', value: '0 */6 * * *' },
  { label: 'Daily at Midnight', value: '0 0 * * *' },
  { label: 'Daily at 1 AM', value: '0 1 * * *' },
  { label: 'Daily at 3 AM', value: '0 3 * * *' },
  { label: 'Daily at 6 AM', value: '0 6 * * *' },
  { label: 'Daily at 9 AM', value: '0 9 * * *' },
  { label: 'Weekly (Sunday)', value: '0 0 * * 0' },
  { label: 'Weekly (Saturday)', value: '0 0 * * 6' },
  { label: 'Monthly (1st)', value: '0 0 1 * *' },
  { label: 'Custom', value: 'custom' },
];

const cleanupJobs = [
  {
    key: 'loginAttemptsCron' as keyof CleanupSettings,
    label: 'Login Attempts Cleanup',
    description: 'Remove old failed login attempts (90-day retention)',
    default: '0 0 * * *',
  },
  {
    key: 'auditLogsCron' as keyof CleanupSettings,
    label: 'Audit Logs Cleanup',
    description: 'Remove old audit logs (1-year retention, excluding critical actions)',
    default: '0 0 * * 0',
  },
  {
    key: 'refreshTokensCron' as keyof CleanupSettings,
    label: 'Expired Refresh Tokens',
    description: 'Remove expired refresh tokens',
    default: '0 * * * *',
  },
  {
    key: 'signupTokensCron' as keyof CleanupSettings,
    label: 'Signup Tokens Cleanup',
    description: 'Remove expired and used signup tokens',
    default: '0 1 * * *',
  },
  {
    key: 'recentActivitiesCron' as keyof CleanupSettings,
    label: 'Recent Activities Cleanup',
    description: 'Remove activities older than 30 days',
    default: '0 3 * * *',
  },
  {
    key: 'failedLoginResetCron' as keyof CleanupSettings,
    label: 'Failed Login Reset',
    description: 'Reset failed login counters after 24 hours',
    default: '0 */6 * * *',
  },
  {
    key: 'passwordExpiryCron' as keyof CleanupSettings,
    label: 'Password Expiry Notifications',
    description: 'Send password expiry warnings',
    default: '0 9 * * *',
  },
  {
    key: 'orphanedDocumentsCron' as keyof CleanupSettings,
    label: 'Orphaned Documents Cleanup',
    description: 'Remove documents from deactivated staff',
    default: '0 3 * * 6',
  },
  {
    key: 'databaseOptimizeCron' as keyof CleanupSettings,
    label: 'Database Optimization',
    description: 'Run VACUUM ANALYZE for database maintenance',
    default: '0 5 1 * *',
  },
  {
    key: 'anonymizeStaffCron' as keyof CleanupSettings,
    label: 'Staff Anonymization',
    description: 'Anonymize deactivated staff data after 2 years',
    default: '0 4 1 * *',
  },
];

export function CleanupSettingsForm() {
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['cleanup-settings'],
    queryFn: async () => {
      const response = await apiClient.get<CleanupSettings>('/admin/cleanup-settings');
      return response.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<CleanupSettings>) => {
      const response = await apiClient.put('/admin/cleanup-settings', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cleanup-settings'] });
      toast.success('Cleanup settings updated successfully');
    },
    onError: (error: any) => {
      toast.error(`Failed to update cleanup settings: ${error.response?.data?.message || error.message}`);
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.put('/admin/cleanup-settings/reset');
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cleanup-settings'] });
      setCustomValues({});
      toast.success('Cleanup settings reset to defaults');
    },
    onError: (error: any) => {
      toast.error(`Failed to reset cleanup settings: ${error.response?.data?.message || error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const formData = new FormData(e.target as HTMLFormElement);
    const updateData: Partial<CleanupSettings> = {};

    cleanupJobs.forEach((job) => {
      const value = formData.get(job.key) as string;
      if (value && value !== settings?.[job.key]) {
        updateData[job.key] = value === 'custom' ? customValues[job.key] || job.default : value;
      }
    });

    if (Object.keys(updateData).length > 0) {
      updateMutation.mutate(updateData);
    }
  };

  const handleCustomChange = (key: string, value: string) => {
    setCustomValues(prev => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Automatic Cleanup Schedules</CardTitle>
        <CardDescription>
          Configure when automatic cleanup tasks should run. These jobs help maintain system performance and comply with data retention policies.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {cleanupJobs.map((job) => {
            const currentValue = settings?.[job.key] || job.default;
            const isCustom = !timingOptions.some(opt => opt.value === currentValue) && currentValue !== job.default;

            return (
              <div key={job.key} className="space-y-2">
                <Label htmlFor={job.key} className="text-sm font-medium">
                  {job.label}
                </Label>
                <p className="text-xs text-gray-500">{job.description}</p>

                <div className="flex gap-2">
                  <Select
                    name={job.key}
                    defaultValue={isCustom ? 'custom' : currentValue}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timingOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {isCustom && (
                    <Input
                      type="text"
                      placeholder="0 0 * * *"
                      value={customValues[job.key] || currentValue}
                      onChange={(e) => handleCustomChange(job.key, e.target.value)}
                      className="w-32"
                    />
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <p className="text-xs text-gray-400">
                    Current: <Badge variant="outline" className="font-mono text-xs">{currentValue}</Badge>
                  </p>
                  <p className="text-xs text-gray-400">
                    Default: <Badge variant="secondary" className="font-mono text-xs">{job.default}</Badge>
                  </p>
                </div>
              </div>
            );
          })}

          <div className="flex gap-4 pt-6">
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="flex items-center gap-2"
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => resetMutation.mutate()}
              disabled={resetMutation.isPending}
              className="flex items-center gap-2"
            >
              {resetMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              Reset to Defaults
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
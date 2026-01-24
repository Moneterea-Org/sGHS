import { Metadata } from 'next';
import { CleanupSettingsForm } from './_components/cleanup-settings-form';

export const metadata: Metadata = {
  title: 'Cleanup Schedules | Admin',
  description: 'View automatic cleanup schedules configured via environment variables',
};

export default function CleanupSettingsPage() {
  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Cleanup Schedules</h1>
        <p className="text-gray-600 mt-2">
          View current automatic cleanup schedules configured via environment variables.
        </p>
      </div>

      <CleanupSettingsForm />
    </div>
  );
}
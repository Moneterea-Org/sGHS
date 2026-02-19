import { ReconciliationPageClient } from './_components/reconciliation-page-client';

export const metadata = {
    title: 'Reconciliation Monitor | sGHS Admin',
    description: 'Monitor blockchain reconciliation status and data integrity',
};

export default function ReconciliationPage() {
    return <ReconciliationPageClient />;
}

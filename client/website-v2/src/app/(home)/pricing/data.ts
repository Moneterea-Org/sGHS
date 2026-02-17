import { env } from '@/env';

export interface PricingTier {
  id: string;
  name: string;
  price: Record<string, number | string>;
  description: string;
  features: string[];
  cta: {
    href: string;
    label: string;
  };
  highlighted?: boolean;
  popular?: boolean;
  priceLabel?: string;
}

export const frequencies = ['monthly', 'yearly'];

export const plans: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: { monthly: 99, yearly: 89 },
    description: 'For small teams and single-entity',
    priceLabel: 'per month',
    features: [
      'Full general ledger & chart of accounts',
      'AR, AP & bank reconciliation',
      'Multi-currency support',
      'Standard reports & dashboards',
      'Email support',
      'Up to 3 users',
    ],
    cta: { href: env.NEXT_PUBLIC_APP_URL ?? '/contact', label: 'Get started' },
  },
  {
    id: 'growth',
    name: 'Growth',
    price: { monthly: 249, yearly: 224 },
    description: 'For growing businesses',
    priceLabel: 'per month',
    features: [
      'Everything in Starter',
      'Payroll integration',
      'Inventory & COGS',
      'Invoicing & expenses',
      'Multi-entity (up to 5)',
      'Approval workflows & audit trails',
      'Priority support',
      'Up to 15 users',
    ],
    cta: { href: env.NEXT_PUBLIC_APP_URL ?? '/contact', label: 'Get started' },
    popular: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    price: { monthly: 599, yearly: 539 },
    description: 'For larger organisations',
    priceLabel: 'per month',
    features: [
      'Everything in Growth',
      'Industry modules (Law, Manufacturing, Retail, etc.)',
      'Unlimited entities',
      'Advanced reporting & analytics',
      'API & integrations',
      'Dedicated onboarding',
      'SLA & guaranteed response',
      'Unlimited users',
    ],
    cta: { href: '/contact', label: 'Contact us' },
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: { monthly: 'Custom', yearly: 'Custom' },
    description: 'For complex and regulated environments',
    priceLabel: 'Volume & custom terms',
    features: [
      'Everything in Scale',
      'Custom workflows & dimensions',
      'On-premise or hybrid deployment',
      'Custom contracts & SLAs',
      'Dedicated success manager',
      'Training & change management',
    ],
    cta: { href: '/contact', label: 'Contact us' },
    highlighted: true,
  },
];

export const groups = [
  {
    name: 'Accounting & finance',
    features: [
      {
        label: 'General ledger',
        description: 'Full GL with chart of accounts, journals, period close',
        plans: [true, true, true, true],
      },
      {
        label: 'Multi-entity & consolidation',
        description: 'Multiple entities, intercompany, group reporting',
        plans: [false, 'Up to 5', 'Unlimited', 'Unlimited'],
      },
      {
        label: 'AR, AP & bank reconciliation',
        description: 'Receivables, payables, and bank rec with approval workflows',
        plans: [true, true, true, true],
      },
      {
        label: 'Fixed assets & depreciation',
        description: 'Asset register and depreciation with GL integration',
        plans: [true, true, true, true],
      },
    ],
  },
  {
    name: 'Operations & compliance',
    features: [
      {
        label: 'Payroll integration',
        description: 'Payroll that posts to the ledger with tax and statutory support',
        plans: [false, true, true, true],
      },
      {
        label: 'Inventory & COGS',
        description: 'Multi-location inventory and cost of goods',
        plans: [false, true, true, true],
      },
      {
        label: 'Approval workflows & audit trails',
        description: 'Configurable approvals and immutable audit logs',
        plans: [false, true, true, true],
      },
      {
        label: 'Industry modules',
        description: 'Law, Manufacturing, Retail, Agriculture, VC, Education, Healthcare',
        plans: [false, false, true, true],
      },
    ],
  },
  {
    name: 'Support',
    features: [
      {
        label: 'Support',
        description: 'Email and documentation',
        plans: ['Email', 'Priority', 'Dedicated', 'Dedicated'],
      },
      {
        label: 'Onboarding',
        description: 'Setup and integration support',
        plans: ['Self-serve', 'Self-serve', 'Dedicated', 'Custom'],
      },
      {
        label: 'SLA',
        description: 'Guaranteed response times',
        plans: [false, false, true, true],
      },
    ],
  },
];

'use client';

import { cva } from 'class-variance-authority';
import {
  Bot,
  Building2,
  Calculator,
  FileSpreadsheet,
  Layers,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { Section } from '@/components/section';

const featureItemVariants = cva(
  'group flex flex-col justify-between gap-10 p-6 last:border-border last:border-b last:border-dashed hover:bg-card hover:bg-card/80 sm:gap-22 md:gap-34 lg:gap-46',
  {
    variants: {
      size: {
        sm: '',
        lg: 'lg:col-span-2',
      },
    },
    defaultVariants: {
      size: 'sm',
    },
  }
);

const features = [
  {
    id: 1,
    Icon: Scale,
    title: 'Industry-specific',
    description:
      'Purpose-built for banking, microfinance, manufacturing, retail, agriculture, law, VC, education, and healthcare—not generic accounting with add-ons. Branch support, matter-centric, job costing, fund accounting, or grant tracking where it matters.',
    size: 'lg',
  },
  {
    id: 2,
    Icon: Calculator,
    title: 'Full accounting engine',
    description:
      'General ledger, multi-entity and multi-currency, AR, AP, fixed assets, and bank reconciliation. Statutory and management reporting with audit trails and period close.',
    size: 'sm',
  },
  {
    id: 3,
    Icon: Layers,
    title: 'Payroll, inventory, POS',
    description:
      'Payroll that posts to the ledger; inventory and COGS; POS and sales capture. All integrated so you have one source of truth and no spreadsheet reconciliation.',
    size: 'sm',
  },
  {
    id: 4,
    Icon: FileSpreadsheet,
    title: 'Reports & analytics',
    description:
      'Real-time dashboards and reports: P&L, balance sheet, cash flow, and custom analytics by segment, entity, or dimension. Export and scheduling for management and statutory use.',
    size: 'sm',
  },
  {
    id: 5,
    Icon: Bot,
    title: 'AI assistants: Nyansapo & Pempamsie',
    description:
      'In-product AI inspired by Adinkra wisdom: Nyansapo for day-to-day guidance and assistance, Pempamsie for advanced analytics and foresight. Built to enhance how you work.',
    size: 'sm',
  },
  {
    id: 6,
    Icon: ShieldCheck,
    title: 'Compliance by design',
    description:
      'Built-in controls, approval workflows, and audit trails. Role-based access, configurable policies, and reporting that meets regulatory and audit requirements.',
    size: 'sm',
  },
  {
    id: 7,
    Icon: Building2,
    title: 'Multi-company & tax-ready',
    description:
      'Multiple entities, consolidation, and intercompany. VAT/GST, withholding, and statutory reporting so you close and file with confidence.',
    size: 'lg',
  },
];

const Features = () => (
  <Section className="relative w-full pt-10">
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2 px-6">
        <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
          Why ThinkLedger?
        </h2>
        <p className="max-w-xl text-left text-lg text-muted-foreground leading-relaxed tracking-tight lg:max-w-lg">
          One platform for your industry and your books: accounting, payroll,
          inventory, invoicing, and reporting—with compliance and insight built
          in.
        </p>
      </div>

      <div className="w-full border-border border-t border-dashed pb-4">
        <div className="grid grid-cols-1 divide-x divide-y divide-dashed divide-border text-left sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              className={featureItemVariants({
                size: feature.size as 'sm' | 'lg',
              })}
              key={feature.id}
            >
              <feature.Icon className="h-8 w-8 stroke-1 transition-transform group-hover:rotate-6 group-hover:scale-105" />
              <div className="flex flex-col">
                <h3 className="text-xl font-medium tracking-tight transition-all">
                  {feature.title}
                </h3>
                <p className="max-w-xs text-base text-muted-foreground transition-all">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 pb-4">
        <Link
          href="/industries"
          className="text-sm font-medium text-primary hover:underline"
        >
          Explore all industries and capabilities →
        </Link>
      </div>
    </div>
  </Section>
);

export default Features;

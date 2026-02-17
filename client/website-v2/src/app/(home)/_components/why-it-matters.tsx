'use client';

import {
  Zap,
  Code2,
  Building2,
  Wallet,
  TrendingDown,
} from 'lucide-react';
import Link from 'next/link';
import { Section } from '@/components/section';

const BENEFITS = [
  {
    Icon: Zap,
    title: 'Instant Settlement',
    description:
      'Move value 24/7 without unnecessary delays.',
  },
  {
    Icon: Code2,
    title: 'Programmable Finance',
    description:
      'Build modern and onchain financial products directly using the cedi.',
  },
  {
    Icon: Building2,
    title: 'Institutional-Grade Transfers',
    description:
      'Reduce friction in treasury, payouts, remittances, and settlements.',
  },
  {
    Icon: Wallet,
    title: 'Financial Access',
    description:
      'Expand participation in digital markets.',
  },
  {
    Icon: TrendingDown,
    title: 'Economic Efficiency',
    description:
      'Lower settlement costs across ecosystems.',
  },
];

export function WhyItMatters() {
  return (
    <Section className="relative w-full border-border border-t border-dashed pt-10">
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2 px-6">
          <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            This Is Bigger Than Faster Payments.
          </h2>
          <p className="max-w-xl text-left text-lg text-muted-foreground leading-relaxed tracking-tight lg:max-w-lg">
            sGHS enables:
          </p>
        </div>
        <div className="w-full border-border border-t border-dashed">
          <div className="grid grid-cols-1 divide-x divide-y divide-dashed divide-border text-left sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((item) => (
              <div
                className="group flex flex-col gap-4 p-6 hover:bg-card/80"
                key={item.title}
              >
                <item.Icon className="h-8 w-8 stroke-1 transition-transform group-hover:rotate-6 group-hover:scale-105" />
                <div className="flex flex-col">
                  <h3 className="text-xl font-medium tracking-tight">
                    {item.title}
                  </h3>
                  <p className="max-w-xs text-base text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="px-6 pb-4">
          <Link
            href="/use-cases"
            className="text-sm font-medium text-primary hover:underline"
          >
            Explore use cases →
          </Link>
        </div>
      </div>
    </Section>
  );
}

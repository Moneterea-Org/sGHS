'use client';

import { Section } from '@/components/section';
import { getIndustriesByCategory } from '@/lib/industries';

const industryLabels = getIndustriesByCategory('industry').map((i) => i.name);
const capabilityLabels = getIndustriesByCategory('capability')
  .slice(0, 6)
  .map((i) => i.name);

export const Customers = () => (
  <Section className="relative flex flex-col items-center justify-between gap-8 p-6 py-8 sm:flex-row sm:gap-16 md:py-10">
    <p className="text-center text-muted-foreground sm:max-w-md sm:text-left">
      Built for banking, microfinance, manufacturing, retail, agriculture, law,
      venture capital,
      education, healthcare—and for full accounting, payroll, inventory, POS,
      invoicing, and tax-ready multi-company.
    </p>
    <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
      {industryLabels.slice(0, 4).map((label) => (
        <span key={label}>{label}</span>
      ))}
      <span className="hidden sm:inline">·</span>
      {capabilityLabels.map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
  </Section>
);

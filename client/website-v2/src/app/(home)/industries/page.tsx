import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { getIndustriesByCategory } from '@/lib/industries';
import { createMetadata } from '@/lib/metadata';

export const metadata: Metadata = createMetadata({
  title: 'Industries & Solutions',
  description:
    'Accounting and business software built for your industry: Banking, Microfinance, Manufacturing, Retail, Agriculture, Law, VC, Education, Healthcare, and more. Branch support and full capabilities: Payroll, Inventory, POS, Invoicing, Reports, and more.',
  openGraph: { url: '/industries' },
  alternates: { canonical: '/industries' },
});

export default function IndustriesPage() {
  const industryVerticals = getIndustriesByCategory('industry');
  const capabilities = getIndustriesByCategory('capability');

  return (
    <>
      <Section className="px-4 py-16 sm:px-6 sm:py-24 md:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-semibold text-4xl tracking-tight text-foreground md:text-5xl">
            Built for your industry
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Purpose-built accounting and operations software for banking,
            microfinance, manufacturing, retail, agriculture, law, venture
            capital, education, healthcare, and more. Branch support and full
            capabilities from ledger to payroll—all in one platform.
          </p>
        </div>
      </Section>

      <Section className="border-border border-t border-dashed px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-semibold text-2xl tracking-tight text-foreground md:text-3xl">
            Industries
          </h2>
          <p className="mt-2 text-muted-foreground">
            Vertical solutions with deep functionality for how you work.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {industryVerticals.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/industries/${item.id}`}
                  className="group flex flex-col rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/30 hover:bg-muted/30"
                >
                  <span className="font-medium text-foreground group-hover:text-primary">
                    {item.name}
                  </span>
                  <span className="mt-1 text-sm text-muted-foreground">
                    {item.shortDescription}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Learn more
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="border-border border-t border-dashed px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-semibold text-2xl tracking-tight text-foreground md:text-3xl">
            Capabilities
          </h2>
          <p className="mt-2 text-muted-foreground">
            Full accounting and operations: ledger, payroll, inventory, POS,
            invoicing, expenses, assets, reports, CRM, suppliers, and
            tax-ready multi-company.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/industries/${item.id}`}
                  className="group flex flex-col rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/30 hover:bg-muted/30"
                >
                  <span className="font-medium text-foreground group-hover:text-primary">
                    {item.name}
                  </span>
                  <span className="mt-1 text-sm text-muted-foreground">
                    {item.shortDescription}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Learn more
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="border-border border-t border-dashed px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-muted-foreground">
            Not sure which solution fits? We’ll help you map your needs to the
            right modules.
          </p>
          <Button asChild className="mt-4" size="lg">
            <Link href="/contact">Get in touch</Link>
          </Button>
        </div>
      </Section>
    </>
  );
}

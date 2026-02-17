import type { Metadata } from 'next';
import { Section } from '@/components/section';
import { createMetadata } from '@/lib/metadata';
import CTA from '../_components/cta';
import Separator from '@/components/separator';

const USE_CASES = [
  {
    title: 'Instant payments & remittances',
    description:
      'Move value 24/7 without unnecessary delays. Individuals and businesses can send and receive cedis onchain for remittances, payouts, and everyday payments.',
  },
  {
    title: 'Programmable finance & DeFi',
    description:
      'Build and use modern financial products denominated in the cedi—lending, savings, and onchain treasury—without FX exposure.',
  },
  {
    title: 'Treasury & institutional settlements',
    description:
      'Reduce friction in corporate treasury, cross-border settlements, and B2B payouts with programmable, auditable cedi liquidity.',
  },
  {
    title: 'Digital commerce & marketplaces',
    description:
      'Integrate the cedi into wallets, marketplaces, and fintech apps so users can pay and get paid in GHS onchain.',
  },
  {
    title: 'Financial access',
    description:
      'Expand participation in digital markets for individuals and businesses who want to hold and use cedis in a digital, programmable form.',
  },
];

export default function UseCasesPage() {
  return (
    <>
      <Section className="flex flex-col gap-10 px-6 py-10 md:py-14">
        <div>
          <h1 className="max-w-xl font-semibold text-3xl tracking-tighter md:text-5xl">
            Use Cases
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground leading-relaxed">
            sGHS enables fast, low-cost, programmable GHS-denominated payments
            for individuals and businesses across Ghana and the diaspora.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2">
          {USE_CASES.map((uc) => (
            <div
              key={uc.title}
              className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-6"
            >
              <h2 className="text-xl font-medium">{uc.title}</h2>
              <p className="text-muted-foreground">{uc.description}</p>
            </div>
          ))}
        </div>
      </Section>
      <Separator />
      <CTA />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return createMetadata({
    title: 'Use Cases',
    description:
      'How sGHS is used: instant payments, remittances, programmable finance, treasury, digital commerce, and financial access.',
    openGraph: { url: '/use-cases' },
    alternates: { canonical: '/use-cases' },
  });
}

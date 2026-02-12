import type { Metadata } from 'next';
import { Section } from '@/components/section';
import { createMetadata } from '@/lib/metadata';
import CTA from '../_components/cta';
import Separator from '@/components/separator';

export default function TransparencyPage() {
  return (
    <>
      <Section className="flex flex-col gap-10 px-6 py-10 md:py-14">
        <div>
          <h1 className="max-w-xl font-semibold text-3xl tracking-tighter md:text-5xl">
            Transparency & Reserves
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground leading-relaxed">
            sGHS adopts a &quot;glass box&quot; approach: every token in
            circulation is backed 1:1 by Ghana cedis or short-term Government of
            Ghana securities held in reserve.
          </p>
        </div>
        <div className="max-w-2xl space-y-8">
          <div>
            <h2 className="text-xl font-medium">On-chain accounting</h2>
            <p className="mt-2 text-muted-foreground">
              All issued, redeemed, and outstanding sGHS tokens are publicly
              visible on the blockchain in real time. Circulating supply is
              always verifiable.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-medium">Reserve policy</h2>
            <p className="mt-2 text-muted-foreground">
              Reserves are held in segregated accounts at regulated Ghanaian
              financial institutions. Assets consist exclusively of cash deposits
              (GHS) for immediate liquidity and short-term Government of Ghana
              securities (T-bills). Reserves never include volatile or
              foreign-denominated assets.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-medium">Verification & attestations</h2>
            <p className="mt-2 text-muted-foreground">
              Reserve balances are published regularly on this Transparency
              page. Independent third-party auditors periodically verify, sign,
              and publish attestations of underlying bank and securities
              balances. On-chain supply data remains publicly accessible so
              users can independently verify that liabilities (tokens) equal
              assets (reserves).
            </p>
          </div>
          <div>
            <h2 className="text-xl font-medium">Governance</h2>
            <p className="mt-2 text-muted-foreground">
              Minting and burning are permissioned under multisignature
              governance, ensuring no single entity can act unilaterally. Clear
              policies govern dispute resolution, redemptions, and operational
              risk management.
            </p>
          </div>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Reserve and supply data will be updated here as the system goes live.
          For the full technical and economic model, see the{' '}
          <a href="/litepaper" className="font-medium text-primary underline">
            litepaper
          </a>
          .
        </p>
      </Section>
      <Separator />
      <CTA />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return createMetadata({
    title: 'Transparency',
    description:
      'How sGHS reserves and supply are verified: on-chain accounting, reserve policy, third-party attestations, and governance.',
    openGraph: { url: '/transparency' },
    alternates: { canonical: '/transparency' },
  });
}

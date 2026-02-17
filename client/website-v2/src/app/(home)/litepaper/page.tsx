import type { Metadata } from 'next';
import Link from 'next/link';
import { Section } from '@/components/section';
import { createMetadata } from '@/lib/metadata';
import CTA from '../_components/cta';
import Separator from '@/components/separator';

export default function LitepaperPage() {
  return (
    <>
      <Section className="flex flex-col gap-10 px-6 py-10 md:py-14">
        <div>
          <h1 className="max-w-xl font-semibold text-3xl tracking-tighter md:text-5xl">
            sGHS Litepaper
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground leading-relaxed">
            StableGHS (sGHS) is a Ghana cedi–pegged, fiat-collateralized token
            designed to enable fast, low-cost, and programmable GHS-denominated
            payments for individuals and businesses across Ghana and the
            Ghanaian diaspora.
          </p>
        </div>
        <div className="max-w-2xl space-y-8 text-muted-foreground leading-relaxed">
          <div>
            <h2 className="text-xl font-medium text-foreground">Abstract</h2>
            <p className="mt-2">
              Each token is backed 1:1 by segregated Ghana cedi reserves held in
              regulated financial institutions and subject to regular
              third-party attestations and transparent reserve reporting. The
              protocol enforces permissioned minting and burning under
              multisignature governance, implements robust AML/KYC and
              transaction monitoring controls, and targets a low-fee,
              mobile-friendly blockchain for settlement.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-medium text-foreground">
              Why a Ghana Cedi–Pegged Stablecoin?
            </h2>
            <p className="mt-2">
              Without a trusted, programmable digital representation of the
              Ghana cedi, Ghana risks being a passive consumer of digital asset
              products denominated in foreign currencies. sGHS unlocks
              participation in the digital asset economy while transacting and
              innovating in the local currency—a bridge that connects
              Ghana&apos;s financial system to the global digital asset economy.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-medium text-foreground">
              Design & mechanism
            </h2>
            <p className="mt-2">
              sGHS is pegged 1:1 with the Ghana cedi (GHS). For every cedi
              deposited into the reserve account, a corresponding sGHS token is
              minted. When a token is redeemed, it is burned and the equivalent
              cedi is released to the user. Reserves consist solely of cash
              (GHS) and short-term Government of Ghana securities—no volatile
              or foreign-denominated assets.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-medium text-foreground">
              Technology & compliance
            </h2>
            <p className="mt-2">
              sGHS will be deployed on widely adopted, open blockchain
              platforms that support smart contracts (EVM-compatible at launch).
              The token follows ERC-20–equivalent standards with access-controlled
              minting and burning, pause controls, and upgrade pathways under
              governance. KYC/AML onboarding and transaction monitoring align
              with Ghana&apos;s regulations and international FATF standards.
            </p>
          </div>
        </div>
        <p className="max-w-2xl text-muted-foreground">
          For the full litepaper including market context, reserve math, risk
          analysis, and roadmap, request the PDF from{' '}
          <Link href="/contact" className="font-medium text-primary underline">
            Contact Moneterea
          </Link>
          . For a deeper technical and regulatory overview, see the whitepaper.
        </p>
      </Section>
      <Separator />
      <CTA />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return createMetadata({
    title: 'Litepaper',
    description:
      'sGHS litepaper: economic model, 1:1 reserves, technical architecture, compliance and governance, and risk mitigation.',
    openGraph: { url: '/litepaper' },
    alternates: { canonical: '/litepaper' },
  });
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Section } from '@/components/section';
import { createMetadata } from '@/lib/metadata';
import CTA from '../_components/cta';
import Separator from '@/components/separator';

export default function WhySghsPage() {
  return (
    <>
      <Section className="flex flex-col gap-8 px-6 py-10 md:py-14">
        <h1 className="max-w-xl font-semibold text-3xl tracking-tighter md:text-5xl">
          Why sGHS?
        </h1>
        <div className="max-w-2xl space-y-6 text-muted-foreground leading-relaxed">
          <p>
            Ghana stands at a crossroads: the global digital asset economy is in
            the multi‑trillion dollar range, yet much of this innovation and
            liquidity bypasses the cedi. Without a trusted, programmable
            digital representation of the Ghana cedi, Ghana risks being a
            passive consumer of digital asset products denominated in dollars or
            other foreign currencies—reinforcing excessive dollarization and
            limiting the country&apos;s monetary sovereignty in the digital era.
          </p>
          <p>
            <strong className="text-foreground">sGHS (Stable Ghana Cedi)</strong>{' '}
            is designed to change this trajectory. By introducing a fully
            reserved, regulator-aligned stablecoin pegged 1:1 to the Ghana cedi,
            we unlock the ability for Ghanaians to directly participate in the
            digital asset economy while transacting and innovating in their own
            currency.
          </p>
          <p>
            sGHS offers Ghana not only a stable digital rail for everyday
            payments, but also a gateway for developers, entrepreneurs, and
            investors to build applications, services, and markets anchored in
            the cedi. It is a bridge that connects Ghana&apos;s financial system
            to the global digital asset economy, ensuring that innovation,
            liquidity, and opportunity flow through the cedi rather than around
            it.
          </p>
          <p>
            <Link href="/litepaper" className="font-medium text-primary underline">
              Read the litepaper
            </Link>{' '}
            for the full economic model, technical architecture, compliance
            framework, and roadmap.
          </p>
        </div>
      </Section>
      <Separator />
      <CTA />
    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  return createMetadata({
    title: 'Why sGHS',
    description:
      'Why a Ghana cedi–pegged stablecoin? Learn how sGHS unlocks participation in the digital asset economy while keeping the cedi at the centre.',
    openGraph: { url: '/why-sghs' },
    alternates: { canonical: '/why-sghs' },
  });
}

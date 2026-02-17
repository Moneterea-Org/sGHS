import type { Metadata } from 'next';
import Separator from '@/components/separator';
import { createMetadata } from '@/lib/metadata';
import CTA from '../_components/cta';
import TechnologyContent from './_components/content';
import Hero from './_components/hero';

export default function TechnologyPage() {
  return (
    <>
      <Hero />
      <Separator />
      <TechnologyContent />
      <Separator />
      <CTA />
    </>
  );
}

export const metadata: Metadata = createMetadata({
  title: 'Technology',
  description:
    'How ThinkLedger is built: secure, scalable accounting and operations platform with industry modules, full audit trails, and integrations.',
  openGraph: { url: '/technology' },
  alternates: { canonical: '/technology' },
});

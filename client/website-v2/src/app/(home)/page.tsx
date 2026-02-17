import Hero from '@/app/(home)/_components/hero';
import Separator from '@/components/separator';
import { BuiltForTrust } from './_components/built-for-trust';
import CTA from './_components/cta';
import { FAQ } from './_components/faq';
import { TheShift } from './_components/the-shift';
import { TheVision } from './_components/the-vision';
import { WhatIsSghs } from './_components/what-is-sghs';
import { WhoItsFor } from './_components/who-its-for';
import { WhyItMatters } from './_components/why-it-matters';

export default function Home() {
  return (
    <>
      <Hero />
      <Separator />
      <TheShift />
      <Separator />
      <WhatIsSghs />
      <Separator />
      <WhyItMatters />
      <Separator />
      <BuiltForTrust />
      <Separator />
      <WhoItsFor />
      <Separator />
      <TheVision />
      <Separator />
      <FAQ />
      <Separator />
      <CTA />
    </>
  );
}

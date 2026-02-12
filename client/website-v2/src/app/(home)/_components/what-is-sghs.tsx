import { Section } from '@/components/section';

const BULLETS = [
  'Minted when cedis are deposited',
  'Transferred instantly',
  'Integrated into digital applications',
  'Redeemed at any time',
];

export function WhatIsSghs() {
  return (
    <Section className="relative w-full border-border border-t border-dashed pt-10">
      <div className="flex flex-col gap-6 px-6">
        <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
          What Is sGHS?
        </h2>
        <p className="max-w-2xl text-left text-lg text-muted-foreground leading-relaxed">
          sGHS is a 1:1 asset-backed digital representation of the Ghanaian
          cedi. Each token is fully backed by real cedi reserves held in secure,
          segregated accounts. It can be:
        </p>
        <ul className="max-w-2xl list-inside list-disc space-y-2 text-left text-muted-foreground">
          {BULLETS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="max-w-2xl text-left text-lg font-medium">
          It&apos;s digital value backed by real money.
        </p>
      </div>
    </Section>
  );
}

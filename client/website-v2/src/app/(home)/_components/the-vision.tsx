import { Section } from '@/components/section';

const PILLARS = [
  'Digital commerce',
  'Cross-border settlements',
  'Programmable finance',
  'Emerging financial services',
];

export function TheVision() {
  return (
    <Section className="relative w-full border-border border-t border-dashed pt-10">
      <div className="flex flex-col gap-6 px-6 pb-6">
        <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
          The Cedi in a Digital Economy.
        </h2>
        <p className="max-w-2xl text-left text-lg text-muted-foreground leading-relaxed">
          As financial infrastructure shifts onchain, the unit of account
          matters. sGHS ensures the Ghanaian cedi remains central in:
        </p>
        <ul className="max-w-2xl list-inside list-disc space-y-2 text-left text-muted-foreground">
          {PILLARS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

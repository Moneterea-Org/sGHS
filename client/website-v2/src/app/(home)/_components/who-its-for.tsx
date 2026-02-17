import { User, Building2, Code2, Landmark } from 'lucide-react';
import { Section } from '@/components/section';

const AUDIENCES = [
  {
    Icon: User,
    title: 'Individuals',
    description:
      'Move money instantly. Participate in digital platforms. Hold digital cedis securely.',
  },
  {
    Icon: Building2,
    title: 'Businesses',
    description:
      'Automate payouts. Simplify cross-border settlements. Reduce treasury friction.',
  },
  {
    Icon: Code2,
    title: 'Developers',
    description:
      'Integrate the cedi directly into wallets, marketplaces, fintech apps, and financial protocols.',
  },
  {
    Icon: Landmark,
    title: 'Institutions',
    description:
      'Deploy programmable cedi liquidity within compliant frameworks.',
  },
];

export function WhoItsFor() {
  return (
    <Section className="relative w-full border-border border-t border-dashed pt-10">
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2 px-6">
          <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            Built for an Entire Economy.
          </h2>
        </div>
        <div className="w-full border-border border-t border-dashed">
          <div className="grid grid-cols-1 divide-x divide-y divide-dashed divide-border text-left sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCES.map((item) => (
              <div
                className="group flex flex-col gap-4 p-6 hover:bg-card/80"
                key={item.title}
              >
                <item.Icon className="h-8 w-8 stroke-1 transition-transform group-hover:rotate-6 group-hover:scale-105" />
                <div className="flex flex-col">
                  <h3 className="text-xl font-medium tracking-tight">
                    {item.title}
                  </h3>
                  <p className="max-w-xs text-base text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

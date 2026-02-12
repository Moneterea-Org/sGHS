import { Shield, Eye, Scale } from 'lucide-react';
import Link from 'next/link';
import { Section } from '@/components/section';

const PILLARS = [
  {
    Icon: Shield,
    title: 'Full Reserve Backing',
    description:
      'Every sGHS is backed 1:1 by Ghanaian cedis.',
  },
  {
    Icon: Eye,
    title: 'Transparent Oversight Model',
    description:
      'Clear issuance, redemption, and reserve processes.',
  },
  {
    Icon: Scale,
    title: 'Compliance-First Architecture',
    description:
      'KYC, AML controls, and operational governance embedded from day one.',
  },
];

export function BuiltForTrust() {
  return (
    <Section className="relative w-full border-border border-t border-dashed pt-10">
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2 px-6">
          <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            Stability Without Compromise.
          </h2>
          <p className="max-w-xl text-left text-lg text-muted-foreground leading-relaxed tracking-tight lg:max-w-lg">
            sGHS is built on three non-negotiables:
          </p>
        </div>
        <div className="w-full border-border border-t border-dashed">
          <div className="grid grid-cols-1 divide-x divide-y divide-dashed divide-border text-left sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((item) => (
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
        <div className="px-6 pb-4">
          <Link
            href="/transparency"
            className="text-sm font-medium text-primary hover:underline"
          >
            View transparency & reserves →
          </Link>
        </div>
      </div>
    </Section>
  );
}

import { ArrowRight } from 'lucide-react';
import type React from 'react';
import Link from 'next/link';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';

export default function CTA(): React.ReactElement {
  return (
    <Section className="relative grid gap-8 px-4 py-10 sm:grid-cols-2 md:py-14 lg:px-6 lg:py-16">
      <h2 className="max-w-xl font-semibold text-3xl tracking-tight md:text-5xl">
        The Future of the Cedi Starts Now.
      </h2>

      <div className="flex w-full items-center">
        <div className="max-w-xl space-y-4">
          <p className="text-muted-foreground text-sm md:text-base">
            Create an account to get started, explore use cases to see how sGHS
            can work for you, or reach out to Moneterea for institutional and
            partnership inquiries.
          </p>
          <div className="flex flex-row flex-wrap gap-3">
            <Button asChild className="group gap-4" size="lg">
              <Link href="/contact">
                Create an Account
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button asChild className="group gap-4" size="lg" variant="outline">
              <Link href="/use-cases">
                Explore Use Cases
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button
              asChild
              className="group gap-4 bg-transparent shadow-none"
              size="lg"
              variant="outline"
            >
              <Link href="/contact">
                Contact Moneterea
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </Section>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import {
  getIndustryBySlug,
  industrySlugs,
} from '@/lib/industries';
import { createMetadata } from '@/lib/metadata';

interface IndustryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function IndustryPage({ params }: IndustryPageProps) {
  const { slug } = await params;
  const industry = getIndustryBySlug(slug);
  if (!industry) notFound();

  return (
    <>
      <Section className="px-4 py-16 sm:px-6 sm:py-24 md:py-28">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-medium text-primary">
            {industry.category === 'industry' ? 'Industry' : 'Capability'}
          </p>
          <h1 className="mt-2 font-semibold text-4xl tracking-tight text-foreground md:text-5xl">
            {industry.name}
          </h1>
          <p className="mt-4 text-xl text-muted-foreground">
            {industry.tagline}
          </p>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            {industry.shortDescription}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link href="/contact">Get in touch</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/pricing">View pricing</Link>
            </Button>
          </div>
        </div>
      </Section>

      <div className="border-border border-t border-dashed">
        {industry.sections.map((section, idx) => (
          <Section
            key={section.title}
            className="px-4 py-12 sm:px-6 md:py-16"
          >
            <div className="mx-auto max-w-3xl">
              <h2 className="font-semibold text-2xl tracking-tight text-foreground md:text-3xl">
                {section.title}
              </h2>
              <ul className="mt-6 list-none space-y-4 pl-0">
                {section.body.map((paragraph, pIdx) => (
                  <li
                    key={pIdx}
                    className="text-muted-foreground leading-relaxed"
                  >
                    {paragraph}
                  </li>
                ))}
              </ul>
            </div>
          </Section>
        ))}
      </div>

      <Section className="border-border border-t border-dashed px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-semibold text-2xl tracking-tight text-foreground">
            Ready to see it in action?
          </h2>
          <p className="mt-2 text-muted-foreground">
            Talk to us about your requirements and we’ll show you how ThinkLedger
            fits your {industry.category === 'industry' ? 'industry' : 'workflow'}.
          </p>
          <Button asChild className="mt-6" size="lg">
            <Link href="/contact">Contact sales</Link>
          </Button>
        </div>
      </Section>
    </>
  );
}

export async function generateStaticParams() {
  return industrySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: IndustryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const industry = getIndustryBySlug(slug);
  if (!industry) return {};
  return createMetadata({
    title: industry.name,
    description: industry.shortDescription,
    openGraph: { url: `/industries/${slug}` },
    alternates: { canonical: `/industries/${slug}` },
  });
}

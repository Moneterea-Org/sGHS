import type { Metadata } from 'next';
import Link from 'next/link';
import { title as homeTitle } from '@/app/layout.shared';
import { Section } from '@/components/section';
import { createMetadata } from '@/lib/metadata';

const LAST_UPDATED = '12 January 2026';

export default function TermsOfService() {
  return (
    <>
      <Section className='p-4 text-center lg:p-6'>
        <h1 className='mb-2 font-bold text-3xl leading-tight tracking-tighter md:text-4xl'>
          Terms of Service
        </h1>
        <p className='text-muted-foreground text-sm'>
          ThinLedge Innovations Ltd Platform Terms of Service · Last updated:{' '}
          {LAST_UPDATED}
        </p>
      </Section>
      <Section>
        <div className='grid divide-y divide-dashed divide-border'>
          {sections.map((section) => (
            <div className='group p-6 transition-all' key={section.title}>
              <h2 className='mb-4 font-semibold text-xl tracking-tight'>
                {section.title}
              </h2>
              <div className='prose prose-sm prose-zinc dark:prose-invert max-w-none'>
                {section.content}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

const sections = [
  {
    title: 'Introduction',
    content: (
      <p>
        Thank you for choosing ThinLedge Innovations Ltd (TIL). We offer a
        comprehensive platform that includes         ThinkLedger — our
        enterprise-level accounting software tailored for sectors such as
        banking, microfinance, retail, manufacturing, agriculture,
        healthcare, education, legal practices, and finance — along with related technology products,
        tools, websites, and services. By accessing or using the platform, you
        enter a legally binding agreement with TIL. Section A (these Platform
        Terms) applies broadly; product-specific terms may apply to certain
        offerings. If you act for a business or client, you bind them to these
        terms.
      </p>
    ),
  },
  {
    title: 'Accepting the Agreement',
    content: (
      <p>
        Platform use requires agreement to these terms and our Privacy Policy.
        To use the platform, you confirm that you are 18 or older and able to
        form contracts, are not barred by Ghanaian or other relevant laws, and
        for certain services you authorize TIL and its affiliates to access or
        refresh your data as needed for the service (per our Privacy Policy),
        for as long as your account is active.
      </p>
    ),
  },
  {
    title: 'Your License to Use the Platform',
    content: (
      <p>
        Use the platform lawfully for internal, non-commercial purposes unless
        otherwise agreed. Beta features are provided &quot;as is&quot; for
        trial. We grant a limited, revocable, non-transferable license to
        install and use paid or trial software per order terms — not a sale.
        Backup copies are allowed with notices intact. Reverse-engineering is
        not permitted.
      </p>
    ),
  },
  {
    title: 'Accounts',
    content: (
      <p>
        Create an account with accurate details (including any required
        identity verification). You are responsible for account security;
        notify us as soon as possible of any breach. Inaccurate information may
        limit access or cause issues.
      </p>
    ),
  },
  {
    title: 'Payments and Cancellations',
    content: (
      <p>
        Some features are free; others require fees or subscriptions (e.g. in
        Ghana Cedis or equivalent). Provide valid payment information; we may
        auto-renew and update via card networks. Annual plans receive renewal
        notices. You may cancel at any time via your account (effective at the
        end of the current period; no mid-period refunds unless otherwise stated
        in our sales policy). Trials may require purchase to continue.
      </p>
    ),
  },
  {
    title: 'Content and Data Ownership',
    content: (
      <p>
        Your inputs (text, files, and other &quot;Content&quot;) remain
        yours; you retain intellectual property rights. Posting Content
        grants TIL a worldwide, non-exclusive, royalty-free license to host,
        display, modify, and use it for platform operation and improvement. We
        own de-identified and aggregated usage data. TIL retains all platform
        intellectual property.
      </p>
    ),
  },
  {
    title: 'Prohibited Conduct',
    content: (
      <p>
        You must not: break laws; post illegal or harmful content; spread
        malware or spam; impersonate others; reverse-engineer the platform;
        scrape without permission; infringe intellectual property; or misuse the
        platform for backups or archiving beyond permitted use. We may monitor
        and remove content and report where required by law. Repeat violators
        may be terminated.
      </p>
    ),
  },
  {
    title: 'Digital Assistants (e.g. Nyansapo, Pempamsie)',
    content: (
      <p>
        AI tools on the platform are designed to enhance your experience but
        may make errors — please verify outputs. Your inputs may be used to
        improve these tools; you grant the permissions needed for that
        use.
      </p>
    ),
  },
  {
    title: 'Termination',
    content: (
      <p>
        You may cancel via your account. We may suspend or terminate access at
        any time. Deleting an app does not cancel your subscription or delete
        data — use account settings or contact support to do so. After
        termination: stop use and pay any outstanding dues. No refunds for
        unused periods unless otherwise stated.
      </p>
    ),
  },
  {
    title: 'Disclaimers',
    content: (
      <p>
        The platform is provided &quot;as is&quot; without warranties of any
        kind, express or implied, including merchantability, fitness for a
        particular purpose, or non-infringement. TIL does not guarantee
        uninterrupted access, error-free operation, or specific results. Beta
        features and AI outputs carry no reliability promises — users should
        verify independently.
      </p>
    ),
  },
  {
    title: 'Limitation of Liability',
    content: (
      <p>
        To the fullest extent allowed by Ghanaian law, TIL, its affiliates, and
        partners are not liable for indirect, incidental, consequential,
        special, or punitive damages (e.g. lost profits, data loss) arising from
        use of the platform, even if advised of the possibility. Total
        liability will not exceed the fees you paid in the prior 12 months.
        This applies regardless of negligence except in cases of gross
        negligence or willful misconduct.
      </p>
    ),
  },
  {
    title: 'Indemnity',
    content: (
      <p>
        You agree to indemnify, defend, and hold harmless TIL, its officers,
        directors, employees, and affiliates from claims, losses, or damages
        arising from your content, violations of this agreement, or infringement
        of third-party rights. TIL will control the defense and may approve
        settlements.
      </p>
    ),
  },
  {
    title: 'Disputes and Governing Law',
    content: (
      <p>
        This agreement is governed by the laws of Ghana. Disputes are first
        subject to good-faith negotiation; unresolved disputes may proceed to
        arbitration in Accra under the Ghana Arbitration Act or to courts if
        arbitration does not apply. No class actions; the prevailing party may
        recover reasonable fees. The platform may be used only in a manner
        consistent with Ghanaian law and other applicable jurisdictions, and
        must not be exported to countries subject to embargoes or comprehensive
        sanctions.
      </p>
    ),
  },
  {
    title: 'Contact',
    content: (
      <>
        <p>
          For questions about these terms, please use our contact channel:
        </p>
        <div className="mt-2">
          <Link
            className="inline-flex items-center text-fd-primary underline duration-300 hover:text-fd-primary/70"
            href="/contact"
          >
            Contact us
          </Link>
        </div>
      </>
    ),
  },
];

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const _params = await props.params;
  const description = `Terms of service for ${homeTitle}, a product of ThinLedge Innovations Ltd. Last updated ${LAST_UPDATED}.`;

  return createMetadata({
    title: 'Terms of Service',
    description,
    openGraph: {
      url: '/terms',
    },
    alternates: {
      canonical: '/terms',
    },
  });
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { title as homeTitle } from '@/app/layout.shared';
import { Section } from '@/components/section';
import { createMetadata } from '@/lib/metadata';

const LAST_UPDATED = '12 January 2026';

export default function PrivacyPolicy() {
  return (
    <>
      <Section className='p-4 text-center lg:p-6'>
        <h1 className='mb-2 font-bold text-3xl leading-tight tracking-tighter md:text-4xl'>
          Privacy Policy
        </h1>
        <div className='flex flex-wrap items-center justify-center gap-2'>
          <p className='text-muted-foreground text-sm'>
            Last updated: {LAST_UPDATED}
          </p>
          <span className='text-muted-foreground text-sm'>·</span>
          <Link
            className='text-muted-foreground text-sm underline hover:text-foreground'
            href='/terms'
          >
            Terms of Service
          </Link>
        </div>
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
    title: 'Scope and our role',
    content: (
      <p>
        ThinLedge Innovations Ltd (&quot;ThinLedge,&quot; &quot;we,&quot;
        &quot;us,&quot; or &quot;our&quot;) uses technology responsibly and
        respects your right to privacy. This Privacy Statement describes how we
        collect, use, share, and process personal information through our
        services — including our websites, mobile apps, ThinkLedger platform,
        and related interactions (the &quot;Services&quot;). It applies
        globally to ThinLedge products and services. Supplemental statements may
        apply to specific offerings. We act as the data controller (or
        equivalent under applicable laws) when we determine the purposes and
        means of processing your personal information.
      </p>
    ),
  },
  {
    title: 'Information you provide',
    content: (
      <ul className='ml-4 list-disc space-y-2'>
        <li>
          <strong>Contact and account data:</strong> When you or your
          organization create an account or use our platforms, we may collect
          name, company name, business registration number, tax identification
          number, billing or mailing addresses, phone number, email address,
          profile photo, payment information, purchase history, preferences,
          subscription details, username, and account credentials.
        </li>
        <li>
          <strong>Identity verification:</strong> For tasks such as tax filing
          or account security, we may collect name, date of birth,
          government-issued ID details, and similar data as permitted by law.
        </li>
      </ul>
    ),
  },
  {
    title: 'ID card verification',
    content: (
      <p>
        Where we offer ID card verification, we collect only the minimum
        necessary: the full name and ID number you enter, and a scan or image
        of your ID (e.g. Ghana Card or equivalent). Data is used solely to
        validate that entered details align with the submitted ID for
        registration or onboarding accuracy. Scans are held temporarily and
        then deleted; matched data is retained only as part of your profile.
        We do not use this data for marketing or share it with third parties.
        We implement encryption, access controls, and comply with applicable
        data protection law (e.g. Ghana&apos;s Data Protection Act, Act 843).
      </p>
    ),
  },
  {
    title: 'How we use your information',
    content: (
      <p>
        We use your information to provide, operate, and improve our services;
        to personalize your experience; to comply with legal obligations; and
        to communicate with you in line with your preferences. We limit
        personal data use to what is necessary for these purposes and do not
        use it for marketing or third-party sharing without your consent where
        required by law.
      </p>
    ),
  },
  {
    title: 'Data security',
    content: (
      <ul className='ml-4 list-disc space-y-2'>
        <li>Data is encrypted in transit and at rest where applicable.</li>
        <li>We use access controls and audit practices appropriate for
          financial and personal data.</li>
        <li>We follow industry practices and applicable regulations for data
          protection.</li>
      </ul>
    ),
  },
  {
    title: 'Your rights and controls',
    content: (
      <p>
        Depending on your location, you may have rights to access, correct,
        export, or delete your data, to object to or restrict certain
        processing, and to withdraw consent. You can manage privacy settings and
        integration permissions in your account. To exercise your rights or ask
        questions about our practices, please use our contact channel below.
      </p>
    ),
  },
  {
    title: 'Updates and contact',
    content: (
      <>
        <p>
          We may update this privacy statement from time to time. We will
          notify you of significant changes through the platform or other
          appropriate channels.
        </p>
        <p className="mt-3">
          For questions about your privacy or how we handle your data:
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
  const description = `Privacy Policy for ${homeTitle}, a product of ThinLedge Innovations Ltd. Last updated ${LAST_UPDATED}.`;

  return createMetadata({
    title: 'Privacy Policy',
    description,
    openGraph: {
      url: '/privacy',
    },
    alternates: {
      canonical: '/privacy',
    },
  });
}

import { InlineLink } from '@/components/inline-link';
import { Section } from '@/components/section';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faq = [
  {
    question: 'What is sGHS?',
    answer:
      'sGHS (Stable Ghana Cedi) is a 1:1 asset-backed digital representation of the Ghanaian cedi. Each token is fully backed by real cedi reserves held in secure, segregated accounts at regulated financial institutions. It can be minted when cedis are deposited, transferred instantly, integrated into digital applications, and redeemed at any time.',
  },
  {
    question: 'Is sGHS really 1:1 backed?',
    answer:
      'Yes. Every sGHS in circulation is backed 1:1 by Ghana cedis or short-term Government of Ghana securities held in reserve. Reserves are held in segregated accounts and subject to regular third-party attestations and transparent reporting. We never use volatile or foreign-denominated assets.',
  },
  {
    question: 'Who can use sGHS?',
    answer:
      'sGHS is built for individuals, businesses, developers, and institutions. Individuals can move money instantly and hold digital cedis securely. Businesses can automate payouts and simplify cross-border settlements. Developers can integrate the cedi into wallets, marketplaces, and fintech apps. Institutions can deploy programmable cedi liquidity within compliant frameworks.',
  },
  {
    question: 'How does minting and redemption work?',
    answer:
      'To mint: you deposit cedis through an authorized partner (bank or mobile money); once confirmed, the equivalent amount of sGHS is minted to your blockchain wallet. To redeem: you send sGHS back to the issuer; tokens are burned and the equivalent cedis are credited to your linked bank account. The process is designed to keep circulating supply and reserves in a strict 1:1 ratio.',
  },
  {
    question: 'Is sGHS regulated and compliant?',
    answer:
      'sGHS is designed to operate within Ghana’s legal frameworks, including alignment with the Bank of Ghana and SEC. We implement robust KYC/AML controls, transaction monitoring, and governance practices so sGHS is a trusted component of the financial system.',
  },
  {
    question: 'How do I get started?',
    answer:
      'Create an account to get started, explore use cases to see how sGHS can work for you, or contact Moneterea for institutional or partnership inquiries.',
  },
];

export const FAQ = () => (
  <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
    <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
      <h4 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
        Frequently Asked Questions
      </h4>
      <p className="max-w-xl text-left text-lg text-muted-foreground leading-relaxed tracking-tight lg:max-w-lg">
        Still have questions?{' '}
        <InlineLink className="no-underline" href="/contact">
          Contact us
        </InlineLink>
      </p>
    </div>

    <Accordion
      className="w-full divide-dashed divide-border"
      collapsible
      type="single"
    >
      {faq.map((item, index) => (
        <AccordionItem
          key={`${item.question}-${index}`}
          value={`index-${index}`}
        >
          <AccordionTrigger className="rounded-none px-4 hover:bg-card hover:no-underline data-[state=open]:bg-card">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="p-4">{item.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </Section>
);

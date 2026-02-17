import type React from 'react';
import { Section } from '@/components/section';

export default function About(): React.ReactElement {
  return (
    <>
    <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
        <h4 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
          Our story
        </h4>
      </div>

      <div className="gap-4 px-6 py-10 md:py-14">
        <div className="prose dark:prose-invert w-full space-y-4">
          <p className="text-lg">
            Too many businesses run on generic accounting software plus
            spreadsheets and disconnected tools. Banks and microfinance
            institutions need branch support and loan books; manufacturers need
            job costing and WIP; retailers need POS and inventory tied to the
            books; law firms need matter-based accounting and trust management;
            funds need capital calls and LP reporting. One size does not fit all.
          </p>

          <p className="text-lg">
            ThinkLedger is built for that. Developed by ThinLedge Innovations
            Ltd and incorporated in Ghana, we provide one platform with
            industry-specific functionality—banking, microfinance,
            manufacturing, retail, agriculture, law, venture capital,
            education, healthcare—and full
            accounting capabilities: general ledger, payroll, inventory, POS,
            invoicing, expenses, assets, reports, CRM, suppliers, and tax-ready
            multi-company. Everything posts to a single source of truth, with
            compliance and audit trails built in.
          </p>

          <p className="text-lg">
            We are not layering a few add-ons on top of generic software. We
            are building the financial operating system that fits how your
            industry actually works—so you can close the books faster, see
            real-time insight, and stay in control.
          </p>
        </div>
      </div>
    </Section>

    <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
      <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
        <h4 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
          Why ThinkLedger?
        </h4>
      </div>
      <div className="gap-4 px-6 py-10 md:py-14">
        <div className="prose dark:prose-invert w-full space-y-4">
          <p className="text-lg">
            ThinkLedger is inspired by two Akan Adinkra symbols:{' '}
            <strong>Nyansapo</strong> and <strong>Pempamsie</strong>. Nyansapo
            represents wisdom, ingenuity, intelligence, and patience—qualities
            at the heart of every sound business. Pempamsie, meaning &quot;Sew
            in readiness&quot; in Akan, symbolizes foresight, preparedness,
            steadfastness, resilience, courage, and fearlessness—the bedrock of
            lasting enterprise.
          </p>
          <p className="text-lg">
            ThinkLedger is where those two forces meet: sharp thinking married
            to enterprise-grade financial management. It&apos;s not just a
            name—it&apos;s a philosophy encoded in Adinkra wisdom, translated
            for modern finance. Think deeply. Build resiliently.
          </p>
        </div>
      </div>
    </Section>
    </>
  );
}

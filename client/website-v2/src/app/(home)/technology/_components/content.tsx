import type React from 'react';
import { Section } from '@/components/section';

export default function TechnologyContent(): React.ReactElement {
  return (
    <>
      <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
          <h2 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            One platform, many dimensions
          </h2>
        </div>
        <div className="gap-4 px-6 py-10 md:py-14">
          <div className="prose dark:prose-invert w-full space-y-4">
            <p className="text-lg">
              ThinkLedger runs on a single core: a double-entry general ledger
              with a flexible chart of accounts, multi-entity and
              multi-currency support, and segment reporting. Industry modules
              (banking, microfinance, manufacturing, retail, agriculture, law,
              VC, education, healthcare) and capabilities (payroll, inventory,
              POS, invoicing, expenses, assets, branch support) plug into this
              core so every transaction posts
              to one source of truth.
            </p>
            <p className="text-lg">
              You get one set of books, one close process, and one reporting
              engine—whether you run one entity or many, in one country or
              several. No copying data between systems or reconciling
              spreadsheets.
            </p>
          </div>
        </div>
      </Section>

      <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
          <h2 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            AI assistants: Nyansapo & Pempamsie
          </h2>
        </div>
        <div className="gap-4 px-6 py-10 md:py-14">
          <div className="prose dark:prose-invert w-full space-y-4">
            <p className="text-lg">
              ThinkLedger includes AI-powered assistants inspired by the same
              Adinkra wisdom behind our name. <strong>Nyansapo</strong> brings
              wisdom and ingenuity into the product—helping with guidance,
              answers, and day-to-day assistance. <strong>Pempamsie</strong>,
              our advanced AI, supports foresight and preparedness: deeper
              analytics, smarter workflows, and readiness for what’s next.
            </p>
            <p className="text-lg">
              Both are built to enhance how you work without replacing your
              judgment. Use them for faster data entry, clearer reporting, and
              actionable insight—while you stay in control of every number.
            </p>
          </div>
        </div>
      </Section>

      <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
          <h2 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            Security & compliance by design
          </h2>
        </div>
        <div className="gap-4 px-6 py-10 md:py-14">
          <div className="prose dark:prose-invert w-full space-y-4">
            <p className="text-lg">
              Financial data is sensitive. We build security and auditability
              into the product from the ground up.
            </p>
            <ul className="list-disc space-y-2 pl-6 text-lg">
              <li>
                <strong>Encryption</strong> — Data encrypted in transit (TLS)
                and at rest. Sensitive fields are protected so only authorised
                users and processes can access them.
              </li>
              <li>
                <strong>Role-based access</strong> — Permissions are granular:
                by module, entity, and action. Segregation of duties is
                configurable so billing, payments, and approvals stay
                separate where required.
              </li>
              <li>
                <strong>Audit trails</strong> — Every material change is logged:
                who did what, when, and from where. No silent edits. Logs
                support external audits and internal reviews.
              </li>
              <li>
                <strong>Availability</strong> — Hosted on resilient
                infrastructure with backups, failover, and defined recovery
                objectives so your team can close the books on schedule.
              </li>
            </ul>
          </div>
        </div>
      </Section>

      <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
          <h2 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            APIs & integrations
          </h2>
        </div>
        <div className="gap-4 px-6 py-10 md:py-14">
          <div className="prose dark:prose-invert w-full space-y-4">
            <p className="text-lg">
              ThinkLedger exposes REST APIs and webhooks so you can connect your
              existing tools: case or matter management, document management,
              payroll and HR, banking and payment gateways, and data warehouses.
            </p>
            <p className="text-lg">
              Sync is bidirectional where it matters: push invoices and payments
              into the ledger, pull reports and dimensions out. Webhooks notify
              external systems when key events happen (e.g. invoice approved,
              payment posted) so you can automate workflows and keep systems in
              sync without manual steps.
            </p>
          </div>
        </div>
      </Section>

      <Section className="grid divide-y divide-dashed divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex flex-col gap-2 px-6 py-10 md:py-14">
          <h2 className="text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            Scale & performance
          </h2>
        </div>
        <div className="gap-4 px-6 py-10 md:py-14">
          <div className="prose dark:prose-invert w-full space-y-4">
            <p className="text-lg">
              The platform is built to handle large volumes: thousands of
              transactions per day, hundreds of entities, and long retention
              for reporting and audit. Query and reporting layers are tuned so
              dashboards and period close stay fast as data grows.
            </p>
            <p className="text-lg">
              Multi-tenant architecture keeps your data isolated while
              benefiting from shared infrastructure and continuous updates.
              We deploy regularly with backward-compatible APIs and clear
              release notes so you can plan upgrades and adopt new features when
              you’re ready.
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}

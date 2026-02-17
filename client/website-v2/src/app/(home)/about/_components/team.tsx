import { Section } from '@/components/section';
import { cn } from '@/lib/utils';

const team = [
  {
    role: 'Founder & CEO',
    background: 'SaaS & operations',
    responsibility:
      'Product vision, go-to-market, partnerships, and company strategy',
  },
  {
    role: 'Lead Developer',
    background: 'Full-stack & platform',
    responsibility:
      'Platform backend, APIs, security, and integration infrastructure',
  },
  {
    role: 'UX / Product Designer',
    background: 'B2B and finance',
    responsibility:
      'User flows, dashboards, reporting UX, and accessibility',
  },
  {
    role: 'Partnerships & Growth',
    background: 'Industry relationships',
    responsibility:
      'Customer onboarding, implementation support, and stakeholder engagement',
  },
];

const Team = () => {
  return (
    <Section className="relative w-full pt-10">
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2 px-6">
          <h2 className="font-semibold text-3xl tracking-tighter md:text-5xl">
            Founding team
          </h2>
          <p className="max-w-xl text-lg text-muted-foreground leading-relaxed tracking-tight">
            Experience in accounting software, SaaS operations, and
            industry-specific product—focused on building one platform that
            fits how you work.
          </p>
        </div>

        <div
          className={cn(
            'grid gap-6 border-border border-t border-dashed px-6 pt-6',
            'sm:grid-cols-2 lg:grid-cols-4'
          )}
        >
          {team.map((member) => (
            <div
              className="flex flex-col gap-2 rounded-lg border border-border border-dashed bg-card p-4 hover:bg-card/80"
              key={member.role}
            >
              <h3 className="font-medium tracking-tight">{member.role}</h3>
              <p className="text-muted-foreground text-sm">
                {member.background}
              </p>
              <p className="text-muted-foreground/90 text-sm">
                {member.responsibility}
              </p>
            </div>
          ))}
        </div>
        <p className="px-6 text-muted-foreground text-sm">
          Advisory support: accounting and audit, industry verticals, and
          platform technology.
        </p>
      </div>
    </Section>
  );
};

export default Team;

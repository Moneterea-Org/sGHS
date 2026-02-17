import { Section } from '@/components/section';

export function TheShift() {
  return (
    <Section className="relative w-full pt-10">
      <div className="flex flex-col gap-6 px-6">
        <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
          Ghana Is Moving Forward. Its Money Should Too.
        </h2>
        <div className="max-w-2xl space-y-3 text-left text-lg text-muted-foreground leading-relaxed">
          <p>Finance is becoming programmable.</p>
          <p>Commerce is becoming global.</p>
          <p>Settlement is becoming instant.</p>
          <p>
            But national currencies are still locked in legacy rails. sGHS
            bridges that gap by bringing the Ghana cedi onchain.
          </p>
        </div>
      </div>
    </Section>
  );
}

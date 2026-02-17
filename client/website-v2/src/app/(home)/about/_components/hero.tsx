import Image from 'next/image';
import Balancer from 'react-wrap-balancer';
import { Section } from '@/components/section';

const Hero = () => (
  <Section className="relative w-full overflow-hidden px-4 py-16 sm:px-16 sm:py-24 md:py-32">
    <div className="mx-auto flex flex-col items-center justify-center gap-8">
      <div className="flex flex-col items-center gap-6 text-center">
        <Image
          alt="ThinkLedger"
          className="transition-transform hover:scale-105"
          height={200}
          priority
          src="/icon.png"
          width={200}
        />
        <p className="text-muted-foreground/80 text-sm font-medium uppercase tracking-widest">
          A product of ThinLedge Innovations Ltd
        </p>
        <h1 className="max-w-2xl bg-gradient-to-b from-foreground to-muted-foreground/70 bg-clip-text font-semibold text-4xl text-transparent tracking-tighter sm:text-6xl md:text-7xl">
          <Balancer>
            Accounting that fits your industry
          </Balancer>
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground/90 md:text-xl">
          <Balancer>
            One platform for banking, microfinance, manufacturing, retail,
            agriculture, law, VC, education, healthcare, and more—with full
            ledger, payroll, inventory, branch support, and compliance built in.
          </Balancer>
        </p>
      </div>
    </div>
  </Section>
);

export default Hero;

import Balancer from 'react-wrap-balancer';
import { Section } from '@/components/section';

const Hero = () => (
  <Section className="relative w-full overflow-hidden px-4 py-16 sm:px-16 sm:py-24 md:py-32">
    <div className="mx-auto flex flex-col items-center justify-center gap-6 text-center">
      <h1 className="max-w-2xl font-semibold text-4xl tracking-tighter sm:text-6xl md:text-7xl">
        <Balancer>Platform & technology</Balancer>
      </h1>
      <p className="mx-auto max-w-2xl text-lg text-muted-foreground/90 md:text-xl">
        <Balancer>
          How ThinkLedger is built: a secure, scalable accounting and operations
          platform with industry modules, full audit trails, and integrations
          that keep your data in sync.
        </Balancer>
      </p>
    </div>
  </Section>
);

export default Hero;

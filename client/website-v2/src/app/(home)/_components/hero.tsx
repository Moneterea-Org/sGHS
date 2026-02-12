import { ArrowRight } from 'lucide-react';
import * as motion from 'motion/react-client';
import Image from 'next/image';
import Link from 'next/link';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import heroImage from '../../../../public/images/gradient-noise-purple-azure-light.png';

const TRUST_STRIP = [
  '1:1 Backed',
  'Regulated',
  'Transparent',
];

const Hero = () => (
  <Section className="relative w-full overflow-hidden bg-dashed px-4 py-16 sm:px-16 sm:py-24 md:py-32">
    <motion.div
      animate={{ opacity: 1 }}
      className="absolute inset-0 -z-10 h-full w-full"
      initial={{ opacity: 0 }}
      transition={{
        duration: 0.4,
        scale: { type: 'spring', visualDuration: 0.4, bounce: 0.5 },
      }}
      viewport={{ once: true }}
      whileInView={{ opacity: 1 }}
    >
      {/* <Image
        alt=""
        className="pointer-events-none absolute right-0 bottom-0 h-[900px] w-[1004px] max-w-[1004px] translate-x-1/2 translate-y-1/2 select-none opacity-80 dark:opacity-100"
        height={600}
        priority
        src={heroImage}
        width={704}
      /> */}
    </motion.div>
    <div className="mx-auto flex flex-col items-center justify-center gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="max-w-3xl text-center font-semibold text-5xl tracking-tighter md:text-7xl">
          The Cedi, Reimagined for a Digital World.
        </h1>
        {/* <p className="max-w-2xl text-center text-lg text-muted-foreground leading-relaxed tracking-tight md:text-xl">
          Money should move as fast as ambition. It should settle instantly. It
          should be transparent. It should be trusted.
        </p> */}
        <p className="max-w-2xl text-center text-lg font-medium">
          Introducing <strong>sGHS</strong>. A fully backed digital cedi built
          to power Ghana&apos;s next financial era.
        </p>
      </div>
      <div className="flex flex-row flex-wrap justify-center gap-3">
        <Button asChild className="group gap-4" size="lg">
          <Link href="/contact">
            Get Started
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
        <Button asChild className="group gap-4" size="lg" variant="outline">
          <Link href="/why-sghs">
            Why sGHS
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-muted-foreground text-sm">
        {TRUST_STRIP.map((item, i) => (
          <span key={item}>
            {item}
            {i < TRUST_STRIP.length - 1 && (
              <span className="mx-2 text-muted-foreground/60">•</span>
            )}
          </span>
        ))}
      </div>
    </div>
  </Section>
);

export default Hero;

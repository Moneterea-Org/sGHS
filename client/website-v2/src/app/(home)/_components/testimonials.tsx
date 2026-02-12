'use client';

import { Quote } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Section } from '@/components/section';
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
} from '@/components/ui/carousel';

const testimonials = [
  {
    title: 'Single source of truth',
    description:
      'We used to reconcile matter bills, trust, and the general ledger across three systems. Now it’s one platform. Our finance team closes faster and our partners see profitability in real time.',
    author: { name: 'Law firm finance director' },
  },
  {
    title: 'Built for how we work',
    description:
      'Job costing and WIP finally match our shop floor. We know the true cost of every order and our margins by product line. No more spreadsheets at month-end.',
    author: { name: 'Manufacturing operations lead' },
  },
  {
    title: 'Compliance without the headache',
    description:
      'Approval workflows and audit trails are built in. Our auditors get what they need without us digging through emails and old spreadsheets.',
    author: { name: 'CFO, professional services' },
  },
  {
    title: 'Scales with us',
    description:
      'We added entities and currencies as we grew. One platform for group reporting and intercompany—no more copying data between systems.',
    author: { name: 'Group finance manager' },
  },
];

const Testimonials = () => {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    const t = setTimeout(() => {
      if (api.selectedScrollSnap() + 1 === api.scrollSnapList().length) {
        setCurrent(0);
        api.scrollTo(0);
      } else {
        api.scrollNext();
        setCurrent(current + 1);
      }
    }, 5000);
    return () => clearTimeout(t);
  }, [api, current]);

  return (
    <Section className="relative w-full pt-10">
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2 px-6">
          <h2 className="max-w-xl text-left font-semibold text-3xl tracking-tighter md:text-5xl">
            Built for the way you work
          </h2>
          <p className="max-w-xl text-left text-lg text-muted-foreground leading-relaxed tracking-tight lg:max-w-lg">
            Industry-specific accounting and operations—so your books and your
            business stay in sync.
          </p>
        </div>

        <Carousel
          className="w-full border-border border-t border-dashed"
          setApi={setApi}
        >
          <CarouselContent className="ml-0 divide-x divide-dashed divide-border">
            {testimonials.map((item, index) => (
              <CarouselItem
                className="pl-0 lg:basis-1/2"
                key={`${item.title}_${index}`}
              >
                <div className="flex aspect-video flex-col justify-between p-6 hover:bg-card lg:col-span-2">
                  <Quote className="h-8 w-8 stroke-1 text-muted-foreground/60" />
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col">
                      <h3 className="text-xl font-medium tracking-tight">
                        {item.title}
                      </h3>
                      <p className="max-w-xs text-base text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      — {item.author.name}
                    </p>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>
    </Section>
  );
};

export default Testimonials;

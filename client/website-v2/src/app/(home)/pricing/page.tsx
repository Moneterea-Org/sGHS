'use client';

import { useState } from 'react';
import Balancer from 'react-wrap-balancer';
import { Section } from '@/components/section';
import { useCurrency } from '@/lib/currency-context';
import { Customers } from '../_components/customers';
import { FAQ } from '../_components/faq';
import { PricingCard } from './components/pricing-card';
import { Tab } from './components/pricing-tab';
import { PricingTable } from './components/pricing-table';
import { frequencies, plans } from './data';

const title = 'Plans and Pricing';
const description =
  'Accounting and operations software for every size: from small teams to enterprise. Four tiers with full ledger, payroll, inventory, and industry modules.';

export default function PricingPage() {
  const [selectedFrequency, setSelectedFrequency] = useState('monthly');
  const { currency, rates, isLoading } = useCurrency();

  return (
    <>
      <title>Pricing | ThinkLedger</title>
      <meta content={description} name="description" />
      <Section className="flex flex-col items-center p-6 text-center lg:p-12">
        <h1 className="mb-2 font-semibold text-3xl leading-tight tracking-tighter md:text-5xl">
          {title}
        </h1>
        <p className="max-w-xl text-md text-muted-foreground">
          <Balancer>{description}</Balancer>
        </p>

        <div className="mt-8 flex w-fit items-center justify-center rounded-full bg-card p-1">
          {frequencies.map((frequency) => (
            <Tab
              discount={frequency === 'yearly'}
              key={frequency}
              selected={frequency === selectedFrequency}
              setSelected={setSelectedFrequency}
              text={frequency}
            />
          ))}
        </div>
        {!isLoading && currency !== 'USD' && (
          <p className="mt-2 text-muted-foreground text-xs">
            Prices in {currency}. Rates updated regularly.
          </p>
        )}
      </Section>
      <Section className="flex flex-col items-center divide-y divide-dashed divide-border">
        <div className="grid w-full divide-x divide-dashed divide-border sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <PricingCard
              currency={currency}
              key={plan.name}
              paymentFrequency={selectedFrequency}
              rates={rates}
              tier={plan}
            />
          ))}
        </div>
      </Section>
      <Customers />
      <Section className="p-6 lg:p-12">
        <h1 className="text-center font-semibold text-3xl leading-tight tracking-tighter md:text-5xl">
          Compare Plans
        </h1>
      </Section>
      <PricingTable
        currency={currency}
        paymentFrequency={selectedFrequency}
        rates={rates}
      />
      <FAQ />
    </>
  );
}

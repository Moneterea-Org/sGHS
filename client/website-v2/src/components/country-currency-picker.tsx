'use client';

import { ChevronDownIcon, GlobeIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CURRENCY_LABELS, type Currency } from '@/lib/currency';
import { useCurrency } from '@/lib/currency-context';
import { cn } from '@/lib/utils';

const OPTIONS: { value: Currency; label: string; region: string }[] = [
  { value: 'GHS', label: 'Ghana Cedi', region: 'Ghana' },
  { value: 'NGN', label: 'Nigerian Naira', region: 'Nigeria' },
  { value: 'USD', label: 'US Dollar', region: 'United States / Other' },
];

export function CountryCurrencyPicker() {
  const { currency, setCurrency, isLoading } = useCurrency();
  const { symbol } = CURRENCY_LABELS[currency];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label='Select region or currency'
        className={cn(
          'inline-flex items-center gap-2 rounded-md border border-border bg-transparent px-3 py-1.5',
          'font-medium text-muted-foreground text-sm',
          'transition-colors hover:bg-accent hover:text-accent-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'data-[state=open]:bg-accent data-[state=open]:text-accent-foreground'
        )}
      >
        <GlobeIcon aria-hidden className='size-4 shrink-0' />
        <span className='min-w-[3.5rem] text-left'>
          {isLoading ? (
            <span className='animate-pulse'>—</span>
          ) : (
            <>
              <span className='text-foreground'>{symbol}</span>
              <span className='ml-0.5'>{currency}</span>
            </>
          )}
        </span>
        <ChevronDownIcon aria-hidden className='size-3.5 shrink-0 opacity-60' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-[12rem]' sideOffset={6}>
        <DropdownMenuLabel className='font-normal text-muted-foreground text-xs'>
          Prices in
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {OPTIONS.map((opt) => (
          <DropdownMenuItem
            className={cn(
              'flex flex-col items-start gap-0.5 py-2.5',
              currency === opt.value && 'bg-accent'
            )}
            key={opt.value}
            onSelect={() => setCurrency(opt.value)}
          >
            <span className='flex w-full items-center justify-between font-medium'>
              <span>
                {CURRENCY_LABELS[opt.value].symbol} {opt.label}
              </span>
              {currency === opt.value && (
                <span className='rounded bg-primary/10 px-1.5 py-0.5 text-primary text-xs'>
                  Active
                </span>
              )}
            </span>
            <span className='text-muted-foreground text-xs'>{opt.region}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

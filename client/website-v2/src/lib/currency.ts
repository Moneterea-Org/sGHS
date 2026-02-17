/**
 * Supported display currencies: Ghana (GHS), Nigeria (NGN), US & rest (USD).
 */

export const CURRENCIES = ['USD', 'GHS', 'NGN'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const COUNTRY_CURRENCY: Record<string, Currency> = {
  GH: 'GHS',
  NG: 'NGN',
  US: 'USD',
};

/** Map ISO 3166-1 alpha-2 country code to our display currency. Others get USD. */
export function countryToCurrency(countryCode: string): Currency {
  const upper = countryCode?.toUpperCase().slice(0, 2) ?? '';
  return COUNTRY_CURRENCY[upper] ?? 'USD';
}

export const CURRENCY_LABELS: Record<
  Currency,
  { symbol: string; name: string }
> = {
  USD: { symbol: '$', name: 'US Dollar' },
  GHS: { symbol: '₵', name: 'Ghana Cedi' },
  NGN: { symbol: '₦', name: 'Nigerian Naira' },
};

export interface ExchangeRates {
  GHS: number;
  NGN: number;
  updatedAt: string;
}

const RATES_URL = 'https://api.exchangerate-api.com/v4/latest/USD';
const CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

let cachedRates: ExchangeRates | null = null;
let cachedAt = 0;

/** Fetch USD → GHS and USD → NGN. Cached for 6 hours. */
export async function getExchangeRates(): Promise<ExchangeRates> {
  if (cachedRates && Date.now() - cachedAt < CACHE_MAX_AGE_MS) {
    return cachedRates;
  }
  const res = await fetch(RATES_URL, { next: { revalidate: 21_600 } });
  if (!res.ok) throw new Error('Failed to fetch exchange rates');
  const data = (await res.json()) as { rates: Record<string, number> };
  const rates = data.rates ?? {};
  cachedRates = {
    GHS: Number(rates.GHS) || 15,
    NGN: Number(rates.NGN) || 1500,
    updatedAt: new Date().toISOString(),
  };
  cachedAt = Date.now();
  return cachedRates;
}

/** Convert USD amount to target currency and round for display. */
export function convertFromUsd(
  usdAmount: number,
  currency: Currency,
  rates: ExchangeRates
): number {
  if (currency === 'USD') return usdAmount;
  const rate = currency === 'GHS' ? rates.GHS : rates.NGN;
  const converted = usdAmount * rate;
  if (currency === 'GHS') return Math.round(converted);
  if (currency === 'NGN') return Math.round(converted / 1000) * 1000;
  return usdAmount;
}

/** Format amount for display (symbol + number, no decimals for GHS/NGN). */
export function formatPrice(amount: number, currency: Currency): string {
  const { symbol } = CURRENCY_LABELS[currency];
  const isInteger = currency !== 'USD' || Number.isInteger(amount);
  const value = isInteger
    ? amount.toLocaleString('en-US', { maximumFractionDigits: 0 })
    : amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${symbol}${value}`;
}

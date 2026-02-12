import { cookies, headers } from 'next/headers';
import type { Currency } from './currency';
import { type ExchangeRates, getExchangeRates } from './currency';
import { getGeoFromIp } from './geo';

const COOKIE_NAME = 'td_currency';

function getClientIpFromHeaders(
  h: Awaited<ReturnType<typeof headers>>
): string | null {
  const forwarded = h.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() ?? null;
  const real = h.get('x-real-ip');
  if (real) return real;
  const cf = h.get('cf-connecting-ip');
  if (cf) return cf;
  return null;
}

/**
 * Resolve initial currency and rates on the server for the current request.
 * Prefer cookie (td_currency), else geo from request IP, else USD.
 * Call from a Server Component (e.g. layout) so cookies() and headers() are available.
 */
export async function getInitialCurrencyAndRates(): Promise<{
  currency: Currency;
  rates: ExchangeRates;
}> {
  const cookieStore = await cookies();
  const c = cookieStore.get(COOKIE_NAME)?.value;
  if (c === 'GHS' || c === 'NGN' || c === 'USD') {
    const rates = await getExchangeRates();
    return { currency: c, rates };
  }
  const h = await headers();
  const ip = getClientIpFromHeaders(h);
  const [geo, rates] = await Promise.all([
    getGeoFromIp(ip),
    getExchangeRates(),
  ]);
  const currency = geo?.currency ?? 'USD';
  return { currency, rates };
}

/**
 * Fetch country (and currency) for an IP using IPGeolocation.io.
 * GET /ipgeo with ip= returns geolocation for that IP.
 */

import { env } from '@/env';
import { type Currency, countryToCurrency } from './currency';

const BASE = 'https://api.ipgeolocation.io/ipgeo';

export interface GeoResult {
  countryCode: string;
  currency: Currency;
}

export async function getGeoFromIp(
  ip: string | null
): Promise<GeoResult | null> {
  const key = env.IPGEOLOCATION_API_KEY;
  if (!key) return null;

  const url = new URL(BASE);
  url.searchParams.set('apiKey', key);
  if (ip) url.searchParams.set('ip', ip);

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    country_code2?: string;
    location?: { country_code2?: string };
  };
  const countryCode = data.country_code2 ?? data.location?.country_code2 ?? '';
  if (!countryCode) return null;

  return {
    countryCode,
    currency: countryToCurrency(countryCode),
  };
}

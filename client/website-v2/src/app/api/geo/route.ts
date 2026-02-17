import { NextResponse } from 'next/server';
import { getGeoFromIp } from '@/lib/geo';

/** Basic IP format check so we only pass plausible IPs to the geo API. */
function isValidIp(ip: string): boolean {
  if (!ip || ip.length > 45) return false;
  const v4 =
    /^(?:(?:25[0-5]|2[0-4][0-9]|1?[0-9]{1,2})\.){3}(?:25[0-5]|2[0-4][0-9]|1?[0-9]{1,2})$/;
  if (v4.test(ip)) return true;
  return /^[0-9a-fA-F:.]+$/.test(ip);
}

function getClientIpFromHeaders(request: Request): string | null {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() ?? null;
  const real = request.headers.get('x-real-ip');
  if (real) return real;
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf;
  return null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const clientIpParam = searchParams.get('ip');
    const ip =
      (clientIpParam && isValidIp(clientIpParam) ? clientIpParam : null) ??
      getClientIpFromHeaders(request);
    const geo = await getGeoFromIp(ip);
    if (!geo) {
      return NextResponse.json(
        { countryCode: 'US', currency: 'USD' },
        { status: 200 }
      );
    }
    return NextResponse.json(geo);
  } catch {
    return NextResponse.json(
      { countryCode: 'US', currency: 'USD' },
      { status: 200 }
    );
  }
}

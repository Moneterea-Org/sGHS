import { NextResponse } from 'next/server';
import { getExchangeRates } from '@/lib/currency';

export async function GET() {
  try {
    const rates = await getExchangeRates();
    return NextResponse.json(rates);
  } catch {
    return NextResponse.json(
      {
        GHS: 15,
        NGN: 1500,
        updatedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}

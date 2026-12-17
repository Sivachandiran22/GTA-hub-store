import { NextResponse } from 'next/server';
import { getUsdRates } from '@/lib/rates';

// Exchange rates (units per 1 USD), refreshed at most every 12 hours.
export const revalidate = 43200;

export async function GET() {
  return NextResponse.json({ rates: await getUsdRates() });
}

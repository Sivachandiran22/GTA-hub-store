import { CURRENCY_CODES, FALLBACK_RATES } from '@/lib/currency';

/** Server-side: live USD exchange rates (cached 12h), falling back to fixed rates. */
export async function getUsdRates(): Promise<Record<string, number>> {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { next: { revalidate: 43200 } });
    if (!res.ok) throw new Error(`Rate service returned ${res.status}`);
    const data = await res.json();
    const rates: Record<string, number> = {};
    for (const code of CURRENCY_CODES) {
      const value = data?.rates?.[code];
      rates[code] = typeof value === 'number' && value > 0 ? value : FALLBACK_RATES[code];
    }
    return rates;
  } catch (err) {
    console.error('Exchange rate fetch failed:', err);
    return FALLBACK_RATES;
  }
}

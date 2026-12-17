/** Prices are stored in USD; these are the currencies visitors can view them in. */
export const CURRENCIES = [
  { code: 'USD', label: 'US Dollar', locale: 'en-US' },
  { code: 'INR', label: 'Indian Rupee', locale: 'en-IN' },
  { code: 'EUR', label: 'Euro', locale: 'de-DE' },
  { code: 'GBP', label: 'British Pound', locale: 'en-GB' },
  { code: 'AUD', label: 'Australian Dollar', locale: 'en-AU' },
  { code: 'CAD', label: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'AED', label: 'UAE Dirham', locale: 'en-AE' },
  { code: 'SGD', label: 'Singapore Dollar', locale: 'en-SG' },
  { code: 'MYR', label: 'Malaysian Ringgit', locale: 'en-MY' },
  { code: 'LKR', label: 'Sri Lankan Rupee', locale: 'en-LK' },
  { code: 'BRL', label: 'Brazilian Real', locale: 'pt-BR' },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]['code'];
export const CURRENCY_CODES: string[] = CURRENCIES.map((c) => c.code);

/** Used until live rates load, or if the rate service is down. Units per 1 USD. */
export const FALLBACK_RATES: Record<string, number> = {
  USD: 1, INR: 85, EUR: 0.92, GBP: 0.79, AUD: 1.52, CAD: 1.37,
  AED: 3.67, SGD: 1.34, MYR: 4.45, LKR: 295, BRL: 5.6,
};

/** Best guess of the visitor's currency from their time zone and language. */
export function detectCurrency(): CurrencyCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = (navigator.languages?.[0] || navigator.language || '').toLowerCase();
    if (tz.includes('Kolkata') || tz.includes('Calcutta') || lang.endsWith('-in')) return 'INR';
    if (tz.includes('Colombo')) return 'LKR';
    if (tz === 'Asia/Dubai') return 'AED';
    if (tz === 'Asia/Singapore') return 'SGD';
    if (tz === 'Asia/Kuala_Lumpur') return 'MYR';
    if (tz === 'Europe/London' || lang.endsWith('-gb')) return 'GBP';
    if (tz.startsWith('Australia/')) return 'AUD';
    if (tz.startsWith('America/Sao_Paulo') || lang === 'pt-br') return 'BRL';
    if (['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax'].includes(tz)) return 'CAD';
    if (tz.startsWith('Europe/')) return 'EUR';
  } catch {
    // fall through
  }
  return 'USD';
}

export function formatMoney(usd: number, code: string, rates: Record<string, number>): string {
  const info = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
  const rate = rates[info.code] ?? FALLBACK_RATES[info.code] ?? 1;
  const amount = usd * rate;
  // Whole numbers for currencies where cents look odd at these price levels.
  const whole = ['INR', 'LKR'].includes(info.code);
  return new Intl.NumberFormat(info.locale, {
    style: 'currency',
    currency: info.code,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(whole ? Math.round(amount) : amount);
}

type InrPriced = {
  isFree?: boolean;
  price: number;
  salePrice: number | null;
  priceInr?: number | null;
  salePriceInr?: number | null;
};

/**
 * What an item costs in rupees: the admin's own INR price where one is set,
 * otherwise the USD price converted at the given rate. A sale needs a USD sale
 * price; the INR sale price only replaces its converted amount.
 */
export function itemPriceInr(p: InrPriced, inrRate: number): number {
  if (p.isFree || p.price === 0) return 0;
  const has = (v: number | null | undefined): v is number => typeof v === 'number' && v > 0;
  if (p.salePrice !== null && p.salePrice !== undefined) {
    return has(p.salePriceInr) ? p.salePriceInr : p.salePrice * inrRate;
  }
  return has(p.priceInr) ? p.priceInr : p.price * inrRate;
}

/** Reads an admin's rupee price: whole rupees, or null when left blank. */
export function parseInrInput(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? n : null;
}

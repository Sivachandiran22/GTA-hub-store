'use client';

import { useCurrency } from '@/context/CurrencyContext';

/**
 * Shows a USD price in the visitor's currency (USD until the page has loaded).
 * `inr` is the admin's own rupee price: shown instead of the converted amount when the visitor views INR.
 */
export default function FormattedPrice({ price, inr }: { price: number; inr?: number | null }) {
  const { format, formatInr, currency, ready } = useCurrency();
  if (!ready) return <span>${price.toFixed(2)}</span>;
  if (currency === 'INR' && typeof inr === 'number' && inr > 0) return <span>{formatInr(inr)}</span>;
  return <span>{format(price)}</span>;
}

'use client';

import { useCurrency } from '@/context/CurrencyContext';

/** Shows a USD price in the visitor's currency (USD until the page has loaded). */
export default function FormattedPrice({ price }: { price: number }) {
  const { format, ready } = useCurrency();
  if (!ready) return <span>${price.toFixed(2)}</span>;
  return <span>{format(price)}</span>;
}

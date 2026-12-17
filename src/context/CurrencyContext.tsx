'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { CURRENCY_CODES, FALLBACK_RATES, detectCurrency, formatMoney } from '@/lib/currency';

interface CurrencyState {
  currency: string;
  setCurrency: (code: string) => void;
  /** Formats a USD amount in the visitor's chosen currency. */
  format: (usd: number) => string;
  /** Formats a USD amount in a specific currency (e.g. INR for UPI). */
  formatIn: (usd: number, code: string) => string;
  /** Formats an amount that is already in rupees. */
  formatInr: (rupees: number) => string;
  /** Rupees per 1 USD (live rate once loaded). */
  inrRate: number;
  ready: boolean;
}

const STORAGE_KEY = 'buffy_currency';
const CurrencyContext = createContext<CurrencyState | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState('USD');
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    setCurrencyState(saved && CURRENCY_CODES.includes(saved) ? saved : detectCurrency());
    setReady(true);
    fetch('/api/rates')
      .then((r) => r.json())
      .then((d) => d?.rates && setRates(d.rates))
      .catch(() => {});
  }, []);

  const setCurrency = (code: string) => {
    if (!CURRENCY_CODES.includes(code)) return;
    setCurrencyState(code);
    localStorage.setItem(STORAGE_KEY, code);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, format: (usd) => formatMoney(usd, currency, rates), formatIn: (usd, code) => formatMoney(usd, code, rates), formatInr: (rupees) => formatMoney(rupees, 'INR', { INR: 1 }), inrRate: rates.INR ?? FALLBACK_RATES.INR, ready }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyState {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    // Outside the provider (should not happen): show plain USD.
    return { currency: 'USD', setCurrency: () => {}, format: (usd) => formatMoney(usd, "USD", FALLBACK_RATES), formatIn: (usd, code) => formatMoney(usd, code, FALLBACK_RATES), formatInr: (rupees) => formatMoney(rupees, 'INR', { INR: 1 }), inrRate: FALLBACK_RATES.INR, ready: false };
  }
  return ctx;
}

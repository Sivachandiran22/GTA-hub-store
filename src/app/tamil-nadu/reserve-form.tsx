'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import FormattedPrice from '@/components/formatted-price';
import { BRAND } from '@/lib/brand';
import { TN_PACKS, type TnPackId } from '@/lib/tamil-nadu';

/**
 * Saves a reservation as a custom order request, so it shows in Admin > Custom Orders and alerts the admins.
 * It never takes a payment.
 */
export default function ReserveForm() {
  const { isAuthenticated, token, loading } = useAuth();
  const [packId, setPackId] = useState<TnPackId>('both');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const pack = TN_PACKS.find((p) => p.id === packId)!;
  const title = `Reservation: Tamil Nadu ${pack.name}`;
  const mailto = `mailto:${BRAND.supportEmail}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(
    `Please reserve this for me and email me when it is ready: ${pack.name}.`,
  )}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title,
          game: 'GTA5',
          assetType: packId === 'buses' ? 'Vehicle' : 'Map / MLO / Building',
          description: `Reserved on the Tamil Nadu page: ${pack.name}. Planned price $${pack.usd} or ₹${pack.inr}. No payment taken.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not save your reservation');
      setMessage({ ok: true, text: `Reserved, number #${data.order.requestNumber}. You have not been charged.` });
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-10 max-w-[720px]">
      <fieldset>
        <legend className="t-label mb-3 text-muted">Choose a pack</legend>
        <div className="divide-y divide-line border-y border-line">
          {TN_PACKS.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-start gap-4 py-5">
              <input
                type="radio"
                name="pack"
                value={p.id}
                checked={packId === p.id}
                onChange={() => { setPackId(p.id); setMessage(null); }}
                className="mt-1.5 h-4 w-4 shrink-0 accent-accent"
              />
              <span className="flex-1">
                <span className="block text-[17px] text-ink">{p.name}</span>
                <span className="mt-1 block text-muted">{p.text}</span>
              </span>
              <span className="text-[17px] text-ink"><FormattedPrice price={p.usd} inr={p.inr} /></span>
            </label>
          ))}
        </div>
      </fieldset>

      {message && <p className={`mt-6 ${message.ok ? 'text-ink' : 'text-accent'}`} role="status">{message.text}</p>}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        {isAuthenticated ? (
          <button type="submit" disabled={sending || message?.ok} className="btn btn--primary">{sending ? 'Saving' : 'Reserve my copy'}</button>
        ) : (
          <>
            <a href={mailto} aria-disabled={loading} className="btn btn--primary">Reserve by email</a>
            <span className="text-muted">or <Link href="/login?redirect=/tamil-nadu" className="link">sign in</Link> to keep it in your account</span>
          </>
        )}
      </div>
    </form>
  );
}

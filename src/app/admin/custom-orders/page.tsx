'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { GAMES } from '@/lib/catalog';
import { CUSTOM_ORDER_STATUSES, statusClasses, statusLabel } from '@/lib/custom-orders';
import { ArrowLeft, RefreshCw } from 'lucide-react';

interface AdminCustomOrder {
  id: string;
  requestNumber: string;
  title: string;
  game: string;
  assetType: string;
  description: string;
  referenceLinks: string | null;
  budgetUsd: number | null;
  deadline: string | null;
  status: string;
  quoteUsd: number | null;
  adminNote: string | null;
  deliveryNote: string | null;
  createdAt: string;
  user: { fullName: string; email: string };
}

const inputClass =
  'w-full rounded bg-black/60 border border-white/10 px-3 py-2 text-xs text-white focus:border-brand-green focus:outline-none';

function OrderEditor({ order, token, onSaved }: { order: AdminCustomOrder; token: string; onSaved: () => void }) {
  const [status, setStatus] = useState(order.status);
  const [quote, setQuote] = useState(order.quoteUsd?.toString() ?? '');
  const [adminNote, setAdminNote] = useState(order.adminNote ?? '');
  const [deliveryNote, setDeliveryNote] = useState(order.deliveryNote ?? '');
  const [saving, setSaving] = useState(false);

  const save = async (overrides: { status?: string } = {}) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/custom-orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: overrides.status ?? status, quoteUsd: quote, adminNote, deliveryNote }),
      });
      if (!res.ok) alert((await res.json()).message || 'Save failed');
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-4 border-t border-white/5 pt-4">
      <div className="space-y-1">
        <label className="text-[10px] font-bold uppercase text-gray-400">Quote (USD)</label>
        <input className={inputClass} type="number" min="0" step="0.01" value={quote} onChange={(e) => setQuote(e.target.value)} />
      </div>
      <div className="space-y-1">
        <label className="text-[10px] font-bold uppercase text-gray-400">Status</label>
        <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          {CUSTOM_ORDER_STATUSES.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
      <div className="md:col-span-2 space-y-1">
        <label className="text-[10px] font-bold uppercase text-gray-400">Message to customer (timeline, questions)</label>
        <textarea className={`${inputClass} min-h-[60px]`} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
      </div>
      <div className="md:col-span-4 space-y-1">
        <label className="text-[10px] font-bold uppercase text-gray-400">Delivery note (download link or instructions, shown when delivered)</label>
        <textarea className={`${inputClass} min-h-[50px]`} value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} />
      </div>
      <div className="md:col-span-4 flex flex-wrap gap-2">
        {order.status === 'NEW' && (
          <button
            disabled={saving || !quote}
            onClick={() => save({ status: 'QUOTED' })}
            className="rounded bg-brand-green px-4 py-2 text-[10px] font-black uppercase text-black disabled:opacity-40"
            title={quote ? '' : 'Enter a quote first'}
          >
            Send quote
          </button>
        )}
        <button disabled={saving} onClick={() => save()} className="rounded border border-white/10 px-4 py-2 text-[10px] font-black uppercase text-gray-300 hover:text-white disabled:opacity-40">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}

export default function AdminCustomOrdersPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, token, loading } = useAuth();
  const [orders, setOrders] = useState<AdminCustomOrder[]>([]);
  const [filter, setFilter] = useState('OPEN');
  const [fetching, setFetching] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setFetching(true);
    try {
      const res = await fetch('/api/admin/custom-orders', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setOrders((await res.json()).orders || []);
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) router.push('/login');
    if (isAdmin) load();
  }, [loading, isAuthenticated, isAdmin, load, router]);

  if (loading || !isAdmin || !token) {
    return <div className="py-24 text-center text-xs text-gray-500 uppercase tracking-widest">Checking access…</div>;
  }

  const visible = orders.filter((o) =>
    filter === 'ALL' ? true : filter === 'OPEN' ? !['DELIVERED', 'DECLINED', 'CANCELLED'].includes(o.status) : o.status === filter
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <Link href="/admin" className="text-gray-400 hover:text-white"><ArrowLeft className="h-4 w-4" /></Link>
          <h1 className="font-display text-lg font-black uppercase text-white">Custom Orders</h1>
          <span className="text-xs text-gray-500">{visible.length} shown</span>
        </div>
        <div className="flex items-center gap-2">
          <select className={`${inputClass} w-auto`} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="OPEN">Open</option>
            <option value="ALL">All</option>
            {CUSTOM_ORDER_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <button onClick={load} className="rounded border border-white/10 p-2 text-gray-400 hover:text-white" aria-label="Refresh">
            <RefreshCw className={`h-3.5 w-3.5 ${fetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/10 py-16 text-center text-xs text-gray-500">No requests here.</p>
      ) : (
        visible.map((o) => (
          <div key={o.id} className="rounded-lg bg-brand-card/60 border border-white/5 p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono text-gray-500">#{o.requestNumber} · {new Date(o.createdAt).toLocaleString()}</p>
                <h2 className="font-display text-sm font-bold text-white">{o.title}</h2>
                <p className="text-[11px] text-gray-400">
                  {o.assetType} · {GAMES.find((g) => g.id === o.game)?.label ?? o.game} · {o.user.fullName} (
                  <a className="text-brand-green hover:underline" href={`mailto:${o.user.email}?subject=${encodeURIComponent(`Your request #${o.requestNumber}`)}`}>{o.user.email}</a>)
                </p>
              </div>
              <span className={`rounded border px-2.5 py-1 text-[10px] font-bold uppercase ${statusClasses(o.status)}`}>{statusLabel(o.status)}</span>
            </div>
            <p className="text-xs text-gray-300 whitespace-pre-line">{o.description}</p>
            <div className="flex flex-wrap gap-4 text-[11px] text-gray-400">
              <span>Budget: <b className="text-white">{o.budgetUsd ? `$${o.budgetUsd}` : '—'}</b></span>
              <span>Needed by: <b className="text-white">{o.deadline ? new Date(o.deadline).toLocaleDateString() : '—'}</b></span>
            </div>
            {o.referenceLinks && (
              <div className="text-[11px] text-gray-400 space-y-0.5">
                <span className="font-bold uppercase text-[10px]">References:</span>
                {o.referenceLinks.split(/\s+/).filter((l) => /^https?:\/\//.test(l)).map((l) => (
                  <a key={l} href={l} target="_blank" rel="noopener noreferrer nofollow" className="block truncate text-brand-green hover:underline">{l}</a>
                ))}
              </div>
            )}
            <OrderEditor order={o} token={token} onSaved={load} />
          </div>
        ))
      )}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import FormattedPrice from '@/components/formatted-price';
import { GAMES } from '@/lib/catalog';
import { ASSET_TYPES, statusClasses, statusLabel } from '@/lib/custom-orders';
import { BRAND } from '@/lib/brand';
import { Wand2, ClipboardList, Send, CheckCircle2, MessageSquare, Clock, Sparkles } from 'lucide-react';

interface CustomOrder {
  id: string;
  requestNumber: string;
  title: string;
  game: string;
  assetType: string;
  description: string;
  budgetUsd: number | null;
  deadline: string | null;
  status: string;
  quoteUsd: number | null;
  adminNote: string | null;
  deliveryNote: string | null;
  createdAt: string;
}

const STEPS = [
  { icon: ClipboardList, title: 'Tell us what you need', text: 'Describe the mod or model, add reference links and your budget.' },
  { icon: MessageSquare, title: 'Get a quote', text: 'We reply with a price and timeline, usually within 24 hours.' },
  { icon: Wand2, title: 'We build it', text: 'Accept the quote and we start work, with updates here.' },
  { icon: CheckCircle2, title: 'Delivered', text: 'You get game-ready files and free fixes for issues we cause.' },
];

const inputClass =
  'w-full rounded bg-black/60 border border-white/10 px-3 py-2.5 text-xs text-white focus:border-brand-green focus:outline-none';

export default function CustomOrdersPage() {
  const { isAuthenticated, token, loading: authLoading } = useAuth();

  const [title, setTitle] = useState('');
  const [game, setGame] = useState('GTA5');
  const [assetType, setAssetType] = useState<string>(ASSET_TYPES[0]);
  const [description, setDescription] = useState('');
  const [referenceLinks, setReferenceLinks] = useState('');
  const [budgetUsd, setBudgetUsd] = useState('');
  const [deadline, setDeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/custom-orders', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setOrders((await res.json()).orders || []);
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, game, assetType, description, referenceLinks, budgetUsd, deadline: deadline || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not send your request');
      setMessage({ ok: true, text: `Request #${data.order.requestNumber} sent! We'll reply with a quote here.` });
      setTitle('');
      setDescription('');
      setReferenceLinks('');
      setBudgetUsd('');
      setDeadline('');
      loadOrders();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const act = async (id: string, action: 'accept' | 'cancel') => {
    if (action === 'cancel' && !window.confirm('Cancel this request?')) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/custom-orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) alert((await res.json()).message || 'Action failed');
      loadOrders();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      {/* Hero */}
      <section className="text-center space-y-3">
        <span className="inline-flex items-center space-x-1.5 rounded-full bg-brand-green/10 border border-brand-green/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-green">
          <Sparkles className="h-3 w-3" />
          <span>Made to order</span>
        </span>
        <h1 className="font-display text-3xl font-black uppercase text-white tracking-wide">Custom Orders</h1>
        <p className="mx-auto max-w-2xl text-sm text-gray-400 leading-relaxed">
          Need a vehicle, character, map, script or 3D model that doesn&apos;t exist yet? The {BRAND.name} team builds it for
          GTA V, FiveM, other games, or any 3D engine.
        </p>
      </section>

      {/* How it works */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div key={s.title} className="rounded-lg bg-brand-card/60 border border-white/5 p-5 space-y-2">
            <div className="flex items-center space-x-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-green text-xs font-black text-black">{i + 1}</span>
              <s.icon className="h-4 w-4 text-brand-green" />
            </div>
            <h3 className="font-display text-sm font-bold uppercase text-white">{s.title}</h3>
            <p className="text-xs text-gray-400 leading-relaxed">{s.text}</p>
          </div>
        ))}
      </section>

      {/* Form */}
      <section className="rounded-lg bg-brand-card/60 border border-white/5 p-6 sm:p-8">
        <h2 className="font-display text-lg font-black uppercase text-white mb-5">Request a quote</h2>

        {authLoading ? (
          <p className="text-xs text-gray-500">Loading…</p>
        ) : !isAuthenticated ? (
          <div className="text-center py-8 space-y-4">
            <p className="text-sm text-gray-400">Log in or create a free account to send a request and track its progress.</p>
            <div className="flex justify-center gap-3">
              <Link href="/login" className="rounded bg-brand-green px-5 py-2.5 text-xs font-black uppercase text-black">
                Log in
              </Link>
              <Link href="/register" className="rounded border border-white/10 px-5 py-2.5 text-xs font-black uppercase text-gray-300 hover:text-white">
                Create account
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">Project title</label>
              <input className={inputClass} required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lifted police pickup with lightbar" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">Game / platform</label>
              <select className={inputClass} value={game} onChange={(e) => setGame(e.target.value)}>
                {GAMES.map((g) => (
                  <option key={g.id} value={g.id}>{g.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">What should we make?</label>
              <select className={inputClass} value={assetType} onChange={(e) => setAssetType(e.target.value)}>
                {ASSET_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">Describe it</label>
              <textarea className={`${inputClass} min-h-[130px]`} required minLength={20} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details, style, features, polygon budget, FiveM or single-player, file format…" />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">Reference links (optional)</label>
              <textarea className={`${inputClass} min-h-[60px]`} maxLength={2000} value={referenceLinks} onChange={(e) => setReferenceLinks(e.target.value)} placeholder="Images, videos or Sketchfab links — one per line" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">Budget in USD (optional)</label>
              <input className={inputClass} type="number" min="1" step="1" value={budgetUsd} onChange={(e) => setBudgetUsd(e.target.value)} placeholder="e.g. 50" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-gray-400">Needed by (optional)</label>
              <input className={inputClass} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            {message && (
              <p className={`md:col-span-2 text-xs font-bold ${message.ok ? 'text-brand-green' : 'text-red-400'}`}>{message.text}</p>
            )}
            <div className="md:col-span-2">
              <button type="submit" disabled={submitting} className="inline-flex items-center space-x-2 rounded bg-brand-green px-6 py-3 text-xs font-black uppercase text-black tracking-wider hover:bg-opacity-90 disabled:opacity-50">
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? 'Sending…' : 'Send request'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* My requests */}
      {isAuthenticated && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-black uppercase text-white">My requests</h2>
          {orders.length === 0 ? (
            <p className="text-xs text-gray-500">No requests yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="rounded-lg bg-brand-card/60 border border-white/5 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-mono text-gray-500">#{o.requestNumber} · {new Date(o.createdAt).toLocaleDateString()}</p>
                      <h3 className="font-display text-sm font-bold text-white">{o.title}</h3>
                      <p className="text-[11px] text-gray-400">{o.assetType} · {GAMES.find((g) => g.id === o.game)?.label ?? o.game}</p>
                    </div>
                    <span className={`rounded border px-2.5 py-1 text-[10px] font-bold uppercase ${statusClasses(o.status)}`}>{statusLabel(o.status)}</span>
                  </div>

                  {o.quoteUsd !== null && (
                    <p className="text-xs text-gray-300">
                      Quote: <span className="font-black text-brand-green"><FormattedPrice price={o.quoteUsd} /></span>
                    </p>
                  )}
                  {o.adminNote && <p className="text-xs text-gray-400 whitespace-pre-line border-l-2 border-brand-green/40 pl-3">{o.adminNote}</p>}
                  {o.deliveryNote && <p className="text-xs text-emerald-300 whitespace-pre-line border-l-2 border-emerald-400/40 pl-3">{o.deliveryNote}</p>}
                  {o.status === 'NEW' && (
                    <p className="flex items-center space-x-1 text-[11px] text-gray-500"><Clock className="h-3 w-3" /><span>Waiting for our quote.</span></p>
                  )}

                  <div className="flex gap-2">
                    {o.status === 'QUOTED' && (
                      <button onClick={() => act(o.id, 'accept')} disabled={busyId === o.id} className="rounded bg-brand-green px-4 py-2 text-[10px] font-black uppercase text-black disabled:opacity-50">
                        Accept quote
                      </button>
                    )}
                    {['NEW', 'QUOTED'].includes(o.status) && (
                      <button onClick={() => act(o.id, 'cancel')} disabled={busyId === o.id} className="rounded border border-white/10 px-4 py-2 text-[10px] font-black uppercase text-gray-400 hover:text-white disabled:opacity-50">
                        Cancel
                      </button>
                    )}
                  </div>
                  {o.status === 'ACCEPTED' && (
                    <p className="text-[11px] text-gray-400">Thanks! We&apos;ll contact you at your account email with payment details to start work.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

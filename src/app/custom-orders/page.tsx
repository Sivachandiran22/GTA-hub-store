'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import FormattedPrice from '@/components/formatted-price';
import { GAMES } from '@/lib/catalog';
import { ASSET_TYPES, statusLabel } from '@/lib/custom-orders';
import { BRAND } from '@/lib/brand';
import { area, field, label } from '@/lib/ui';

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
  { title: 'Tell us what you need', text: 'Describe the mod or model, add reference links and your budget.' },
  { title: 'Get a quote', text: 'We reply with a price and timeline, usually within 24 hours.' },
  { title: 'We build it', text: 'Accept the quote and we start work, with updates here.' },
  { title: 'Delivered', text: 'You get game-ready files and free fixes for issues we cause.' },
];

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
    <>
      <section className="wrap grid gap-12 pt-16 pb-16 grid-cols-1 lg:grid-cols-12 lg:gap-6 lg:pt-24" data-enter>
        <div className="lg:col-span-6">
          <h1 className="display t-h1 text-ink">Custom mods and 3D models, built to your brief</h1>
          <p className="t-lead mt-6 measure text-muted">
            A vehicle, a character, a map or a model that does not exist yet. {BRAND.name} builds it for GTA V, FiveM, other games or any 3D engine. You get a quote, usually within a day.
          </p>
        </div>
        <ol className="divide-y divide-line border-y border-line lg:col-span-5 lg:col-start-8">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-5 py-5">
              <span className="display w-6 shrink-0 text-[20px] text-accent">{i + 1}</span>
              <div>
                <p className="text-[17px] text-ink">{s.title}</p>
                <p className="mt-1 text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="quote" className="screen--alt border-y border-line py-20">
        <div className="wrap">
          <h2 className="display t-h2 text-ink">Ask for a quote</h2>

          {authLoading ? (
            <p className="mt-8 text-muted" role="status">Loading</p>
          ) : !isAuthenticated ? (
            <div className="mt-8 measure">
              <p className="t-lead text-muted">Sign in or create a free account to send a request and follow it here.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/login?redirect=/custom-orders" className="btn btn--primary">Sign in</Link>
                <Link href="/register?redirect=/custom-orders" className="btn btn--secondary">Create an account</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-10 grid max-w-[880px] gap-5 md:grid-cols-2">
              <label className="block md:col-span-2">
                <span className={label}>Project name</span>
                <input className={field} required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lifted police pickup with a lightbar" />
              </label>
              <label className="block">
                <span className={label}>Game or engine</span>
                <select className={field} value={game} onChange={(e) => setGame(e.target.value)}>
                  {GAMES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className={label}>What we make</span>
                <select className={field} value={assetType} onChange={(e) => setAssetType(e.target.value)}>
                  {ASSET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="block md:col-span-2">
                <span className={label}>Describe it</span>
                <textarea className={area} required minLength={20} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Style, features, polygon budget, FiveM or single player, file format" />
              </label>
              <label className="block md:col-span-2">
                <span className={label}>Reference links, one per line (optional)</span>
                <textarea className={`${area} min-h-[80px]`} maxLength={2000} value={referenceLinks} onChange={(e) => setReferenceLinks(e.target.value)} placeholder="Pictures, videos or Sketchfab links" />
              </label>
              <label className="block">
                <span className={label}>Budget in US dollars (optional)</span>
                <input className={field} type="number" min="1" step="1" inputMode="numeric" value={budgetUsd} onChange={(e) => setBudgetUsd(e.target.value)} placeholder="50" />
              </label>
              <label className="block">
                <span className={label}>Needed by (optional)</span>
                <input className={field} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </label>
              {message && <p className={`md:col-span-2 ${message.ok ? 'text-ink' : 'text-accent'}`} role="status">{message.text}</p>}
              <div className="md:col-span-2">
                <button type="submit" disabled={submitting} className="btn btn--primary">{submitting ? 'Sending' : 'Send the request'}</button>
              </div>
            </form>
          )}
        </div>
      </section>

      {isAuthenticated && (
        <section className="wrap py-20">
          <h2 className="display t-h2 text-ink">Your requests</h2>
          {orders.length === 0 ? (
            <p className="mt-6 text-muted">Nothing yet. Requests you send show up here with our quote.</p>
          ) : (
            <ul className="mt-10 divide-y divide-line border-y border-line">
              {orders.map((o) => (
                <li key={o.id} className="grid gap-4 py-6 md:grid-cols-12">
                  <div className="md:col-span-7">
                    <p className="text-[15px] text-muted">#{o.requestNumber} · {new Date(o.createdAt).toLocaleDateString()}</p>
                    <h3 className="mt-1 text-[19px] text-ink">{o.title}</h3>
                    <p className="mt-1 text-muted">{o.assetType} · {GAMES.find((g) => g.id === o.game)?.label ?? o.game}</p>
                    {o.adminNote && <p className="mt-3 whitespace-pre-line border-l-2 border-line pl-4 text-ink/90">{o.adminNote}</p>}
                    {o.deliveryNote && <p className="mt-3 whitespace-pre-line border-l-2 border-accent pl-4 text-ink/90">{o.deliveryNote}</p>}
                    {o.status === 'ACCEPTED' && <p className="mt-3 text-muted">Thanks. We email you at your account address with payment details to start.</p>}
                  </div>
                  <div className="flex flex-col items-start gap-3 md:col-span-5 md:items-end">
                    <span className="rounded-full border border-line px-3 py-1 text-[14px] text-ink">{statusLabel(o.status)}</span>
                    {o.quoteUsd !== null && <p className="text-[20px] text-ink">Quote <FormattedPrice price={o.quoteUsd} /></p>}
                    {o.status === 'NEW' && <p className="text-muted">Waiting for our quote</p>}
                    <div className="flex gap-2">
                      {o.status === 'QUOTED' && (
                        <button onClick={() => act(o.id, 'accept')} disabled={busyId === o.id} className="btn btn--primary">Accept the quote</button>
                      )}
                      {['NEW', 'QUOTED'].includes(o.status) && (
                        <button onClick={() => act(o.id, 'cancel')} disabled={busyId === o.id} className="btn btn--secondary">Cancel</button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

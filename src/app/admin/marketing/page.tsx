'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, FlaskConical, Send, Sparkles } from 'lucide-react';

interface Product {
  id: string;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  isFree: boolean;
  createdAt: string;
}

interface Campaign {
  id: string;
  subject: string;
  productIds: string[];
  sentCount: number;
  failedCount: number;
  sentBy: string;
  createdAt: string;
}

const inputClass =
  'w-full rounded bg-black/60 border border-white/10 px-3 py-2 text-xs text-white focus:border-brand-green focus:outline-none';

const MAX_PRODUCTS = 8;
const date = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

export default function AdminMarketingPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, token, loading, user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [subscribed, setSubscribed] = useState(0);
  const [unsubscribed, setUnsubscribed] = useState(0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState<'' | 'test' | 'all'>('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [testedKey, setTestedKey] = useState('');

  const auth = useCallback((): HeadersInit => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/admin/marketing', { headers: auth() });
    if (res.ok) {
      const d = await res.json();
      setProducts(d.products || []);
      setCampaigns(d.campaigns || []);
      setSubscribed(d.subscribed || 0);
      setUnsubscribed(d.unsubscribed || 0);
    }
  }, [token, auth]);

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) router.push('/login');
    if (isAdmin) load();
  }, [loading, isAuthenticated, isAdmin, load, router]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? products.filter((p) => p.title.toLowerCase().includes(q)) : products;
  }, [products, search]);

  const toggle = (id: string) => {
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_PRODUCTS ? cur : [...cur, id]));
  };

  const pickNewest = () => {
    setPicked(products.slice(0, 4).map((p) => p.id));
    if (!subject) setSubject('New mods just landed at Buffy Mods');
    if (!message) setMessage('We have added new mods to the store. Here are the latest ones. Grab them before the sale ends.');
  };

  // the full send unlocks after a test of exactly this email
  const key = JSON.stringify([subject.trim(), message.trim(), picked]);
  const tested = testedKey === key;

  const send = async (test: boolean) => {
    setError('');
    setNotice('');
    if (!test && !window.confirm(`Send "${subject}" to ${subscribed} ${subscribed === 1 ? 'person' : 'people'}? This cannot be undone.`)) return;
    setBusy(test ? 'test' : 'all');
    try {
      const res = await fetch('/api/admin/marketing', {
        method: 'POST',
        headers: auth(),
        body: JSON.stringify({ subject, message, productIds: picked, test }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.message || 'Sending failed');
      setNotice(d.message);
      if (test) setTestedKey(key);
      else {
        setSubject('');
        setMessage('');
        setPicked([]);
        setTestedKey('');
        load();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  if (loading || !isAdmin || !token) {
    return <div className="py-24 text-center text-xs text-gray-500 uppercase tracking-widest">Checking access…</div>;
  }

  const titleOf = (id: string) => products.find((p) => p.id === id)?.title ?? 'Removed mod';
  const ready = subject.trim().length >= 3 && message.trim().length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center space-x-3">
        <Link href="/admin" className="text-gray-400 hover:text-white" aria-label="Back to admin"><ArrowLeft className="h-4 w-4" /></Link>
        <h1 className="font-display text-lg font-black uppercase text-white">Marketing email</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-brand-card/60 border border-white/5 p-4">
          <p className="text-[10px] font-bold uppercase text-gray-500">Will receive it</p>
          <p className="mt-1 text-2xl font-black text-white">{subscribed}</p>
        </div>
        <div className="rounded-lg bg-brand-card/60 border border-white/5 p-4">
          <p className="text-[10px] font-bold uppercase text-gray-500">Unsubscribed</p>
          <p className="mt-1 text-2xl font-black text-white">{unsubscribed}</p>
        </div>
      </div>

      <div className="rounded-lg bg-brand-card/60 border border-white/5 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold uppercase text-white">Write the email</h2>
          <button type="button" onClick={pickNewest} className="inline-flex items-center gap-1.5 rounded bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase text-gray-300 hover:text-white">
            <Sparkles className="h-3.5 w-3.5" /> Use the 4 newest mods
          </button>
        </div>
        <div className="space-y-1">
          <label htmlFor="m-subject" className="text-[10px] font-bold uppercase text-gray-400">Subject</label>
          <input id="m-subject" className={inputClass} maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="New wolf ped for GTA 5 is here" />
        </div>
        <div className="space-y-1">
          <label htmlFor="m-message" className="text-[10px] font-bold uppercase text-gray-400">Message</label>
          <textarea id="m-message" className={`${inputClass} min-h-[120px]`} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Say what is new. Leave an empty line between paragraphs." />
          <p className="text-[11px] text-gray-500">Each email starts with &quot;Hi [their first name],&quot; and ends with an unsubscribe link.</p>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase text-gray-400">Mods to show ({picked.length} of {MAX_PRODUCTS})</p>
            <input className={`${inputClass} max-w-[240px]`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search mods" aria-label="Search mods" />
          </div>
          <div className="max-h-72 overflow-y-auto rounded border border-white/5">
            {shown.map((p) => {
              const on = picked.includes(p.id);
              return (
                <label key={p.id} className={`flex cursor-pointer items-center gap-3 border-b border-white/5 px-3 py-2 text-xs last:border-0 ${on ? 'bg-brand-green/10' : 'hover:bg-white/5'}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(p.id)} disabled={!on && picked.length >= MAX_PRODUCTS} className="accent-brand-green" />
                  <span className="flex-1 text-white">{p.title}</span>
                  <span className="text-gray-500">{p.isFree ? 'Free' : `$${(p.salePrice ?? p.price).toFixed(2)}`}</span>
                  <span className="hidden text-gray-500 sm:inline">{new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                </label>
              );
            })}
            {shown.length === 0 && <p className="px-3 py-6 text-center text-xs text-gray-500">No mods match.</p>}
          </div>
          {picked.length > 0 && (
            <p className="text-[11px] text-gray-400">In the email, in this order: {picked.map(titleOf).join(' · ')}</p>
          )}
        </div>

        {error && <p className="text-xs font-bold text-red-400" role="alert">{error}</p>}
        {notice && <p className="text-xs font-bold text-brand-green" role="status">{notice}</p>}

        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!ready || !!busy} onClick={() => send(true)} className="inline-flex items-center space-x-1.5 rounded border border-white/10 px-5 py-2.5 text-[11px] font-black uppercase text-gray-200 hover:text-white disabled:opacity-50">
            <FlaskConical className="h-3.5 w-3.5" />
            <span>{busy === 'test' ? 'Sending test…' : `Send a test to ${user?.email ?? 'me'}`}</span>
          </button>
          <button type="button" disabled={!ready || !tested || !!busy || subscribed === 0} onClick={() => send(false)} className="inline-flex items-center space-x-1.5 rounded bg-brand-green px-5 py-2.5 text-[11px] font-black uppercase text-black disabled:opacity-50">
            <Send className="h-3.5 w-3.5" />
            <span>{busy === 'all' ? 'Sending…' : `Send to ${subscribed} ${subscribed === 1 ? 'person' : 'people'}`}</span>
          </button>
        </div>
        <p className="text-[11px] text-gray-500">
          Send a test first and check it in your inbox; the full send unlocks after a test of this exact email.
          Only send news people will want, and not too often, or Gmail starts putting your emails, receipts included, in spam.
        </p>
      </div>

      <div className="rounded-lg bg-brand-card/60 border border-white/5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-[10px] uppercase text-gray-500">
            <tr className="border-b border-white/5">
              <th className="px-4 py-3">Sent</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Mods</th>
              <th className="px-4 py-3">Delivered to</th>
              <th className="px-4 py-3">By</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No emails sent yet.</td></tr>
            )}
            {campaigns.map((c) => (
              <tr key={c.id} className="border-b border-white/5 last:border-0">
                <td className="px-4 py-3 text-gray-400 whitespace-nowrap">{date(c.createdAt)}</td>
                <td className="px-4 py-3 text-white">{c.subject}</td>
                <td className="px-4 py-3 text-gray-400">{c.productIds.length}</td>
                <td className="px-4 py-3 text-gray-300">{c.sentCount}{c.failedCount ? <span className="text-red-400"> ({c.failedCount} failed)</span> : null}</td>
                <td className="px-4 py-3 text-gray-400">{c.sentBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

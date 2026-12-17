'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, Copy, Pencil, Plus, Power, Trash2 } from 'lucide-react';

interface Coupon {
  id: string;
  code: string;
  discountPercentage: number;
  active: boolean;
  expiresAt: string | null;
}

const EMPTY = { code: '', discountPercentage: '10', expiresAt: '', active: true };
type FormState = typeof EMPTY;

const inputClass =
  'w-full rounded bg-black/60 border border-white/10 px-3 py-2 text-xs text-white focus:border-brand-green focus:outline-none';

/** yyyy-mm-dd in India time, for the date field. */
const toDateInput = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '';

const status = (c: Coupon) => {
  if (!c.active) return { label: 'Off', cls: 'bg-white/10 text-gray-400' };
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { label: 'Expired', cls: 'bg-red-500/15 text-red-400' };
  return { label: 'Live', cls: 'bg-brand-green/15 text-brand-green' };
};

export default function AdminCouponsPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, token, loading } = useAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const auth = useCallback((): HeadersInit => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/admin/coupons', { headers: auth() });
    if (res.ok) setCoupons((await res.json()).coupons || []);
  }, [token, auth]);

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) router.push('/login');
    if (isAdmin) load();
  }, [loading, isAuthenticated, isAdmin, load, router]);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: key === 'active' ? e.target.checked : e.target.value }));

  const reset = () => {
    setEditingId(null);
    setForm(EMPTY);
    setError('');
  };

  const edit = (c: Coupon) => {
    setEditingId(c.id);
    setForm({ code: c.code, discountPercentage: String(c.discountPercentage), expiresAt: toDateInput(c.expiresAt), active: c.active });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(editingId ? `/api/admin/coupons/${editingId}` : '/api/admin/coupons', {
        method: editingId ? 'PATCH' : 'POST',
        headers: auth(),
        body: JSON.stringify({
          code: form.code,
          discountPercentage: Number(form.discountPercentage),
          expiresAt: form.expiresAt || null,
          active: form.active,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Save failed');
      reset();
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c: Coupon) => {
    await fetch(`/api/admin/coupons/${c.id}`, { method: 'PATCH', headers: auth(), body: JSON.stringify({ active: !c.active }) });
    load();
  };

  const remove = async (c: Coupon) => {
    if (!window.confirm(`Delete coupon ${c.code}? Customers can no longer use it.`)) return;
    await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE', headers: auth() });
    if (editingId === c.id) reset();
    load();
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  if (loading || !isAdmin || !token) {
    return <div className="py-24 text-center text-xs text-gray-500 uppercase tracking-widest">Checking access…</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center space-x-3">
        <Link href="/admin" className="text-gray-400 hover:text-white" aria-label="Back to admin"><ArrowLeft className="h-4 w-4" /></Link>
        <h1 className="font-display text-lg font-black uppercase text-white">Coupon codes</h1>
      </div>

      <form onSubmit={save} className="rounded-lg bg-brand-card/60 border border-white/5 p-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <h2 className="md:col-span-3 font-display text-sm font-bold uppercase text-white">{editingId ? 'Edit coupon' : 'New coupon'}</h2>
        <div className="space-y-1">
          <label htmlFor="c-code" className="text-[10px] font-bold uppercase text-gray-400">Code</label>
          <input
            id="c-code"
            className={`${inputClass} uppercase`}
            required
            maxLength={30}
            value={form.code}
            onChange={set('code')}
            placeholder="DIWALI20"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="c-pct" className="text-[10px] font-bold uppercase text-gray-400">Discount (%)</label>
          <input id="c-pct" className={inputClass} type="number" min={1} max={99} step="0.01" required value={form.discountPercentage} onChange={set('discountPercentage')} />
        </div>
        <div className="space-y-1">
          <label htmlFor="c-exp" className="text-[10px] font-bold uppercase text-gray-400">Valid until (optional)</label>
          <input id="c-exp" className={inputClass} type="date" value={form.expiresAt} onChange={set('expiresAt')} />
        </div>
        <label className="md:col-span-3 flex items-center gap-2 text-xs text-gray-300">
          <input type="checkbox" checked={form.active} onChange={set('active')} className="accent-brand-green" />
          Active (customers can use it now)
        </label>
        <p className="md:col-span-3 text-[11px] text-gray-500">
          The discount comes off the whole cart. Leave the date empty for a code that never expires. Customers type the code in their cart.
        </p>
        {error && <p className="md:col-span-3 text-xs font-bold text-red-400" role="alert">{error}</p>}
        <div className="md:col-span-3 flex gap-2">
          <button type="submit" disabled={saving} className="inline-flex items-center space-x-1.5 rounded bg-brand-green px-5 py-2.5 text-[11px] font-black uppercase text-black disabled:opacity-50">
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create coupon'}</span>
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="rounded border border-white/10 px-5 py-2.5 text-[11px] font-black uppercase text-gray-400 hover:text-white">
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="rounded-lg bg-brand-card/60 border border-white/5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-[10px] uppercase text-gray-500">
            <tr className="border-b border-white/5">
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Valid until</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No coupons yet. Create one above.</td></tr>
            )}
            {coupons.map((c) => {
              const s = status(c);
              return (
                <tr key={c.id} className="border-b border-white/5 last:border-0">
                  <td className="px-4 py-3 font-mono font-bold text-white">
                    <button type="button" onClick={() => copy(c.code)} className="inline-flex items-center gap-1.5 hover:text-brand-green" title="Copy code">
                      {c.code}
                      <Copy className="h-3 w-3 text-gray-500" />
                      {copied === c.code && <span className="font-sans text-[10px] text-brand-green">Copied</span>}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-white">{c.discountPercentage}% off</td>
                  <td className="px-4 py-3 text-gray-400">
                    {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : 'No end date'}
                  </td>
                  <td className="px-4 py-3"><span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${s.cls}`}>{s.label}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => edit(c)} className="rounded bg-white/5 p-1.5 text-gray-400 hover:text-white" aria-label={`Edit ${c.code}`}><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => toggle(c)} className="rounded bg-white/5 p-1.5 text-gray-400 hover:text-white" aria-label={c.active ? `Turn off ${c.code}` : `Turn on ${c.code}`} title={c.active ? 'Turn off' : 'Turn on'}>
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => remove(c)} className="rounded bg-white/5 p-1.5 text-red-400 hover:text-red-300" aria-label={`Delete ${c.code}`}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

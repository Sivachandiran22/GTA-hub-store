'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { GAMES, gameById } from '@/lib/catalog';
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';

interface Item {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  videoUrl: string | null;
  game: string;
  clientName: string | null;
  testimonial: string | null;
  sortOrder: number;
  isVisible: boolean;
}

const EMPTY = { title: '', description: '', imageUrl: '', videoUrl: '', game: 'GTA5', clientName: '', testimonial: '', sortOrder: '0', isVisible: true };
type FormState = typeof EMPTY;

const inputClass =
  'w-full rounded bg-black/60 border border-white/10 px-3 py-2 text-xs text-white focus:border-brand-green focus:outline-none';

export default function AdminPortfolioPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, token, loading } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const auth = useCallback((): HeadersInit => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/admin/portfolio', { headers: auth() });
    if (res.ok) setItems((await res.json()).items || []);
  }, [token, auth]);

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) router.push('/login');
    if (isAdmin) load();
  }, [loading, isAuthenticated, isAdmin, load, router]);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const edit = (item: Item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      description: item.description ?? '',
      imageUrl: item.imageUrl,
      videoUrl: item.videoUrl ?? '',
      game: item.game,
      clientName: item.clientName ?? '',
      testimonial: item.testimonial ?? '',
      sortOrder: String(item.sortOrder),
      isVisible: item.isVisible,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const reset = () => {
    setEditingId(null);
    setForm(EMPTY);
    setError('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(editingId ? `/api/admin/portfolio/${editingId}` : '/api/admin/portfolio', {
        method: editingId ? 'PATCH' : 'POST',
        headers: auth(),
        body: JSON.stringify({ ...form, sortOrder: Number(form.sortOrder) || 0 }),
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

  const toggleVisible = async (item: Item) => {
    await fetch(`/api/admin/portfolio/${item.id}`, { method: 'PATCH', headers: auth(), body: JSON.stringify({ isVisible: !item.isVisible }) });
    load();
  };

  const remove = async (item: Item) => {
    if (!window.confirm(`Delete "${item.title}" from the portfolio?`)) return;
    await fetch(`/api/admin/portfolio/${item.id}`, { method: 'DELETE', headers: auth() });
    if (editingId === item.id) reset();
    load();
  };

  if (loading || !isAdmin || !token) {
    return <div className="py-24 text-center text-xs text-gray-500 uppercase tracking-widest">Checking access…</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center space-x-3">
        <Link href="/admin" className="text-gray-400 hover:text-white"><ArrowLeft className="h-4 w-4" /></Link>
        <h1 className="font-display text-lg font-black uppercase text-white">Portfolio</h1>
        <Link href="/portfolio" className="text-xs text-brand-green hover:underline">View page →</Link>
      </div>

      <form onSubmit={save} className="rounded-lg bg-brand-card/60 border border-white/5 p-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <h2 className="md:col-span-2 font-display text-sm font-bold uppercase text-white">{editingId ? 'Edit item' : 'Add item'}</h2>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Title</label>
          <input className={inputClass} required value={form.title} onChange={set('title')} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Game / type</label>
          <select className={inputClass} value={form.game} onChange={set('game')}>
            {GAMES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Image link (https://…)</label>
          <input className={inputClass} required value={form.imageUrl} onChange={set('imageUrl')} placeholder="Product thumbnail link, Imgur, etc." />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Video link (optional, YouTube plays inline)</label>
          <input className={inputClass} value={form.videoUrl} onChange={set('videoUrl')} />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Description</label>
          <textarea className={`${inputClass} min-h-[60px]`} value={form.description} onChange={set('description')} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Client name (optional)</label>
          <input className={inputClass} value={form.clientName} onChange={set('clientName')} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Order (lower shows first)</label>
          <input className={inputClass} type="number" value={form.sortOrder} onChange={set('sortOrder')} />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="text-[10px] font-bold uppercase text-gray-400">Client testimonial (optional, only with their permission)</label>
          <textarea className={`${inputClass} min-h-[50px]`} value={form.testimonial} onChange={set('testimonial')} />
        </div>
        {error && <p className="md:col-span-2 text-xs font-bold text-red-400">{error}</p>}
        <div className="md:col-span-2 flex gap-2">
          <button type="submit" disabled={saving} className="inline-flex items-center space-x-1.5 rounded bg-brand-green px-5 py-2.5 text-[11px] font-black uppercase text-black disabled:opacity-50">
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add to portfolio'}</span>
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="rounded border border-white/10 px-5 py-2.5 text-[11px] font-black uppercase text-gray-400 hover:text-white">
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className={`rounded-lg bg-brand-card/60 border border-white/5 overflow-hidden ${item.isVisible ? '' : 'opacity-50'}`}>
            <img src={item.imageUrl} alt={item.title} className="aspect-video w-full object-cover bg-gray-900" />
            <div className="p-3 space-y-2">
              <p className="text-[9px] font-bold uppercase text-brand-green">{gameById(item.game)?.label ?? item.game} · #{item.sortOrder}</p>
              <p className="text-xs font-bold text-white">{item.title}</p>
              <div className="flex gap-2">
                <button onClick={() => edit(item)} className="rounded bg-white/5 p-1.5 text-gray-400 hover:text-white" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => toggleVisible(item)} className="rounded bg-white/5 p-1.5 text-gray-400 hover:text-white" aria-label={item.isVisible ? 'Hide' : 'Show'}>
                  {item.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => remove(item)} className="rounded bg-white/5 p-1.5 text-red-400 hover:text-red-300" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

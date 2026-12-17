'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, ShieldCheck, UserMinus } from 'lucide-react';

interface Admin {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  signIn: string;
}

const inputClass =
  'w-full rounded bg-black/60 border border-white/10 px-3 py-2 text-xs text-white focus:border-brand-green focus:outline-none';

export default function AdminAdminsPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, token, loading } = useAuth();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [meId, setMeId] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const auth = useCallback((): HeadersInit => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }), [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/admin/admins', { headers: auth() });
    if (res.ok) {
      const data = await res.json();
      setAdmins(data.admins || []);
      setMeId(data.meId || '');
    }
  }, [token, auth]);

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) router.push('/login');
    if (isAdmin) load();
  }, [loading, isAuthenticated, isAdmin, load, router]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/admins', { method: 'POST', headers: auth(), body: JSON.stringify({ email }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not add admin');
      setNotice(`${data.admin.email} is now an admin. They need to sign out and sign in again to open the admin panel.`);
      setEmail('');
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a: Admin) => {
    if (!window.confirm(`Remove admin rights from ${a.email}? Their account stays as a normal customer account.`)) return;
    setError('');
    setNotice('');
    const res = await fetch(`/api/admin/admins/${a.id}`, { method: 'DELETE', headers: auth() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.message || 'Could not remove admin');
    else setNotice(`${a.email} is no longer an admin.`);
    load();
  };

  if (loading || !isAdmin || !token) {
    return <div className="py-24 text-center text-xs text-gray-500 uppercase tracking-widest">Checking access…</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center space-x-3">
        <Link href="/admin" className="text-gray-400 hover:text-white" aria-label="Back to admin"><ArrowLeft className="h-4 w-4" /></Link>
        <h1 className="font-display text-lg font-black uppercase text-white">Admins</h1>
      </div>

      <form onSubmit={add} className="rounded-lg bg-brand-card/60 border border-white/5 p-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <h2 className="md:col-span-3 font-display text-sm font-bold uppercase text-white">Add an admin</h2>
        <div className="space-y-1 md:col-span-2">
          <label htmlFor="a-email" className="text-[10px] font-bold uppercase text-gray-400">Their account email</label>
          <input id="a-email" type="email" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={saving} className="inline-flex items-center space-x-1.5 rounded bg-brand-green px-5 py-2.5 text-[11px] font-black uppercase text-black disabled:opacity-50">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{saving ? 'Adding…' : 'Make admin'}</span>
          </button>
        </div>
        <p className="md:col-span-3 text-[11px] text-gray-500">
          The person signs up on the site first, with Google or their own password, then you add their email here.
          Admins can see all orders and customers, edit products and give or remove admin rights, so only add people you trust.
        </p>
        {error && <p className="md:col-span-3 text-xs font-bold text-red-400" role="alert">{error}</p>}
        {notice && <p className="md:col-span-3 text-xs font-bold text-brand-green" role="status">{notice}</p>}
      </form>

      <div className="rounded-lg bg-brand-card/60 border border-white/5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-[10px] uppercase text-gray-500">
            <tr className="border-b border-white/5">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Signs in with</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id} className="border-b border-white/5 last:border-0">
                <td className="px-4 py-3 font-bold text-white">
                  {a.fullName}
                  {a.id === meId && <span className="ml-2 rounded bg-brand-green/15 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-green">You</span>}
                </td>
                <td className="px-4 py-3 text-gray-300">{a.email}</td>
                <td className="px-4 py-3 text-gray-400">{a.signIn}</td>
                <td className="px-4 py-3 text-gray-400">
                  {new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    {a.id !== meId && (
                      <button onClick={() => remove(a)} className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-1.5 text-red-400 hover:text-red-300" aria-label={`Remove admin rights from ${a.email}`}>
                        <UserMinus className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

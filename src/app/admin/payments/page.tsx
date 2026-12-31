'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft } from 'lucide-react';

interface Settings {
  manualUpi: boolean;
  razorpay: boolean;
}

export default function AdminPaymentsPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, token, loading } = useAuth();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/payment-settings', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      setSettings(await res.json());
    } catch {
      setError('Could not load the payment settings. Refresh the page.');
    }
  }, [token]);

  useEffect(() => {
    if (!loading && (!isAuthenticated || !isAdmin)) router.push('/login');
    if (isAdmin) load();
  }, [loading, isAuthenticated, isAdmin, load, router]);

  const toggle = async () => {
    if (!settings || saving) return;
    const manualUpi = !settings.manualUpi;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/payment-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ manualUpi }),
      });
      if (!res.ok) throw new Error();
      setSettings({ ...settings, manualUpi });
    } catch {
      setError('Not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !isAdmin || !token) {
    return <div className="py-24 text-center text-xs text-gray-500 uppercase tracking-widest">Checking access…</div>;
  }

  const on = settings?.manualUpi ?? false;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex items-center space-x-3">
        <Link href="/admin" className="text-gray-400 hover:text-white" aria-label="Back to admin"><ArrowLeft className="h-4 w-4" /></Link>
        <h1 className="font-display text-lg font-black uppercase text-white">Payments</h1>
      </div>

      <div className="rounded-lg bg-brand-card/60 border border-white/5 p-6 space-y-4">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h2 id="manual-upi" className="text-sm font-bold text-white">Manual UPI with admin approval</h2>
            <p className="mt-1 text-xs text-gray-400">
              Customers pay your UPI QR code and type the UTR number. You approve each order under Admin, Recent orders.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs font-bold text-white" aria-live="polite">{!settings ? '…' : saving ? 'Saving…' : on ? 'On' : 'Off'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby="manual-upi"
              disabled={!settings || saving}
              onClick={toggle}
              className={`relative h-7 w-12 rounded-full transition-colors disabled:opacity-50 ${on ? 'bg-brand-green' : 'bg-white/20'}`}
            >
              <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Before you approve an order, find the money in your bank. Turning this off hides it at checkout. Orders already placed stay, and you can still approve them.
        </p>
        {settings && !settings.razorpay && (
          <p className="text-xs font-bold text-red-400">Razorpay is not set up, so with this off customers cannot pay by UPI at all.</p>
        )}
        {error && <p className="text-xs font-bold text-red-400" role="alert">{error}</p>}
      </div>
    </div>
  );
}

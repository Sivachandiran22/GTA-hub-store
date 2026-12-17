'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PASSWORD_HINT, passwordProblem } from '@/lib/password';

const field =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none';

export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  // read the one-time token from the link, then take it out of the address bar
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token');
    setToken(t || '');
    if (t) window.history.replaceState(null, '', '/reset-password');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const weak = passwordProblem(password);
    if (weak) return setError(weak);
    if (password !== confirm) return setError('The two passwords do not match.');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.message || 'Could not change the password.');
      else setDone(data.message);
    } catch {
      setError('Could not change the password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center py-16">
      <div className="w-full max-w-[420px]">
        <h1 className="display t-h2 text-ink">Choose a new password</h1>
        {done ? (
          <>
            <p className="mt-3 text-ink" role="status">{done}</p>
            <Link href="/login" className="btn btn--primary mt-8 w-full">Sign in</Link>
          </>
        ) : token === '' ? (
          <>
            <p className="mt-3 text-muted">This page needs the link from your reset email. Ask for a new link if yours has expired.</p>
            <Link href="/forgot-password" className="btn btn--primary mt-8 w-full">Send a new link</Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="mt-10 space-y-5">
            <label className="block">
              <span className="t-label mb-2 block text-muted">New password</span>
              <input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
              <span className="mt-2 block text-[15px] text-muted">{PASSWORD_HINT}</span>
            </label>
            <label className="block">
              <span className="t-label mb-2 block text-muted">Type it again</span>
              <input type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
            </label>
            {error && (
              <p className="text-accent" role="alert">
                {error}{' '}
                {/expired|already used/.test(error) && <Link href="/forgot-password" className="link">Send a new link</Link>}
              </p>
            )}
            <button type="submit" disabled={loading || token === null} className="btn btn--primary w-full">
              {loading ? 'Saving' : 'Save new password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';

const field =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.message || 'Something went wrong. Please try again.');
      else setSent(data.message);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center py-16">
      <div className="w-full max-w-[420px]">
        <h1 className="display t-h2 text-ink">Reset your password</h1>
        {sent ? (
          <>
            <p className="mt-3 text-ink" role="status">{sent}</p>
            <p className="mt-3 text-muted">The link works for 30 minutes. Check your spam folder if it does not arrive in a few minutes.</p>
          </>
        ) : (
          <>
            <p className="mt-3 text-muted">Type the email you signed up with and we will send you a link to choose a new password.</p>
            <form onSubmit={handleSubmit} className="mt-10 space-y-5">
              <label className="block">
                <span className="t-label mb-2 block text-muted">Email</span>
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
              </label>
              {error && <p className="text-accent" role="alert">{error}</p>}
              <button type="submit" disabled={loading} className="btn btn--primary w-full">
                {loading ? 'Sending' : 'Send reset link'}
              </button>
            </form>
          </>
        )}
        <p className="mt-8 text-muted">
          Remembered it? <Link href="/login" className="link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

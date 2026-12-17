'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import GoogleSignIn from '@/components/google-sign-in';
import { afterSignIn } from '@/lib/ui';

const field =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError('');
    const res = await login(email, password);
    setLoading(false);
    if (res.success) router.push(afterSignIn());
    else setError(res.error || 'That email and password do not match.');
  };

  return (
    <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center py-16">
      <div className="w-full max-w-[420px]">
        <h1 className="display t-h2 text-ink">Sign in</h1>
        <p className="mt-3 text-muted">Your downloads, orders and custom builds are in your account.</p>

        <div className="mt-10">
          <GoogleSignIn text="signin_with" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="t-label mb-2 block text-muted">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className="t-label mb-2 block text-muted">Password</span>
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
            <Link href="/forgot-password" className="link mt-2 inline-block text-[15px]">Forgot password?</Link>
          </label>
          {error && <p className="text-accent" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn--primary w-full">
            {loading ? 'Signing in' : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-muted">
          New here? <Link href="/register" className="link">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

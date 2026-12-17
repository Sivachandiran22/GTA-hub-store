'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import GoogleSignIn from '@/components/google-sign-in';
import { afterSignIn } from '@/lib/ui';
import { PASSWORD_HINT, passwordProblem } from '@/lib/password';

const field =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) return;
    const weak = passwordProblem(password, email, fullName);
    if (weak) return setError(weak);
    setLoading(true);
    setError('');
    const res = await register(fullName, email, password);
    setLoading(false);
    if (res.success) router.push(afterSignIn());
    else setError(res.error || 'We could not create the account. Check the details.');
  };

  return (
    <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center py-16">
      <div className="w-full max-w-[420px]">
        <h1 className="display t-h2 text-ink">Create an account</h1>
        <p className="mt-3 text-muted">One account keeps every download and order in one place.</p>

        <div className="mt-10">
          <GoogleSignIn text="signup_with" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="t-label mb-2 block text-muted">Name</span>
            <input type="text" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className="t-label mb-2 block text-muted">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className="t-label mb-2 block text-muted">Password</span>
            <input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
            <span className="mt-2 block text-[15px] text-muted">{PASSWORD_HINT}</span>
          </label>
          {error && <p className="text-accent" role="alert">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn--primary w-full">
            {loading ? 'Creating your account' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-[15px] text-muted">
          We may email you now and then about new mods and deals. Every email has an unsubscribe link.
        </p>

        <p className="mt-8 text-muted">
          Already have one? <Link href="/login" className="link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

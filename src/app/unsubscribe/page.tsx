'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function UnsubscribePage() {
  const [params, setParams] = useState<{ u: string; s: string } | null>(null);
  const [state, setState] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setParams({ u: q.get('u') || '', s: q.get('s') || '' });
  }, []);

  const unsubscribe = async () => {
    if (!params) return;
    setState('working');
    try {
      const res = await fetch('/api/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json().catch(() => ({}));
      setMessage(data.message || (res.ok ? 'You are unsubscribed.' : 'Something went wrong.'));
      setState(res.ok ? 'done' : 'error');
    } catch {
      setMessage('Something went wrong. Please try again.');
      setState('error');
    }
  };

  const valid = params && params.u && params.s;

  return (
    <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center py-16">
      <div className="w-full max-w-[460px]">
        <h1 className="display t-h2 text-ink">Unsubscribe from news emails</h1>
        {state === 'done' ? (
          <p className="mt-4 text-ink" role="status">{message} Order receipts and password emails still arrive.</p>
        ) : !valid && params ? (
          <p className="mt-4 text-muted">This page needs the link from one of our emails.</p>
        ) : (
          <>
            <p className="mt-4 text-muted">You will stop getting emails about new mods and deals. Order receipts and password emails still arrive.</p>
            {state === 'error' && <p className="mt-4 text-accent" role="alert">{message}</p>}
            <button onClick={unsubscribe} disabled={!valid || state === 'working'} className="btn btn--primary mt-8 w-full">
              {state === 'working' ? 'Unsubscribing' : 'Unsubscribe'}
            </button>
          </>
        )}
        <p className="mt-8 text-muted"><Link href="/shop" className="link">Back to the shop</Link></p>
      </div>
    </div>
  );
}

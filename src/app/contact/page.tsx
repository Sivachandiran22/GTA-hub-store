'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { BRAND } from '@/lib/brand';
import { area, field, label } from '@/lib/ui';

export default function ContactPage() {
  const { isAuthenticated, token } = useAuth();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  // Signed-in buyers open a support ticket; everyone else writes an email.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    setSent(false);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject, message }),
      });
      if (res.ok) {
        setSent(true);
        setSubject('');
        setMessage('');
      } else {
        setError((await res.json()).message || 'Could not send your message');
      }
    } catch {
      setError('Could not reach the server. Try again, or email us.');
    } finally {
      setSubmitting(false);
    }
  };

  const mailto = `mailto:${BRAND.supportEmail}?subject=${encodeURIComponent(subject || `${BRAND.name} question`)}&body=${encodeURIComponent(message)}`;

  return (
    <div className="wrap py-16 lg:py-24">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-5">
          <h1 className="display t-h1 text-ink">Contact {BRAND.name}</h1>
          <p className="t-lead mt-6 text-muted">Install help, a file that will not run, a payment question or a custom build. We reply within a day.</p>

          <dl className="mt-10 space-y-5 border-t border-line pt-8 text-[17px]">
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="mt-1"><a href={`mailto:${BRAND.supportEmail}`} className="link text-ink">{BRAND.supportEmail}</a></dd>
            </div>
            <div>
              <dt className="text-muted">Run by</dt>
              <dd className="mt-1 text-ink">{BRAND.operator}, a proprietorship of {BRAND.proprietor}</dd>
            </div>
            <div>
              <dt className="text-muted">Based in</dt>
              <dd className="mt-1 text-ink">{BRAND.location}</dd>
            </div>
          </dl>
          <p className="mt-8 text-muted">
            Before you write: the <Link href="/#faq" className="link">common questions</Link>, our <Link href="/terms" className="link">terms and refund rules</Link> and <Link href="/privacy" className="link">privacy policy</Link>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-6 lg:col-start-7">
          <h2 className="display t-h3 text-ink">Send a message</h2>
          <label className="block">
            <span className={label}>Subject</span>
            <input type="text" required maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Which product, and what happened" className={field} />
          </label>
          <label className="block">
            <span className={label}>Message</span>
            <textarea required maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} className={`${area} min-h-[180px]`} />
          </label>
          {error && <p className="text-accent" role="alert">{error}</p>}
          {sent && <p className="text-ink" role="status">Sent. Our reply appears in your account under Support, and by email.</p>}
          {isAuthenticated ? (
            <button type="submit" disabled={submitting} className="btn btn--primary">{submitting ? 'Sending' : 'Send the message'}</button>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <a href={mailto} className="btn btn--primary">Send by email</a>
              <span className="text-muted">or <Link href="/login?redirect=/contact" className="link">sign in</Link> to track it in your account</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

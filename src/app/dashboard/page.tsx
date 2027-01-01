'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import FormattedPrice from '@/components/formatted-price';
import { area, field, label, panel } from '@/lib/ui';

interface DownloadItem {
  id: string;
  token: string;
  expiresAt: string;
  downloadsCount: number;
  product: { title: string; version: string; downloadSize: string; slug: string };
}

interface OrderItem {
  id: string;
  orderNumber: string;
  netAmount: number;
  paymentMethod: string;
  paymentIntentId?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  status: string;
}

interface SupportTicketType {
  id: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export default function UserDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, token, loading: authLoading, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<'downloads' | 'orders' | 'support'>('downloads');
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  // Real-time ticking interval for live countdowns and dynamic state transitions
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000); // the expiry line counts minutes, so twice a minute is enough
    return () => clearInterval(timer);
  }, []);

  const getRemainingTimeStr = (expiresAtStr: string) => {
    const expiry = new Date(expiresAtStr);
    const diff = expiry.getTime() - now.getTime();
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return hours > 0 ? `expires in ${hours} h ${minutes} min` : `expires in ${minutes} min`;
  };

  // New ticket form states
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSuccess, setTicketSuccess] = useState(false);
  const [ticketError, setTicketError] = useState('');

  // Customer Edit Reference states
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editingTxId, setEditingTxId] = useState('');
  const [submittingTxId, setSubmittingTxId] = useState(false);

  // Fetch dashboard data
  useEffect(() => {
    if (!isAuthenticated && !authLoading) {
      router.push('/login');
      return;
    }

    if (isAuthenticated && token) {
      const fetchDashboardData = async () => {
        setLoading(true);
        try {
          const dashboardRes = await fetch('/api/auth/dashboard-details', {
            headers: { Authorization: `Bearer ${token}` }
          });
          const dashboardData = await dashboardRes.json();
          if (dashboardRes.ok) {
            setDownloads(dashboardData.downloads || []);
            setOrders(dashboardData.orders || []);
            setTickets(dashboardData.tickets || []);
          }
        } catch (err) {
          console.error('Failed to load dashboard telemetry', err);
        } finally {
          setLoading(false);
        }
      };

      fetchDashboardData();
    }
  }, [isAuthenticated, authLoading, token, router]);

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    setTicketError('');
    setTicketSuccess(false);

    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subject: ticketSubject,
          message: ticketMessage
        })
      });

      const data = await res.json();
      if (res.ok) {
        setTicketSuccess(true);
        setTicketSubject('');
        setTicketMessage('');
        // Append ticket locally
        setTickets(prev => [data.ticket, ...prev]);
      } else {
        setTicketError(data.message || 'Failed to submit ticket');
      }
    } catch (err) {
      setTicketError('Connection error occurred');
    }
  };

  const handleUserUpdateTxId = async (orderId: string, transactionId: string) => {
    if (!transactionId.trim() || submittingTxId) return;
    setSubmittingTxId(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/user-update-txid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ transactionId })
      });
      const data = await res.json();
      if (res.ok) {
        setOrders(prev =>
          prev.map(o => (o.id === orderId ? { ...o, paymentIntentId: transactionId, status: data.status, rejectionReason: null } : o))
        );
        setEditingOrderId(null);
        alert('Your payment reference has been updated and resubmitted successfully! The operator will review it shortly.');
      } else {
        alert(data.message || 'Failed to update reference');
      }
    } catch (err) {
      console.error('Failed to update reference', err);
      alert('Connection error occurred');
    } finally {
      setSubmittingTxId(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center text-muted" role="status">
        Loading your account
      </div>
    );
  }

  const tabs = [
    { id: 'downloads', label: 'Downloads' },
    { id: 'orders', label: 'Orders' },
    { id: 'support', label: 'Support' },
  ] as const;

  const statusText = (s: string) =>
    s === 'COMPLETED' ? 'Paid' : s === 'CANCELLED' ? 'Cancelled' : s === 'PENDING' ? 'Being checked' : s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

  return (
    <div className="wrap py-12 lg:py-16">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
        <h1 className="display t-h2 text-ink">{user?.fullName ? `Hi, ${user.fullName.split(' ')[0]}` : 'Your account'}</h1>
      <p className="mt-3 text-muted">{user?.email}</p>
        </div>
        <button onClick={logout} className="btn btn--secondary">Sign out</button>
      </div>

      <div className="mt-10 flex gap-1 border-b border-line" role="tablist" aria-label="Account sections">
        {tabs.map((t) => {
          const on = activeTab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => setActiveTab(t.id)}
              className={`-mb-px h-12 border-b-2 px-4 text-[16px] transition-colors ${on ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'downloads' && (
        <section className="mt-8" aria-label="Downloads">
          {loading ? (
            <p className="py-12 text-muted" role="status">Loading your files</p>
          ) : downloads.length > 0 ? (
            <ul className="divide-y divide-line border-y border-line">
              {downloads.map((item) => {
                const expired = now > new Date(item.expiresAt);
                return (
                  <li key={item.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <a href={`/product/${item.product.slug}`} className="text-[18px] text-ink hover:underline">{item.product.title}</a>
                      <p className="mt-1 text-muted">
                        Version {item.product.version} · {item.product.downloadSize} · {expired ? 'link expired' : getRemainingTimeStr(item.expiresAt)}
                      </p>
                    </div>
                    {expired ? (
                      <span className="text-muted">Ask support for a new link</span>
                    ) : (
                      <a href={`/api/downloads/${item.token}`} className="btn btn--primary">Download</a>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="py-12">
              <p className="t-lead text-muted">No files yet. What you buy shows up here the moment the payment clears.</p>
              <a href="/shop" className="btn btn--secondary mt-8">Browse the shop</a>
            </div>
          )}
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="mt-8" aria-label="Orders">
          {loading ? (
            <p className="py-12 text-muted" role="status">Loading your orders</p>
          ) : orders.length > 0 ? (
            <ul className="divide-y divide-line border-y border-line">
              {orders.map((o) => {
                const manual = ['UPI', 'USDT'].includes(o.paymentMethod);
                return (
                  <li key={o.id} className="py-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <p className="text-[18px] text-ink">
                        {o.orderNumber} <span className="text-[15px] text-muted">· {new Date(o.createdAt).toLocaleDateString()}</span>
                      </p>
                      <p className="flex items-center gap-3">
                        <span className="text-[18px] text-ink"><FormattedPrice price={o.netAmount} /></span>
                        <span className={`rounded-full border px-3 py-1 text-[14px] ${o.status === 'CANCELLED' ? 'border-accent text-accent' : 'border-line text-ink'}`}>{statusText(o.status)}</span>
                      </p>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
                      <span>Paid with {o.paymentMethod === 'RAZORPAY' ? 'Razorpay' : o.paymentMethod === 'PAYPAL' ? 'PayPal' : o.paymentMethod}</span>
                      {o.paymentIntentId ? (
                        <span>{manual ? 'Reference' : 'Payment ID'} <span className="select-all font-mono text-ink">{o.paymentIntentId}</span></span>
                      ) : manual ? (
                        <span className="text-accent">Reference missing</span>
                      ) : null}
                      {o.status !== 'COMPLETED' && manual && (
                        <button
                          onClick={() => {
                            setEditingOrderId(o.id);
                            setEditingTxId(o.paymentIntentId || '');
                          }}
                          className="link inline-flex h-11 items-center"
                        >
                          Change the reference
                        </button>
                      )}
                    </div>
                    {o.status === 'CANCELLED' && o.rejectionReason && (
                      <p className="mt-3 border-l-2 border-accent pl-4 text-ink/90">{o.rejectionReason}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="t-lead py-12 text-muted">No orders yet.</p>
          )}
        </section>
      )}

      {activeTab === 'support' && (
        <section className="mt-8 grid gap-10 grid-cols-1 lg:grid-cols-12 lg:gap-6" aria-label="Support">
          <form onSubmit={handleTicketSubmit} className="space-y-5 lg:col-span-7">
            <h2 className="display t-h3 text-ink">Ask us something</h2>
            <label className="block">
              <span className={label}>Subject</span>
              <input type="text" required placeholder="Install help, a broken file, a custom build" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className={label}>Message</span>
              <textarea required placeholder="What happened, and which product" value={ticketMessage} onChange={(e) => setTicketMessage(e.target.value)} className={area} />
            </label>
            {ticketError && <p className="text-accent" role="alert">{ticketError}</p>}
            {ticketSuccess && <p className="text-ink" role="status">Sent. We reply here and by email, usually within a day.</p>}
            <button type="submit" className="btn btn--primary">Send the message</button>
          </form>

          <div className="lg:col-span-5">
            <h2 className="display t-h3 text-ink">Your messages</h2>
            {tickets.length > 0 ? (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {tickets.map((t) => (
                  <li key={t.id} className="py-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-ink">{t.subject}</p>
                      <span className="shrink-0 text-[14px] text-muted">{t.status === 'RESOLVED' ? 'Answered' : t.status === 'CLOSED' ? 'Closed' : 'Open'}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-muted">{t.message}</p>
                    <p className="mt-1 text-[14px] text-muted">{new Date(t.createdAt).toLocaleDateString()}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-muted">No messages yet.</p>
            )}
          </div>
        </section>
      )}

      {editingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="ref-title">
          <div className={`${panel} w-full max-w-md`}>
            <h2 id="ref-title" className="display t-h3 text-ink">Change the payment reference</h2>
            <p className="mt-3 text-muted">Enter the UTR number or transaction hash from your receipt so we can match the payment.</p>
            <label className="mt-6 block">
              <span className="sr-only">Payment reference</span>
              <input type="text" value={editingTxId} onChange={(e) => setEditingTxId(e.target.value)} placeholder="340918721642" className={`${field} font-mono`} autoFocus />
            </label>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setEditingOrderId(null)} disabled={submittingTxId} className="btn btn--secondary">Cancel</button>
              <button onClick={() => handleUserUpdateTxId(editingOrderId, editingTxId)} disabled={submittingTxId || !editingTxId.trim()} className="btn btn--primary">
                {submittingTxId ? 'Saving' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

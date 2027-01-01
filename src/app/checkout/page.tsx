'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { BRAND } from '@/lib/brand';
import { useCurrency } from '@/context/CurrencyContext';
import { field, label, panel } from '@/lib/ui';
import FormattedPrice from '@/components/formatted-price';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, coupon, clearCart, subtotal, discountAmount, total, subtotalInr, discountInr, totalInr, isLoaded } = useCart();
  const { user, isAuthenticated, token, loading: authLoading } = useAuth();
  const { formatInr } = useCurrency();

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  
  const [paymentMethod, setPaymentMethod] = useState(''); // chosen once the available methods are known
  const [refNo, setRefNo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Automatic payment providers that the server has keys for.
  const [payConfig, setPayConfig] = useState<PayConfig | null>(null);
  const paypalBoxRef = useRef<HTMLDivElement>(null);
  // Latest values for the PayPal button callbacks (rendered once per selection).
  const latest = useRef({ cart, coupon, token });
  latest.current = { cart, coupon, token };

  // Success states
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [successDetails, setSuccessDetails] = useState<{
    orderNumber: string;
    netAmount: number;
    status: string;
    downloads: Array<{ title: string; token: string }>;
  } | null>(null);

  // Populate form fields with user credentials if available
  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
    }
  }, [user]);

  // Protect page
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=/checkout');
    }
  }, [isAuthenticated, authLoading, router]);

  // Redirect if cart is empty and order is not yet successful
  useEffect(() => {
    if (isLoaded && cart.length === 0 && !orderSuccess) {
      router.push('/cart');
    }
  }, [cart, orderSuccess, router, isLoaded]);

  // Load which automatic providers are available and pre-select the best one.
  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((cfg: PayConfig) => setPayConfig(cfg))
      .catch(() => {
        setPayConfig({ razorpay: null, paypal: null, manualUpi: false });
        setError('Some payment methods could not load. Refresh the page to see them all.');
      });
  }, []);

  const defaultPaidMethod = !payConfig
    ? ''
    : payConfig.razorpay ? 'RAZORPAY' : payConfig.paypal ? 'PAYPAL' : payConfig.manualUpi ? 'UPI' : 'USDT';

  // Auto-select FREE payment method for $0 transactions
  useEffect(() => {
    if (total === 0) {
      setPaymentMethod('FREE');
      setRefNo('');
    } else if (paymentMethod === 'FREE' || paymentMethod === '') {
      setPaymentMethod(defaultPaidMethod);
    }
  }, [total, paymentMethod, defaultPaidMethod]);

  const showSuccess = useCallback(
    (data: { orderNumber: string; netAmount: number; status: string; downloads: Array<{ title: string; token: string }> }) => {
      setSuccessDetails(data);
      setOrderSuccess(true);
      clearCart();
      // loaded only when an order succeeds, so it never slows the checkout page
      import('canvas-confetti').then(({ default: confetti }) =>
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#e8394d', '#efefef', '#8c8c8c'] }),
      );
    },
    [clearCart]
  );

  const startPayment = async (provider: 'RAZORPAY' | 'PAYPAL') => {
    const { cart: c, coupon: cp, token: t } = latest.current;
    const res = await fetch('/api/payments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: JSON.stringify({ productIdList: c.map((i) => i.product.id), couponCode: cp?.code || null, provider }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not start the payment.');
    return data;
  };

  const payWithRazorpay = async () => {
    const ok = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!ok || !window.Razorpay) throw new Error('Could not load Razorpay. Check your connection and try again.');
    const created = await startPayment('RAZORPAY');

    await new Promise<void>((resolve) => {
      const rzp = new window.Razorpay!({
        key: created.razorpay.keyId,
        order_id: created.razorpay.orderId,
        amount: created.razorpay.amount,
        currency: created.razorpay.currency,
        name: BRAND.name,
        description: created.razorpay.description,
        prefill: { name: fullName, email },
        theme: { color: '#e8394d' },
        handler: async (resp: Record<string, string>) => {
          try {
            const res = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ orderId: created.orderId, ...resp }),
            });
            const data = await res.json();
            if (res.ok) showSuccess(data);
            else setError(data.message || 'Payment could not be confirmed.');
          } catch {
            setError('Payment received but confirmation failed. It will appear in your dashboard shortly.');
          }
          resolve();
        },
        modal: { ondismiss: () => resolve() },
      });
      rzp.on('payment.failed', (resp: { error?: { description?: string } }) => {
        setError(resp.error?.description || 'Payment failed. Please try again.');
      });
      rzp.open();
    });
  };

  // Render the PayPal buttons whenever PayPal is selected.
  useEffect(() => {
    if (paymentMethod !== 'PAYPAL' || !payConfig?.paypal || total === 0) return;
    let cancelled = false;
    const box = paypalBoxRef.current;
    const src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(payConfig.paypal.clientId)}&currency=USD&intent=capture`;
    loadScript(src).then((ok) => {
      if (cancelled || !box) return;
      if (!ok || !window.paypal) {
        setError('Could not load PayPal. Check your connection and try again.');
        return;
      }
      box.innerHTML = '';
      let ourOrderId = '';
      window.paypal
        .Buttons({
          style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'pay' },
          createOrder: async () => {
            setError('');
            const created = await startPayment('PAYPAL');
            ourOrderId = created.orderId;
            return created.paypalOrderId;
          },
          onApprove: async () => {
            setSubmitting(true);
            try {
              const res = await fetch('/api/payments/paypal/capture', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${latest.current.token}` },
                body: JSON.stringify({ orderId: ourOrderId }),
              });
              const data = await res.json();
              if (res.ok) showSuccess(data);
              else setError(data.message || 'PayPal payment could not be confirmed.');
            } finally {
              setSubmitting(false);
            }
          },
          onError: (err: unknown) => setError(err instanceof Error ? err.message : 'PayPal payment failed. Please try again.'),
        })
        .render(box);
    });
    return () => {
      cancelled = true;
      if (box) box.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod, payConfig, total === 0]);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || paymentMethod === 'PAYPAL') return;
    setSubmitting(true);
    setError('');

    if (paymentMethod === 'RAZORPAY') {
      try {
        await payWithRazorpay();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productIdList: cart.map((item) => item.product.id),
          couponCode: coupon?.code || null,
          paymentMethod,
          paymentIntentId: refNo || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.orderNumber) {
        showSuccess(data);
      } else {
        setError(data.message || 'Checkout failed. Please try again.');
      }
    } catch (err) {
      setError('A connection error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !isLoaded || (!isAuthenticated && !orderSuccess)) {
    return (
      <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center justify-center text-muted" role="status">
        Loading checkout
      </div>
    );
  }

  if (orderSuccess && successDetails) {
    const isPending = successDetails.status === 'PENDING';
    return (
      <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center py-16">
        <div className="mx-auto w-full max-w-[640px]">
          <p className="t-label text-accent">{isPending ? 'Payment sent for checking' : 'Payment received'}</p>
          <h1 className="display t-h2 mt-4 text-ink">{isPending ? 'We are checking your payment' : 'Your files are ready'}</h1>
          <p className="t-lead mt-4 text-muted">
            {isPending
              ? 'We match your reference against the payment, usually within 5 to 15 minutes. Your files then appear in your account.'
              : 'Download them below. They stay in your account, so you can download them again any time.'}
          </p>

          <dl className={`${panel} mt-10 space-y-3 text-[16px]`}>
            <div className="flex justify-between gap-4"><dt className="text-muted">Order</dt><dd className="text-ink">{successDetails.orderNumber}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Amount</dt><dd className="text-ink"><FormattedPrice price={successDetails.netAmount} /></dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd className="text-ink">{isPending ? 'Waiting for approval' : 'Paid'}</dd></div>
          </dl>

          {!isPending && successDetails.downloads?.length > 0 && (
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {successDetails.downloads.map((dl) => (
                <li key={dl.token} className="flex items-center justify-between gap-4 py-4">
                  <span className="truncate text-[17px] text-ink">{dl.title}</span>
                  <a href={`/api/downloads/${dl.token}`} className="btn btn--primary shrink-0">Download</a>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn btn--secondary">Open your account</Link>
            <Link href="/shop" className="link inline-flex h-11 items-center px-2">Keep shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  const methods = [
    ...(payConfig?.razorpay ? [{ id: 'RAZORPAY', name: 'UPI, cards, netbanking', note: 'Instant, India' }] : []),
    ...(payConfig?.paypal ? [{ id: 'PAYPAL', name: 'PayPal or card', note: 'Instant, worldwide' }] : []),
    ...(payConfig?.manualUpi ? [{ id: 'UPI', name: 'Manual UPI with admin approval', note: 'Checked in 5 to 15 min' }] : []),
    ...(payConfig ? [{ id: 'USDT', name: 'USDT (TRC-20)', note: 'Checked in 5 to 15 min' }] : []),
  ];

  return (
    <div className="wrap py-12 lg:py-16">
      <Link href="/cart" className="link text-[15px] text-muted">Back to cart</Link>
      <h1 className="display t-h2 mt-4 text-ink">Checkout</h1>
      <p className="mt-3 text-muted">Your files unlock in your account once the payment clears.</p>

      <div className="mt-10 grid gap-10 grid-cols-1 lg:grid-cols-12 lg:gap-6">
        <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-10 lg:col-span-7">
          <fieldset>
            <legend className="display t-h3 text-ink">Your details</legend>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Name</span>
                <input type="text" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={field} />
              </label>
              <label className="block">
                <span className={label}>Email</span>
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
              </label>
            </div>
          </fieldset>

          {total === 0 ? (
            <div className={panel}>
              <h2 className="display t-h3 text-ink">Nothing to pay</h2>
              <p className="mt-3 text-muted">Everything in your cart is free. Claim it and the files go straight to your account.</p>
            </div>
          ) : (
            <fieldset>
              <legend className="display t-h3 text-ink">How you pay</legend>
              <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                {methods.map((m) => {
                  const on = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setPaymentMethod(m.id);
                        setRefNo('');
                      }}
                      className={`rounded-xl border px-5 py-4 text-left transition-colors ${on ? 'border-ink bg-raised' : 'border-line bg-surface hover:border-ink/40'}`}
                    >
                      <span className="block text-[16px] text-ink">{m.name}</span>
                      <span className="mt-1 block text-[14px] text-muted">{m.note}</span>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === 'RAZORPAY' || paymentMethod === 'PAYPAL') && (
                <div className={`${panel} mt-6`}>
                  {paymentMethod === 'RAZORPAY' ? (
                    <>
                      <p className="text-[20px] text-ink">You pay {formatInr(totalInr)}</p>
                      <p className="mt-2 text-muted">Charged in rupees through Razorpay: UPI apps, cards, netbanking and wallets.</p>
                      {payConfig?.razorpay?.testMode && <p className="mt-3 text-accent">Test mode: no real money is taken.</p>}
                    </>
                  ) : (
                    <>
                      <p className="text-[20px] text-ink">You pay ${total.toFixed(2)} USD</p>
                      <p className="mt-2 text-muted">Through PayPal, with your balance or any card. No PayPal account needed.</p>
                      {payConfig?.paypal?.testMode && <p className="mt-3 text-accent">Test mode (sandbox): no real money is taken.</p>}
                    </>
                  )}
                  <p className="mt-4 text-[15px] text-muted">You enter card and bank details on the provider&apos;s own page. {BRAND.name} never sees them.</p>
                </div>
              )}

              {paymentMethod === 'UPI' && (
                <div className={`${panel} mt-6 space-y-6`}>
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <img src="/images/upi_qr.png" alt="UPI QR code" width={144} height={144} className="h-36 w-36 shrink-0 rounded-lg bg-white object-contain p-2" />
                    <div className="space-y-1 text-[16px]">
                      <p className="text-[20px] text-ink">Pay {formatInr(totalInr)}</p>
                      <p className="text-muted">UPI ID <span className="text-ink">{BRAND.upiId}</span></p>
                      <p className="pt-2 text-[15px] text-muted">Scan with GPay, PhonePe, Paytm or BHIM and send the exact amount.</p>
                    </div>
                  </div>
                  <label className="block">
                    <span className={label}>12-digit UTR number from your receipt</span>
                    <input
                      type="text" required inputMode="numeric" pattern="[0-9]{12}" placeholder="340918721642"
                      title="The 12-digit UTR number from your UPI receipt"
                      value={refNo} onChange={(e) => setRefNo(e.target.value.replace(/[^0-9]/g, ''))}
                      className={`${field} font-mono`}
                    />
                  </label>
                </div>
              )}

              {paymentMethod === 'USDT' && (
                <div className={`${panel} mt-6 space-y-6`}>
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <img src="/images/binance_qr.jpg" alt="USDT wallet QR code" width={144} height={144} className="h-36 w-36 shrink-0 rounded-lg bg-white object-contain p-2" />
                    <div className="min-w-0 space-y-1 text-[16px]">
                      <p className="text-[20px] text-ink">Send {total.toFixed(2)} USDT</p>
                      <p className="text-muted">On the Tron network (TRC-20) to</p>
                      <p className="break-all font-mono text-[14px] text-ink">TBdhe3wiv1MrX3MFc1TouEcASzLzaRNzm6</p>
                    </div>
                  </div>
                  <label className="block">
                    <span className={label}>Transaction hash (TxID)</span>
                    <input
                      type="text" required placeholder="64-character hash"
                      value={refNo} onChange={(e) => setRefNo(e.target.value.trim())}
                      className={`${field} font-mono`}
                    />
                  </label>
                </div>
              )}
            </fieldset>
          )}
        </form>

        <aside className={`${panel} self-start lg:sticky lg:top-[calc(var(--nav)+24px)] lg:col-span-5`}>
          <h2 className="display t-h3 text-ink">Your order</h2>
          <ul className="mt-6 space-y-3 text-[16px]">
            {cart.map((item) => (
              <li key={item.product.id} className="flex justify-between gap-4">
                <span className="truncate text-ink">{item.product.title}</span>
                <span className="shrink-0 text-ink">
                  {item.product.isFree || item.product.price === 0 ? 'Free' : <FormattedPrice price={item.product.salePrice ?? item.product.price} inr={item.product.salePrice != null ? item.product.salePriceInr : item.product.priceInr} />}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-3 border-t border-line pt-6 text-[16px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-ink"><FormattedPrice price={subtotal} inr={subtotalInr} /></dd></div>
            {coupon && (
              <div className="flex justify-between"><dt className="text-muted">Code {coupon.code}</dt><dd className="text-accent">-<FormattedPrice price={discountAmount} inr={discountInr} /></dd></div>
            )}
            <div className="flex justify-between border-t border-line pt-4 text-[20px]"><dt className="text-ink">To pay</dt><dd className="text-ink"><FormattedPrice price={total} inr={totalInr} /></dd></div>
          </dl>

          {error && <p className="mt-6 text-accent" role="alert">{error}</p>}

          <div className="mt-8">
            {paymentMethod === 'PAYPAL' && total > 0 ? (
              <div className={submitting ? 'pointer-events-none opacity-50' : ''}>
                <div ref={paypalBoxRef} className="min-h-[50px] rounded-xl bg-white p-3" style={{ colorScheme: 'light' }} />
              </div>
            ) : (
              <button type="submit" form="checkout-form" disabled={submitting || (total > 0 && !paymentMethod)} className="btn btn--primary w-full">
                {submitting
                  ? 'Working'
                  : total === 0
                  ? 'Claim your free files'
                  : paymentMethod === 'RAZORPAY'
                  ? `Pay ${formatInr(totalInr)}`
                  : !paymentMethod
                  ? 'Loading payment methods'
                  : 'Send payment reference'}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

interface PayConfig {
  razorpay: { keyId: string; testMode: boolean } | null;
  paypal: { clientId: string; testMode: boolean } | null;
  manualUpi: boolean;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
}

interface PaypalButtons {
  render: (el: HTMLElement) => Promise<void>;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
    paypal?: { Buttons: (options: Record<string, unknown>) => PaypalButtons };
  }
}

/** Loads a third-party script once; resolves false if it fails. */
function loadScript(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') return resolve(true);
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => {
      s.dataset.loaded = '1';
      resolve(true);
    };
    s.onerror = () => {
      s.remove();
      resolve(false);
    };
    document.body.appendChild(s);
  });
}

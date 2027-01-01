'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { X } from 'lucide-react';
import FormattedPrice from '@/components/formatted-price';
import { field, panel } from '@/lib/ui';

export default function CartPage() {
  const { cart, removeFromCart, coupon, couponError, applyCoupon, removeCoupon, subtotal, discountAmount, total, subtotalInr, discountInr, totalInr } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    const ok = await applyCoupon(couponInput.trim());
    setApplying(false);
    if (ok) setCouponInput('');
  };

  if (cart.length === 0) {
    return (
      <div className="wrap flex min-h-[calc(100svh-var(--nav))] items-center py-16">
        <div className="measure">
          <h1 className="display t-h2 text-ink">Your cart is empty</h1>
          <p className="t-lead mt-4 text-muted">Add a mod or a model from the shop and it waits here until you pay.</p>
          <Link href="/shop" className="btn btn--primary mt-10">Browse the shop</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap py-12 lg:py-16">
      <h1 className="display t-h2 text-ink">Your cart</h1>
      <p className="mt-3 text-muted">{cart.length} {cart.length === 1 ? 'item' : 'items'}. Files are in your account as soon as the payment clears.</p>

      <div className="mt-10 grid gap-10 grid-cols-1 lg:grid-cols-12 lg:gap-6">
        <ul className="divide-y divide-line border-y border-line lg:col-span-7">
          {cart.map((item) => {
            const free = item.product.isFree || item.product.price === 0;
            const price = free ? 0 : item.product.salePrice ?? item.product.price;
            return (
              <li key={item.product.id} className="flex items-center gap-4 py-5 sm:gap-6">
                <Link href={`/product/${item.product.slug}`} className="photo block aspect-video w-28 shrink-0 rounded-lg sm:w-40" aria-label={item.product.title}>
                  <img src={item.product.thumbnailUrl} alt="" loading="lazy" decoding="async" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${item.product.slug}`} className="block truncate text-[17px] text-ink hover:underline">
                    {item.product.title}
                  </Link>
                  <p className="mt-1 text-[15px] text-muted">
                    {item.product.category?.name}
                    {item.product.downloadSize ? ` · ${item.product.downloadSize}` : ''}
                  </p>
                </div>
                <span className="text-[17px] text-ink">{free ? 'Free' : <FormattedPrice price={price} inr={item.product.salePrice != null ? item.product.salePriceInr : item.product.priceInr} />}</span>
                <button
                  onClick={() => removeFromCart(item.product.id)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-ink"
                  aria-label={`Remove ${item.product.title}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </li>
            );
          })}
        </ul>

        <aside className={`${panel} self-start lg:sticky lg:top-[calc(var(--nav)+24px)] lg:col-span-5`}>
          <h2 className="display t-h3 text-ink">Order summary</h2>
          <dl className="mt-6 space-y-3 text-[16px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="text-ink"><FormattedPrice price={subtotal} inr={subtotalInr} /></dd></div>
            {coupon && (
              <div className="flex justify-between"><dt className="text-muted">Code {coupon.code}</dt><dd className="text-accent">-<FormattedPrice price={discountAmount} inr={discountInr} /></dd></div>
            )}
            <div className="flex justify-between border-t border-line pt-4 text-[20px]"><dt className="text-ink">Total</dt><dd className="text-ink"><FormattedPrice price={total} inr={totalInr} /></dd></div>
          </dl>

          <div className="mt-6">
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-[15px]">
                <span className="text-ink">Code <strong className="font-medium">{coupon.code}</strong> applied</span>
                <button onClick={removeCoupon} className="link text-muted">Remove</button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <label className="sr-only" htmlFor="coupon">Discount code</label>
                <input id="coupon" placeholder="Discount code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} className={field} style={{ textTransform: 'uppercase' }} />
                <button type="submit" disabled={applying} className="btn btn--secondary shrink-0">{applying ? 'Checking' : 'Apply'}</button>
              </form>
            )}
            {couponError && <p className="mt-2 text-[15px] text-accent" role="alert">{couponError}</p>}
          </div>

          <Link href="/checkout" className="btn btn--primary mt-8 w-full">Go to checkout</Link>
          <p className="mt-4 text-center text-[15px] text-muted">UPI, cards, netbanking or PayPal</p>
        </aside>
      </div>
    </div>
  );
}

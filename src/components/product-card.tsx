'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart, Product } from '@/context/CartContext';
import { Check, Play, Plus } from 'lucide-react';
import FormattedPrice from '@/components/formatted-price';

interface ProductCardProps {
  product: Product & {
    downloadsCount: number;
    rating: number;
    isFeatured: boolean;
    isTrending?: boolean;
    isFree: boolean;
  };
}

/** A framed tile: square picture with a badge, the category, the name, the prices and an add button. */
export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(product.id);
  // the animation is only fetched once the pointer is over the tile, so the shop stays fast
  const [playing, setPlaying] = useState(false);
  const preview = product.previewUrl || null;
  const start = () => preview && setPlaying(true);
  const stop = () => setPlaying(false);
  const onSale = product.salePrice !== null && !product.isFree;
  const percentOff =
    onSale && product.price > 0 ? Math.round((1 - (product.salePrice as number) / product.price) * 100) : 0;

  const badge = product.isFree
    ? { text: 'Free', cls: 'bg-emerald-600 text-white' }
    : product.isFeatured
      ? { text: 'Featured', cls: 'bg-accent text-white' }
      : product.isTrending
        ? { text: 'Trending', cls: 'bg-amber-500 text-black' }
        : percentOff > 0
          ? { text: `${percentOff}% off`, cls: 'bg-ink text-ground' }
          : null;

  return (
    <article
      className="card-link group flex h-full flex-col rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-accent focus-within:border-accent"
      onMouseEnter={start}
      onMouseLeave={stop}
      onFocus={start}
      onBlur={stop}
    >
      <Link
        href={`/product/${product.slug}`}
        className="photo relative block aspect-square rounded-xl"
        aria-label={product.title}
      >
        <img
          src={product.thumbnailUrl}
          alt=""
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).style.visibility = 'hidden';
          }}
        />
        {preview && playing && (
          <img src={preview} alt="" className="absolute inset-0" />
        )}
        {preview && (
          <span
            className={`pointer-events-none absolute left-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition-opacity ${playing ? 'opacity-0' : 'opacity-100'}`}
            aria-hidden="true"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </span>
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex h-12 items-center justify-center bg-black/55 text-[14px] font-semibold uppercase tracking-wider text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          View mod
        </span>
        {badge && (
          <span
            className={`absolute bottom-2 right-2 rounded-md px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide ${badge.cls}`}
          >
            {badge.text}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-1 pt-3">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-muted">
          {product.category?.name || 'Mod'}
        </p>
        <h3 className="mt-1 text-[16px] font-semibold leading-snug text-ink line-clamp-2 transition-colors group-hover:text-accent">
          <Link href={`/product/${product.slug}`}>{product.title}</Link>
        </h3>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="text-[16px] font-bold text-ink">
            {product.isFree ? (
              'Free'
            ) : onSale ? (
              <>
                <span className="mr-2 text-[14px] font-normal text-muted line-through">
                  <FormattedPrice price={product.price} inr={product.priceInr} />
                </span>
                <FormattedPrice price={product.salePrice as number} inr={product.salePriceInr} />
              </>
            ) : (
              <FormattedPrice price={product.price} inr={product.priceInr} />
            )}
          </p>
          <button
            onClick={() => addToCart(product)}
            disabled={inCart}
            aria-label={inCart ? `${product.title} is in your cart` : `Add ${product.title} to cart`}
            title={inCart ? 'In your cart' : 'Add to cart'}
            className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/[0.08] text-ink transition-colors hover:bg-accent hover:text-white active:scale-95 disabled:cursor-default disabled:bg-transparent disabled:text-muted"
          >
            {inCart ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </article>
  );
}

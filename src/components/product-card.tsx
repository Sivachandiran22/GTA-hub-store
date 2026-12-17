'use client';

import React from 'react';
import Link from 'next/link';
import { useCart, Product } from '@/context/CartContext';
import { Check, Plus } from 'lucide-react';
import FormattedPrice from '@/components/formatted-price';
import { ASSET_SEGMENT, engineLabel, gameById } from '@/lib/catalog';

interface ProductCardProps {
  product: Product & {
    downloadsCount: number;
    rating: number;
    isFeatured: boolean;
    isFree: boolean;
  };
}

/** An open card: the screenshot, the name, what it is for, the price and one add button. */
export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(product.id);
  const fitsOn =
    product.game === ASSET_SEGMENT && product.engines?.length
      ? product.engines.slice(0, 2).map(engineLabel).join(', ')
      : gameById(product.game)?.badge ?? 'Mod';
  const onSale = product.salePrice !== null && !product.isFree;

  return (
    <article className="card-link group flex flex-col">
      <Link href={`/product/${product.slug}`} className="photo relative block aspect-video rounded-xl" aria-label={product.title}>
        <img
          src={product.thumbnailUrl}
          alt=""
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).style.visibility = 'hidden';
          }}
        />
        {(product.isFree || onSale) && (
          <span className="absolute left-3 top-3 rounded-full bg-ground px-3 py-1 text-[13px] font-medium text-ink">
            {product.isFree ? 'Free' : 'On sale'}
          </span>
        )}
      </Link>

      <div className="flex flex-1 items-start justify-between gap-4 pt-4">
        <div className="min-w-0">
          <h3 className="text-[17px] font-medium leading-snug text-ink line-clamp-2">
            <Link href={`/product/${product.slug}`} className="hover:underline underline-offset-4 decoration-1">
              {product.title}
            </Link>
          </h3>
          <p className="mt-1 text-[15px] text-muted">
            {product.category?.name || 'Asset'} · {fitsOn}
          </p>
          <p className="mt-2 text-[16px] text-ink">
            {product.isFree ? (
              'Free'
            ) : onSale ? (
              <>
                <span className="text-accent"><FormattedPrice price={product.salePrice as number} inr={product.salePriceInr} /></span>{' '}
                <span className="text-muted line-through"><FormattedPrice price={product.price} inr={product.priceInr} /></span>
              </>
            ) : (
              <FormattedPrice price={product.price} inr={product.priceInr} />
            )}
          </p>
        </div>
        <button
          onClick={() => addToCart(product)}
          disabled={inCart}
          aria-label={inCart ? `${product.title} is in your cart` : `Add ${product.title} to cart`}
          title={inCart ? 'In your cart' : 'Add to cart'}
          className="mt-0.5 inline-flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/[0.08] text-ink transition-colors hover:bg-white/[0.14] active:scale-95 disabled:cursor-default disabled:bg-transparent disabled:text-muted"
        >
          {inCart ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>
    </article>
  );
}

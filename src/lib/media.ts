/**
 * Pictures are stored in the database as data URLs (base64). Sending them inside
 * every page and API response made the store slow, so pages get a short URL
 * under /media instead, and /media serves the picture once as a real image file
 * that browsers and Vercel's CDN keep for a year.
 */
import type { Prisma } from '@prisma/client';

const YEAR = 60 * 60 * 24 * 365;

function version(updatedAt: Date | string | null | undefined) {
  return updatedAt ? `?v=${new Date(updatedAt).getTime()}` : '';
}

export const productImage = (p: { id: string; updatedAt?: Date | string | null }) =>
  `/media/product/${p.id}${version(p.updatedAt)}`;

export const galleryImage = (g: { id: string }, updatedAt?: Date | string | null) =>
  `/media/gallery/${g.id}${version(updatedAt)}`;

/** A stored value that is already a normal web address is kept; a data URL becomes the /media one. */
export function publicImage(raw: string | null | undefined, mediaUrl: string) {
  if (!raw) return raw ?? null;
  return raw.startsWith('data:') ? mediaUrl : raw;
}

/** The fields a product card, the cart and the shop need. Leaves out the picture data and long texts. */
export const productCardSelect = {
  id: true,
  title: true,
  slug: true,
  shortDescription: true,
  price: true,
  salePrice: true,
  priceInr: true,
  salePriceInr: true,
  isFree: true,
  isFeatured: true,
  isTrending: true,
  previewUrl: true,
  rating: true,
  downloadsCount: true,
  game: true,
  engines: true,
  version: true,
  downloadSize: true,
  compatibilityGta: true,
  compatibilityFivem: true,
  author: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { name: true, slug: true } },
  tags: { select: { tagName: true } },
} satisfies Prisma.ProductSelect;

/** Only a normal https address is accepted as an animated preview; anything else clears it. */
export function cleanPreviewUrl(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 1000 ? s : null;
}

export function withCardImage<T extends { id: string; updatedAt: Date | string }>(p: T) {
  return { ...p, thumbnailUrl: productImage(p) };
}

/** Turns a stored picture into an HTTP response: a data URL is decoded, a web address is redirected to. */
export function servePicture(raw: string | null | undefined, versioned: boolean): Response {
  if (!raw) return new Response('Not found', { status: 404 });

  const cache = versioned
    ? `public, max-age=${YEAR}, s-maxage=${YEAR}, immutable`
    : 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';

  const data = /^data:([\w.+-]+\/[\w.+-]+)(;[^,]*)?,([\s\S]*)$/.exec(raw);
  if (data) {
    const [, type, params = '', body] = data;
    if (!type.startsWith('image/') && !type.startsWith('video/')) return new Response('Not found', { status: 404 });
    const bytes = params.includes(';base64') ? Buffer.from(body, 'base64') : Buffer.from(decodeURIComponent(body));
    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type': type,
        'Content-Length': String(bytes.length),
        'Cache-Control': cache,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (/^https?:\/\//i.test(raw)) {
    return new Response(null, { status: 307, headers: { Location: raw, 'Cache-Control': cache } });
  }
  return new Response('Not found', { status: 404 });
}

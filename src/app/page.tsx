import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import prisma from '@/lib/db';
import { productCardSelect, withCardImage } from '@/lib/media';
import ProductCard from '@/components/product-card';
import FormattedPrice from '@/components/formatted-price';
import ProductRail from '@/components/home/product-rail';
import VideoTile from '@/components/home/video-tile';
import YoutubeIcon from '@/components/youtube-icon';
import { youtubeId } from '@/lib/portfolio';
import { BRAND } from '@/lib/brand';
import {
  Box, Building2, Car, CreditCard, Download, FileText, Gamepad2, Globe, Layers, Mail,
  Map as MapIcon, PersonStanding, RefreshCw, ShieldCheck, Smartphone, Wrench,
} from 'lucide-react';

// Built once, then refreshed in the background at most every 5 minutes, so visitors never wait on the database.
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { url: '/' },
};

/*
  The page, top to bottom: trending row in a framed box with four facts, the sale
  panel, the custom-build panel, a video beside the featured mod, the newest mods in
  a four-column grid, follow links, categories, why buy here, payments, questions.
  Every number on it is counted from the database.
*/

const CATEGORY_TILES = [
  { slug: 'peds', name: 'Peds', note: 'Playable characters', icon: PersonStanding, cls: 'text-pink-600 bg-pink-50' },
  { slug: 'props', name: 'Props', note: 'Statues, boards and more', icon: Box, cls: 'text-emerald-700 bg-emerald-50' },
  { slug: 'vehicles', name: 'Vehicles', note: 'Things to drive and fly', icon: Car, cls: 'text-teal-700 bg-teal-50' },
  { slug: 'mlo', name: 'MLO', note: 'Houses and interiors', icon: Building2, cls: 'text-amber-700 bg-amber-50' },
  { slug: 'maps', name: 'Maps', note: 'Roads and ramps', icon: MapIcon, cls: 'text-violet-700 bg-violet-50' },
];

export default async function HomePage() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [featuredRaw, latestRaw, perCategory, reviewStats, review, recentSales, popularRaw, priced, withVideo] = await Promise.all([
    prisma.product.findFirst({
      where: { isVisible: true, isFeatured: true },
      orderBy: { createdAt: 'desc' },
      select: productCardSelect,
    }),
    prisma.product.findMany({
      where: { isVisible: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: productCardSelect,
    }),
    prisma.category.findMany({
      select: { slug: true, _count: { select: { products: { where: { isVisible: true } } } } },
    }),
    prisma.review.aggregate({ _avg: { rating: true }, _count: { id: true } }),
    prisma.review.findFirst({
      where: { rating: { gte: 4 } },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { fullName: true } } },
    }),
    // completed sales per product in the last 30 days
    prisma.orderItem.groupBy({
      by: ['productId'],
      where: { order: { status: 'COMPLETED', createdAt: { gte: since } } },
      _count: { id: true },
    }),
    prisma.product.findMany({
      where: { isVisible: true },
      orderBy: [{ downloadsCount: 'desc' }, { createdAt: 'desc' }],
      take: 24,
      select: productCardSelect,
    }),
    prisma.product.findMany({
      where: { isVisible: true },
      select: { title: true, slug: true, price: true, salePrice: true, priceInr: true, salePriceInr: true, isFree: true },
    }),
    prisma.product.findFirst({
      where: { isVisible: true, videoUrl: { not: null } },
      orderBy: { createdAt: 'desc' },
      select: { title: true, videoUrl: true },
    }),
  ]);

  // Trending: products marked Trending in admin first (up to 8), then the most sold
  // in the last 30 days and the most downloaded, so the row is always full.
  const salesById = new Map(recentSales.map((s) => [s.productId, s._count.id]));
  const pinned = await prisma.product.findMany({
    where: { isVisible: true, isTrending: true },
    orderBy: [{ downloadsCount: 'desc' }, { createdAt: 'desc' }],
    take: 8,
    select: productCardSelect,
  });
  const known = new Set([...popularRaw, ...pinned].map((p) => p.id));
  const soldIds = [...salesById.keys()].filter((id) => !known.has(id));
  const soldExtra = soldIds.length
    ? await prisma.product.findMany({ where: { id: { in: soldIds }, isVisible: true }, select: productCardSelect })
    : [];
  const pinnedIds = new Set(pinned.map((p) => p.id));
  const ranked = [...popularRaw, ...soldExtra]
    .filter((p) => !pinnedIds.has(p.id))
    .sort(
      (a, b) =>
        (salesById.get(b.id) ?? 0) - (salesById.get(a.id) ?? 0) ||
        b.downloadsCount - a.downloadsCount ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  const trending = [...pinned, ...ranked.slice(0, Math.max(0, 12 - pinned.length))].map(withCardImage);

  const latest = latestRaw.map(withCardImage);
  const featured = featuredRaw ? withCardImage(featuredRaw) : latest[0];
  const videoId = youtubeId(withVideo?.videoUrl);
  const total = priced.length;
  const countOf = (slug: string) => perCategory.find((c) => c.slug === slug)?._count.products ?? 0;

  // the sale panel: real sale prices only, and it disappears when nothing is on sale
  const onSale = priced
    .filter((p) => !p.isFree && p.salePrice !== null && p.price > 0 && p.salePrice < p.price)
    .map((p) => ({ ...p, off: Math.round((1 - (p.salePrice as number) / p.price) * 100) }))
    .sort((a, b) => b.off - a.off);
  const best = onSale[0];

  const facts = [
    { icon: Download, title: 'Instant download', note: 'Links appear once payment clears' },
    { icon: Gamepad2, title: 'FiveM and single player', note: 'Each page says where a mod runs' },
    { icon: FileText, title: 'Install notes', note: 'Steps listed on every mod page' },
    { icon: Mail, title: 'Help by email', note: 'Stuck? Write to us' },
  ];
  const why = [
    { icon: Layers, title: `${total} mods and models`, note: 'In the shop today' },
    { icon: ShieldCheck, title: 'Secure checkout', note: 'Razorpay and PayPal' },
    { icon: Globe, title: 'Your own currency', note: 'Prices shown the way you read them' },
    { icon: RefreshCw, title: 'Fresh links any time', note: 'Download again from your account' },
  ];
  const builds = [
    { icon: PersonStanding, title: 'Peds', note: 'Your own character' },
    { icon: Box, title: 'Props', note: 'Statues and objects' },
    { icon: Building2, title: 'Maps and MLOs', note: 'Houses and places' },
    { icon: Wrench, title: '3D models', note: 'Blender, Unity, Unreal' },
  ];
  const payments = ['Google Pay', 'PhonePe', 'Paytm', 'Any UPI app', 'Debit and credit cards', 'Netbanking', 'PayPal', 'USDT'];

  const faqs = [
    {
      q: 'How do I get my files after paying?',
      a: 'The download links appear on your order page and in your account the moment the payment clears. Each link works for six hours and you can make a new one at any time.',
    },
    {
      q: 'Which ways can I pay?',
      a: 'UPI, cards and netbanking in India, PayPal or a card from anywhere else, or USDT. Prices show in your own currency; you are charged in rupees or US dollars.',
    },
    {
      q: 'Do the mods work on FiveM and single player?',
      a: 'Yes, unless the product page says otherwise. Each page lists the game build it was tested on and the tools you need, and every download has install notes inside.',
    },
    {
      q: 'Can I get a refund?',
      a: 'No. Once payment is complete and the files are in your account, the sale is final. If something will not run, email us and we help you set it up or send a fixed version.',
    },
  ];

  return (
    <div className="pb-20 pt-6 sm:pt-10">
      {/* 1. Trending, in the framed box */}
      <section id="trending" className="wrap">
        <div className="store-box px-3 pb-8 pt-8 sm:px-7 sm:pt-10">
          <div className="store-head">
            <p className="pill">Official store · {total} mods</p>
            <h1 className="display t-h2 mt-4 text-ink">Trending and featured <em>GTA 5 mods</em></h1>
            <p className="mx-auto mt-3 text-muted measure">Peds, props, vehicles, maps and houses for GTA 5, plus 3D models for creators</p>
          </div>
          <div className="mt-7 border-t border-line pt-6">
            <ProductRail products={trending} />
          </div>
          <ul className="mt-7 grid gap-5 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 xl:grid-cols-4">
            {facts.map((f) => (
              <li key={f.title} className="flex items-center gap-3">
                <span className="mini-card inline-flex h-12 w-12 flex-none items-center justify-center text-accent"><f.icon className="h-5 w-5" aria-hidden="true" /></span>
                <span>
                  <strong className="block text-[15px] leading-snug text-ink">{f.title}</strong>
                  <span className="text-[14px] leading-snug text-muted">{f.note}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-7 text-center">
            <Link href="/shop" className="btn btn--dark max-sm:w-full">Explore all {total} mods</Link>
          </p>
        </div>
      </section>

      {/* 2. The sale, only while something is on sale */}
      {best && (
        <section id="sale" className="wrap mt-10">
          <div className="promo theme-dark px-5 py-10 sm:px-10">
            <div className="store-head">
              <p className="pill">Sale prices on now</p>
              <h2 className="display t-h1 mt-4 text-white">Save up to <span className="text-amber-300">{best.off}% off</span></h2>
              <p className="mx-auto mt-3 text-white/85 measure">
                {onSale.length} {onSale.length === 1 ? 'mod is' : 'mods are'} on sale today. The lower price is already on the page, so there is no code to type.
              </p>
            </div>
            <div className="mx-auto mt-7 flex max-w-[640px] flex-col gap-5 rounded-2xl border-2 border-dashed border-amber-300 bg-white/5 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[14px] text-amber-300">Biggest saving</p>
                <Link href={`/product/${best.slug}`} className="display mt-1 block text-[19px] text-white hover:underline">{best.title}</Link>
                <p className="mt-1 text-white">
                  <span className="mr-2 text-white/70 line-through"><FormattedPrice price={best.price} inr={best.priceInr} /></span>
                  <strong><FormattedPrice price={best.salePrice as number} inr={best.salePriceInr} /></strong>
                </p>
              </div>
              <Link href="/shop?type=paid" className="btn flex-none bg-amber-300 text-black hover:bg-amber-200">Shop the sale</Link>
            </div>
          </div>
        </section>
      )}

      {/* 3. Custom builds */}
      <section id="custom" className="wrap mt-8">
        <div className="promo promo--navy theme-dark px-5 py-10 sm:px-10">
          <div className="store-head">
            <p className="pill">Made to order</p>
            <h2 className="display t-h1 mt-4 text-white">Get your own <em>custom mod</em> built</h2>
            <p className="mx-auto mt-3 text-white/85 measure">Send a photo, a sketch or an idea. You get a price and a date before any work starts.</p>
          </div>
          <ul className="mx-auto mt-7 grid max-w-[920px] grid-cols-2 gap-3 lg:grid-cols-4">
            {builds.map((b) => (
              <li key={b.title} className="mini-card px-3 py-5 text-center">
                <b.icon className="mx-auto h-6 w-6 text-accent" aria-hidden="true" />
                <strong className="mt-3 block text-white">{b.title}</strong>
                <span className="text-[14px] text-white/75">{b.note}</span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
            <Link href="/custom-orders" className="btn btn--primary max-sm:w-full">Order a custom build</Link>
            <Link href="/portfolio" className="link">See past work</Link>
          </div>
        </div>
      </section>

      {/* 4. The latest video beside the featured mod */}
      <section aria-label="Watch and featured" className="wrap mt-8 grid gap-5 md:grid-cols-2">
        {videoId && withVideo && <VideoTile id={videoId} title={withVideo.title} />}
        {featured && (
          <Link href={`/product/${featured.slug}`} className="photo card-link relative block aspect-video rounded-2xl">
            <img src={featured.thumbnailUrl} alt="" loading="lazy" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-5 pb-4 pt-14 text-white">
              <span className="text-[14px]">Featured mod</span>
              <strong className="display block text-[18px]">{featured.title}</strong>
            </span>
          </Link>
        )}
      </section>

      {/* 5. New in the shop */}
      <section id="latest" className="wrap mt-14">
        <div className="store-head ruled"><h2 className="display t-h3 text-ink">New in the shop</h2></div>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {latest.map((p) => <ProductCard key={p.id} product={p as any} />)}
        </div>
        <p className="mt-9 text-center"><Link href="/shop" className="btn btn--dark max-sm:w-full">View all mods</Link></p>
      </section>

      {/* 6. Follow */}
      <section aria-labelledby="follow" className="wrap store-head mt-16">
        <h2 id="follow" className="display t-h3 text-ink">Follow Buffy Mods</h2>
        <p className="mt-2 text-muted">Watch our mods in the game on YouTube</p>
        <div className="mt-5 flex justify-center gap-4">
          <a href={BRAND.youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="Buffy Mods on YouTube" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#ff0033] text-white transition-transform hover:-translate-y-0.5"><YoutubeIcon className="h-6 w-6" plain /></a>
          <a href={`mailto:${BRAND.supportEmail}`} aria-label="Email Buffy Mods" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0f172a] text-white transition-transform hover:-translate-y-0.5"><Mail className="h-5 w-5" /></a>
        </div>
      </section>

      {/* 7 to 9. Categories, why buy here and payments, on the grey ground */}
      <div className="wrap mt-16">
        <div className="rounded-3xl bg-surface px-3 py-12 sm:px-7">
          <section id="categories">
            <div className="store-head"><p className="pill">Quick access</p><h2 className="display t-h2 mt-4 text-ink">Browse our categories</h2></div>
            <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {[
                { slug: '', name: 'All mods', note: 'The full shop', icon: Layers, cls: 'text-blue-700 bg-blue-50' },
                ...CATEGORY_TILES,
              ].map((c) => (
                <li key={c.name}>
                  <Link href={c.slug ? `/shop?category=${c.slug}` : '/shop'} className="mini-card card-link flex h-full flex-col items-center px-3 py-5 text-center">
                    <span className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${c.cls}`}><c.icon className="h-6 w-6" aria-hidden="true" /></span>
                    <strong className="mt-3 text-ink">{c.name} <span className="font-normal text-muted">({c.slug ? countOf(c.slug) : total})</span></strong>
                    <span className="text-[14px] leading-snug text-muted">{c.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section id="why" className="mt-16">
            <div className="store-head"><p className="pill">Good to know</p><h2 className="display t-h2 mt-4 text-ink">Why buy from us?</h2></div>
            <ul className="mt-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
              {why.map((w) => (
                <li key={w.title} className="mini-card px-3 py-6 text-center">
                  <w.icon className="mx-auto h-6 w-6 text-accent" aria-hidden="true" />
                  <strong className="mt-3 block text-ink">{w.title}</strong>
                  <span className="text-[14px] leading-snug text-muted">{w.note}</span>
                </li>
              ))}
            </ul>
            {review && reviewStats._count.id > 0 && (
              <figure className="mini-card mt-3 px-5 py-6 text-center">
                <blockquote className="mx-auto text-ink measure">“{review.comment}”</blockquote>
                <figcaption className="mt-2 text-[14px] text-muted">
                  {review.user?.fullName || 'Verified buyer'} · rated {(reviewStats._avg.rating ?? 0).toFixed(1)} out of 5 across {reviewStats._count.id} {reviewStats._count.id === 1 ? 'review' : 'reviews'}
                </figcaption>
              </figure>
            )}
          </section>

          <section id="payments" className="mt-16">
            <div className="store-head"><p className="pill">Safe checkout</p><h2 className="display t-h2 mt-4 text-ink">Pay the way you like</h2></div>
            <ul className="mt-7 grid gap-3 md:grid-cols-3">
              {[
                { icon: Smartphone, title: 'UPI in India', note: 'Pay from the app you already use' },
                { icon: CreditCard, title: 'Cards and netbanking', note: 'Handled by Razorpay' },
                { icon: Globe, title: 'From anywhere else', note: 'PayPal or USDT' },
              ].map((m) => (
                <li key={m.title} className="mini-card px-3 py-6 text-center">
                  <m.icon className="mx-auto h-6 w-6 text-accent" aria-hidden="true" />
                  <strong className="mt-3 block text-ink">{m.title}</strong>
                  <span className="text-[14px] text-muted">{m.note}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-5 flex flex-wrap justify-center gap-2">
              {payments.map((m) => <li key={m} className="rounded-full border border-line bg-ground px-4 py-1.5 text-[14px] text-ink">{m}</li>)}
            </ul>
          </section>
        </div>
      </div>

      {/* 10. Questions */}
      <section id="faq" className="wrap mt-16">
        <div className="store-head"><h2 className="display t-h2 text-ink">Before you buy</h2></div>
        <div className="mx-auto mt-6 max-w-[860px]">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="flex-none text-2xl leading-none text-muted transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="pb-5 text-muted measure">{f.a}</p>
            </details>
          ))}
          <p className="mt-6 text-center text-muted">Anything else: <a className="link" href={`mailto:${BRAND.supportEmail}`}>write to us</a>.</p>
        </div>
      </section>
    </div>
  );
}

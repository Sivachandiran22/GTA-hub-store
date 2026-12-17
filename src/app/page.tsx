import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import prisma from '@/lib/db';
import { productCardSelect, productImage, withCardImage } from '@/lib/media';
import ProductCard from '@/components/product-card';
import { GAMES } from '@/lib/catalog';
import { BRAND, MAIN_ACTION } from '@/lib/brand';

// Built once, then refreshed in the background at most every 5 minutes, so visitors never wait on the database.
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { url: '/' },
};

/*
  Plan (tasteskill, kind gaming store, page type product):
  1 hero       the store named, its newest featured mod as the picture          1 screen
  2 trending   top four: sold in the last 30 days, then most downloaded        1 screen
  3 latest     the shop itself: eight screenshots on open cards                 1-2 screens
  3 games      where it fits: one tile per game with that game's screenshot     1 screen, surface ground
  4 custom     made to order: a strip of three past builds beside the offer     1 screen
  5 questions  calm: four answers, the rating line merged under them            1 screen
  footer       the statement, the main action, the name set wide
*/

const GAME_COPY: Record<string, string> = {
  GTA5: 'Props, peds and map pieces for FiveM servers and single player.',
  RDR2: 'Mods for Red Dead Redemption 2.',
  OTHER_GAME: 'Mods for other games we build for.',
  '3D_MODEL': 'Game-ready models for Blender, Unity and Unreal.',
};

export default async function HomePage() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [featuredRaw, latestRaw, perGame, reviewStats, review, recentSales, popularRaw] = await Promise.all([
    prisma.product.findFirst({
      where: { isVisible: true, isFeatured: true },
      orderBy: { createdAt: 'desc' },
      select: productCardSelect,
    }),
    prisma.product.findMany({
      where: { isVisible: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: productCardSelect,
    }),
    prisma.product.groupBy({
      by: ['game'],
      where: { isVisible: true },
      _count: { id: true },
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
  ]);

  // Trending: products marked Trending in admin first (up to 8), then the most sold
  // in the last 30 days and the most downloaded, so the row always has at least 4.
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
  const trending = [...pinned, ...ranked.slice(0, Math.max(0, 4 - pinned.length))].map(withCardImage);

  const latest = latestRaw.map(withCardImage);
  const hero = featuredRaw ? withCardImage(featuredRaw) : latest[0];

  // one screenshot per game, from that game's newest product
  const games = await Promise.all(
    GAMES.filter((g) => perGame.some((p) => p.game === g.id)).map(async (g) => {
      const pick = await prisma.product.findFirst({
        where: { isVisible: true, game: g.id },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        select: { id: true, updatedAt: true },
      });
      return {
        ...g,
        count: perGame.find((p) => p.game === g.id)?._count.id ?? 0,
        image: pick ? productImage(pick) : '',
      };
    }),
  );

  const strip = latest.filter((p) => p.id !== hero?.id).slice(0, 3);

  const faqs = [
    {
      q: 'How do I get my files after paying?',
      a: 'The download links appear on your order page and in your account the moment the payment clears. Each link works for six hours and you can make a new one at any time.',
    },
    {
      q: 'Which ways can I pay?',
      a: 'UPI, cards and netbanking in India, PayPal or a card from anywhere else, or UPI and USDT by hand. Prices show in your own currency; you are charged in rupees or US dollars.',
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
    <>
      {/* 1. Hero: one screen, the store named, its newest featured mod as the picture */}
      <section id="top" className="flex min-h-[calc(100svh-var(--nav))] items-center py-12 lg:py-16">
        <div className="wrap grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-5" data-enter>
            <h1 className="display t-h1 text-ink">Game mods and 3D assets, ready to drop in</h1>
            <p className="t-lead mt-6 text-muted measure">
              {BRAND.name} makes props, peds and maps for GTA V and FiveM, and game-ready models for Blender, Unity and Unreal. Pay in your own currency and download straight away.
            </p>
            <div className="btn-row mt-10 flex flex-wrap gap-3">
              <Link href={MAIN_ACTION.href} className="btn btn--primary">{MAIN_ACTION.label}</Link>
              <Link href="/custom-orders" className="btn btn--secondary">Order a custom build</Link>
            </div>
          </div>
          {hero && (
            <div className="lg:col-span-7" data-enter>
              <Link href={`/product/${hero.slug}`} className="photo block aspect-video rounded-2xl" aria-label={hero.title}>
                <img src={hero.thumbnailUrl} alt={hero.title} fetchPriority="high" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 2. Trending: most sold this month, then most downloaded */}
      {trending.length > 0 && (
        <section id="trending" className="border-t border-line py-20 lg:py-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="display t-h2 text-ink max-w-[18ch]">Trending now</h2>
              <Link href="/shop?sort=popular" className="link text-[16px]">See the most popular</Link>
            </div>
            <ol className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {trending.map((p, i) => (
                <li key={p.id}>
                  <span className="mb-3 block text-[15px] font-medium text-muted">#{i + 1}</span>
                  <ProductCard product={p as any} />
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* 3. Latest: the shop itself */}
      <section id="latest" className="screen border-t border-line">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="display t-h2 text-ink max-w-[18ch]">New in the shop</h2>
            <Link href="/shop?sort=newest" className="link text-[16px]">See everything</Link>
          </div>
          <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {latest.map((p) => (
              <ProductCard key={p.id} product={p as any} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. Games: where it fits, on the surface ground */}
      {games.length > 0 && (
        <section id="games" className="screen screen--alt">
          <div className="wrap">
            <h2 className="display t-h2 text-ink max-w-[18ch]">Pick your game</h2>
            <p className="t-lead mt-4 text-muted measure">
              GTA VI and Red Dead 2 are next. Everything else is here today.
            </p>
            <div className={`mt-12 grid gap-6 ${games.length > 1 ? 'md:grid-cols-2' : ''}`}>
              {games.map((g) => (
                <Link key={g.id} href={`/shop?game=${g.id}`} className="card-link group block">
                  <div className="photo aspect-[16/10] rounded-2xl">
                    {g.image && <img src={g.image} alt="" loading="lazy" />}
                  </div>
                  <div className="mt-5 flex items-start justify-between gap-6">
                    <div>
                      <h3 className="display t-h3 text-ink">{g.label}</h3>
                      <p className="mt-2 text-muted measure">{GAME_COPY[g.id] ?? g.badge}</p>
                    </div>
                    <span className="flex-none pt-1.5 text-[15px] text-muted">
                      {g.count} {g.count === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Custom: made to order, three past builds beside the offer */}
      <section id="custom" className="screen flex items-center">
        <div className="wrap grid items-center gap-12 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-5">
            <h2 className="display t-h2 text-ink">Need a model that does not exist yet?</h2>
            <p className="t-lead mt-6 text-muted measure">
              Send a photo, a sketch or a reference. We model it, texture it and set it up for your game or engine, then send you a price and a date before any work starts.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <Link href="/custom-orders" className="btn btn--secondary">Order a custom build</Link>
              <Link href="/portfolio" className="link">See past work</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:col-span-7 lg:col-start-6">
            {strip.map((p, i) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                aria-label={p.title}
                className={`photo block rounded-xl ${i === 0 ? 'col-span-2 aspect-video' : 'aspect-[4/3]'}`}
              >
                <img src={p.thumbnailUrl} alt="" loading="lazy" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Questions: calm, with the rating line merged under it */}
      <section id="faq" className="screen border-t border-line">
        <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-4">
            <h2 className="display t-h2 text-ink">Before you buy</h2>
            <p className="mt-4 text-muted">
              Anything else: <a className="link" href={`mailto:${BRAND.supportEmail}`}>write to us</a>.
            </p>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            {faqs.map((f) => (
              <details key={f.q} className="group border-b border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[19px] text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="flex-none text-2xl leading-none text-muted transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p className="pb-6 text-muted measure">{f.a}</p>
              </details>
            ))}

            {review && reviewStats._count.id > 0 && (
              <figure className="mt-16">
                <blockquote className="t-lead text-ink measure">“{review.comment}”</blockquote>
                <figcaption className="mt-4 text-[15px] text-muted">
                  {review.user?.fullName || 'Verified buyer'} · rated {(reviewStats._avg.rating ?? 0).toFixed(1)} out of 5 across {reviewStats._count.id} {reviewStats._count.id === 1 ? 'review' : 'reviews'}
                </figcaption>
              </figure>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

import Link from 'next/link';
import type { Metadata } from 'next';
import prisma from '@/lib/db';
import { BRAND } from '@/lib/brand';
import { gameById } from '@/lib/catalog';
import { youtubeEmbed } from '@/lib/portfolio';
import { Star, Quote, Wand2, Download, Package, Users } from 'lucide-react';

// Rebuilt in the background at most every 5 minutes.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Portfolio',
  description: `Selected work by ${BRAND.name}: custom vehicles, characters, maps and 3D assets, with client reviews.`,
};

export default async function PortfolioPage() {
  const [items, reviews, stats, buyers] = await Promise.all([
    prisma.portfolioItem.findMany({
      where: { isVisible: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.review.findMany({
      where: { rating: { gte: 4 } },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { user: { select: { fullName: true } }, product: { select: { title: true, slug: true } } },
    }),
    prisma.product.aggregate({ _sum: { downloadsCount: true }, _count: { id: true }, where: { isVisible: true } }),
    prisma.order.groupBy({ by: ['userId'], where: { status: 'COMPLETED' } }),
  ]);

  const testimonials = items.filter((i) => i.testimonial);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-14">
      {/* Hero */}
      <section className="text-center space-y-3">
        <h1 className="font-display text-3xl font-black uppercase text-white tracking-wide">Our Work</h1>
        <p className="mx-auto max-w-2xl text-sm text-gray-400 leading-relaxed">
          Custom vehicles, characters, maps, scripts and 3D assets we&apos;ve built for players, server owners and studios.
        </p>
        <div className="mx-auto mt-6 grid max-w-2xl grid-cols-3 gap-3">
          {[
            { icon: Package, label: 'Assets released', value: stats._count.id },
            { icon: Download, label: 'Downloads', value: stats._sum.downloadsCount ?? 0 },
            { icon: Users, label: 'Happy buyers', value: buyers.length },
          ].map((s) => (
            <div key={s.label} className="rounded-lg bg-brand-card/60 border border-white/5 p-4">
              <s.icon className="mx-auto h-4 w-4 text-brand-green" />
              <p className="mt-1 font-display text-xl font-black text-white">{s.value.toLocaleString()}</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Showcase */}
      <section>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/10 py-16 text-center text-xs text-gray-500">
            Showcase coming soon. Meanwhile, browse the <Link href="/shop" className="text-brand-green hover:underline">shop</Link>.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const embed = youtubeEmbed(item.videoUrl);
              return (
                <article key={item.id} className="group overflow-hidden rounded-lg bg-brand-card/70 border border-white/5 hover:border-brand-green/30 transition-all">
                  <div className="aspect-video w-full bg-gray-900">
                    {embed ? (
                      <iframe
                        src={embed}
                        title={item.title}
                        className="h-full w-full"
                        loading="lazy"
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <img src={item.imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-brand-green">{gameById(item.game)?.label ?? item.game}</span>
                    <h2 className="font-display text-sm font-bold text-white">{item.title}</h2>
                    {item.description && <p className="text-xs text-gray-400 leading-relaxed">{item.description}</p>}
                    {item.videoUrl && !embed && (
                      <a href={item.videoUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-brand-green hover:underline">Watch video →</a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Client testimonials + verified reviews */}
      {(testimonials.length > 0 || reviews.length > 0) && (
        <section className="space-y-5">
          <h2 className="font-display text-lg font-black uppercase text-white text-center">What clients say</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={`t-${t.id}`} className="rounded-lg bg-brand-card/60 border border-brand-green/15 p-5 space-y-3">
                <Quote className="h-4 w-4 text-brand-green" />
                <blockquote className="text-xs text-gray-300 leading-relaxed">{t.testimonial}</blockquote>
                <figcaption className="text-[11px] text-gray-500">— {t.clientName || 'Client'}, on <span className="text-white">{t.title}</span></figcaption>
              </figure>
            ))}
            {reviews.map((r) => (
              <figure key={`r-${r.id}`} className="rounded-lg bg-brand-card/60 border border-white/5 p-5 space-y-3">
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-brand-orange text-brand-orange' : 'text-gray-700'}`} />
                  ))}
                </div>
                <blockquote className="text-xs text-gray-300 leading-relaxed line-clamp-5">{r.comment}</blockquote>
                <figcaption className="text-[11px] text-gray-500">
                  — {r.user.fullName}, on{' '}
                  <Link href={`/product/${r.product.slug}`} className="text-white hover:text-brand-green">{r.product.title}</Link>
                  {r.isVerifiedPurchase && <span className="ml-1 text-brand-green">· verified</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="rounded-lg bg-gradient-to-r from-brand-green/15 to-brand-orange/10 border border-brand-green/20 p-8 text-center space-y-3">
        <Wand2 className="mx-auto h-6 w-6 text-brand-green" />
        <h2 className="font-display text-xl font-black uppercase text-white">Want something like this?</h2>
        <p className="text-sm text-gray-400">Tell us your idea and get a quote, usually within 24 hours.</p>
        <Link href="/custom-orders" className="inline-block rounded bg-brand-green px-6 py-3 text-xs font-black uppercase text-black tracking-wider">
          Request a custom order
        </Link>
      </section>
    </div>
  );
}

import Link from 'next/link';
import type { Metadata } from 'next';
import prisma from '@/lib/db';
import { BRAND } from '@/lib/brand';
import { gameById } from '@/lib/catalog';
import { youtubeEmbed } from '@/lib/portfolio';

// Rebuilt in the background at most every 5 minutes.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Portfolio',
  description: `Selected work by ${BRAND.name}: custom vehicles, characters, maps and 3D assets, with client reviews.`,
};

export default async function PortfolioPage() {
  const [items, reviews, stats] = await Promise.all([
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
  ]);

  const testimonials = items.filter((i) => i.testimonial);

  return (
    <>
      <section className="wrap pt-16 pb-12 lg:pt-24" data-enter>
        <h1 className="display t-h1 measure text-ink">Builds we made for players, servers and studios</h1>
        <p className="t-lead mt-6 measure text-muted">
          Custom vehicles, characters, maps and 3D assets. {stats._count.id} assets in the shop so far, downloaded {(stats._sum.downloadsCount ?? 0).toLocaleString()} times.
        </p>
      </section>

      <section className="wrap pb-24" aria-label="Builds">
        {items.length === 0 ? (
          <p className="border-y border-line py-16 text-muted">
            The first builds go up here soon. Until then, see what is in the <Link href="/shop" className="link">shop</Link>.
          </p>
        ) : (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const embed = youtubeEmbed(item.videoUrl);
              return (
                <article key={item.id}>
                  <div className="photo aspect-video rounded-xl">
                    {embed ? (
                      <iframe src={embed} title={item.title} className="h-full w-full" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                    ) : (
                      <img src={item.imageUrl} alt={item.title} loading="lazy" decoding="async" />
                    )}
                  </div>
                  <p className="t-label mt-4 text-muted">{gameById(item.game)?.label ?? item.game}</p>
                  <h2 className="display t-h3 mt-1 text-ink">{item.title}</h2>
                  {item.description && <p className="mt-2 text-muted">{item.description}</p>}
                  {item.videoUrl && !embed && (
                    <a href={item.videoUrl} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block">Watch the video</a>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {(testimonials.length > 0 || reviews.length > 0) && (
        <section className="screen--alt border-y border-line py-24">
          <div className="wrap">
            <h2 className="display t-h2 text-ink">What buyers and clients say</h2>
            <div className="mt-12 grid gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={`t-${t.id}`}>
                  <blockquote className="text-[18px] leading-relaxed text-ink">&ldquo;{t.testimonial}&rdquo;</blockquote>
                  <figcaption className="mt-4 text-muted">{t.clientName || 'Client'}, on {t.title}</figcaption>
                </figure>
              ))}
              {reviews.map((r) => (
                <figure key={`r-${r.id}`}>
                  <p className="text-accent" aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}<span className="text-line">{'★'.repeat(5 - r.rating)}</span></p>
                  <blockquote className="mt-3 line-clamp-5 text-[18px] leading-relaxed text-ink">&ldquo;{r.comment}&rdquo;</blockquote>
                  <figcaption className="mt-4 text-muted">
                    {r.user.fullName}, on <Link href={`/product/${r.product.slug}`} className="link">{r.product.title}</Link>
                    {r.isVerifiedPurchase && ', verified buyer'}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="wrap py-24">
        <h2 className="display t-h2 measure text-ink">Want a build like these?</h2>
        <p className="t-lead mt-4 measure text-muted">Tell us the idea and your budget. You get a quote, usually within a day.</p>
        <Link href="/custom-orders" className="btn btn--secondary mt-10">Order a custom build</Link>
      </section>
    </>
  );
}

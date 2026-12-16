import type { Metadata } from 'next';
import prisma from '@/lib/db';
import { BRAND } from '@/lib/brand';

type Props = { params: Promise<{ slug: string }>; children: React.ReactNode };

async function getProduct(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isVisible: true },
    select: {
      title: true, slug: true, seoTitle: true, seoDescription: true, shortDescription: true,
      price: true, salePrice: true, isFree: true, rating: true, thumbnailUrl: true,
      category: { select: { name: true } },
      _count: { select: { reviews: true } },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: 'Product not found', robots: { index: false } };
  // stored SEO titles still carry the old store name; the product name alone is cleaner
  const title = p.seoTitle && !/gta hub/i.test(p.seoTitle) ? p.seoTitle : p.title;
  const description = (p.seoDescription || p.shortDescription || BRAND.description).slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title, description, url: `/product/${p.slug}`, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ProductLayout({ params, children }: Props) {
  const { slug } = await params;
  const p = await getProduct(slug);
  const price = p ? (p.isFree ? 0 : p.salePrice ?? p.price) : 0;
  const jsonLd = p && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    description: p.shortDescription,
    category: p.category?.name,
    brand: { '@type': 'Brand', name: BRAND.name },
    url: `${BRAND.siteUrl}/product/${p.slug}`,
    ...(p.thumbnailUrl?.startsWith('http') ? { image: p.thumbnailUrl } : {}),
    offers: {
      '@type': 'Offer',
      price: price.toFixed(2),
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `${BRAND.siteUrl}/product/${p.slug}`,
    },
    ...(p._count.reviews > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating.toFixed(1), reviewCount: p._count.reviews } }
      : {}),
  };
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      {children}
    </>
  );
}

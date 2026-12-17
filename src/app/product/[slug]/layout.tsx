import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import { getProductPage } from './data';

type Props = { params: Promise<{ slug: string }>; children: React.ReactNode };

/** The product picture as a full address, for search engines and link previews. */
const absolute = (url: string) => (url.startsWith('http') ? url : `${BRAND.siteUrl}${url}`);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getProductPage(slug))?.product;
  if (!p) return { title: 'Product not found', robots: { index: false } };
  // stored SEO titles still carry the old store name; the product name alone is cleaner
  const title = p.seoTitle && !/gta hub/i.test(p.seoTitle) ? p.seoTitle : p.title;
  const description = (p.seoDescription || p.shortDescription || BRAND.description).slice(0, 160);
  const image = absolute(p.thumbnailUrl);
  return {
    title,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title, description, url: `/product/${p.slug}`, type: 'website', images: [{ url: image, alt: p.title }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    ...(p.isVisible ? {} : { robots: { index: false } }),
  };
}

export default async function ProductLayout({ params, children }: Props) {
  const { slug } = await params;
  const p = (await getProductPage(slug))?.product;
  const price = p ? (p.isFree ? 0 : p.salePrice ?? p.price) : 0;
  const jsonLd = p && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    description: p.shortDescription,
    category: p.category?.name,
    brand: { '@type': 'Brand', name: BRAND.name },
    url: `${BRAND.siteUrl}/product/${p.slug}`,
    image: absolute(p.thumbnailUrl),
    offers: {
      '@type': 'Offer',
      price: Number(price).toFixed(2),
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `${BRAND.siteUrl}/product/${p.slug}`,
    },
    ...(p._count.reviews > 0
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(p.rating).toFixed(1), reviewCount: p._count.reviews } }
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

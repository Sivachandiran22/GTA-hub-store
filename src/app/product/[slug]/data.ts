import { cache } from 'react';
import prisma from '@/lib/db';
import { toPublicProduct } from '@/lib/public-product';
import { galleryImage, productCardSelect, productImage, publicImage, withCardImage } from '@/lib/media';

/**
 * Everything the product page shows, loaded once per request on the server
 * (the layout's metadata and the page share it through React's cache).
 * Pictures come back as short /media URLs, never as stored picture data.
 */
export const getProductPage = cache(async (slug: string) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      gallery: { select: { id: true, imageUrl: true, mediaType: true } },
      tags: { select: { id: true, tagName: true } },
      reviews: { orderBy: { createdAt: 'desc' }, include: { user: { select: { fullName: true } } } },
      _count: { select: { reviews: true } },
    },
  });
  if (!product) return null;

  const related = await prisma.product.findMany({
    where: { isVisible: true, categoryId: product.categoryId, NOT: { id: product.id } },
    orderBy: { createdAt: 'desc' },
    take: 4,
    select: productCardSelect,
  });

  const pub = toPublicProduct(product);
  const view = {
    ...pub,
    thumbnailUrl: publicImage(product.thumbnailUrl, productImage(product)) ?? productImage(product),
    gallery: product.gallery.map((g) => ({ ...g, imageUrl: publicImage(g.imageUrl, galleryImage(g, product.updatedAt)) ?? '' })),
  };

  // plain JSON: dates become strings, as the client view expects
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return JSON.parse(JSON.stringify({ product: view, related: related.map(withCardImage) })) as { product: any; related: any[] };
});

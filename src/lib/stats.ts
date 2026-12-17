import prisma from '@/lib/db';

/**
 * How downloads are counted.
 *
 * A product's public "downloads" number is the number of different customers
 * who have downloaded it at least once. Clicking the link again, a browser
 * retry, or the shop owner's own test downloads do not add to it.
 */

/** Distinct customers (not admins) who downloaded each product at least once. */
export async function uniqueDownloaders(productIds?: string[]): Promise<Map<string, number>> {
  const rows = await prisma.downloadToken.findMany({
    where: {
      downloadsCount: { gt: 0 },
      user: { role: { not: 'ADMIN' } },
      ...(productIds ? { productId: { in: productIds } } : {}),
    },
    select: { productId: true, userId: true },
    distinct: ['productId', 'userId'],
  });
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.productId, (counts.get(r.productId) ?? 0) + 1);
  return counts;
}

/** Total clicks on download links by customers (repeats included), per product. */
export async function totalDownloadClicks(): Promise<Map<string, number>> {
  const rows = await prisma.downloadToken.groupBy({
    by: ['productId'],
    where: { user: { role: { not: 'ADMIN' } } },
    _sum: { downloadsCount: true },
  });
  return new Map(rows.map((r) => [r.productId, r._sum.downloadsCount ?? 0]));
}

/** Recounts one product's public download number from the real download records. */
export async function syncProductDownloads(productId: string): Promise<void> {
  const counts = await uniqueDownloaders([productId]);
  await prisma.product.update({
    where: { id: productId },
    data: { downloadsCount: counts.get(productId) ?? 0 },
  });
}

/** Recounts every product whose stored number is out of date. Returns how many changed. */
export async function syncAllProductDownloads(): Promise<number> {
  const [products, counts] = await Promise.all([
    prisma.product.findMany({ select: { id: true, downloadsCount: true } }),
    uniqueDownloaders(),
  ]);
  const stale = products.filter((p) => p.downloadsCount !== (counts.get(p.id) ?? 0));
  await Promise.all(
    stale.map((p) => prisma.product.update({ where: { id: p.id }, data: { downloadsCount: counts.get(p.id) ?? 0 } }))
  );
  return stale.length;
}

const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|headless|lighthouse|pingdom|uptime|curl|wget|python|axios|node-fetch|vercel/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT_UA.test(userAgent);
}

import { notFound } from 'next/navigation';
import { getProductPage } from './data';
import ProductView from './product-view';

// Each product page is built on its first visit, kept at Vercel's edge, and rebuilt in the background at most once a minute.
export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProductPage(slug);
  if (!data) notFound();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <ProductView slug={slug} initial={data as any} />;
}

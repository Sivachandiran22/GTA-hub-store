import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { getR2Config, makeObjectKey, putPublicObject } from '@/lib/r2';

export const maxDuration = 60;

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

/** Decodes a "data:image/...;base64,..." string, or returns null if it isn't one. */
function decodeDataUrl(value: string | null): { body: Buffer; contentType: string } | null {
  if (!value) return null;
  const match = value.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!match) return null;
  return { contentType: match[1].toLowerCase(), body: Buffer.from(match[2], 'base64') };
}

/**
 * One-off: moves images that were saved inside the database as base64 text
 * into R2 public storage, and replaces them with normal image URLs.
 * Safe to run more than once: rows already holding a URL are skipped.
 */
export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const cfg = getR2Config();
  if (!cfg) {
    return NextResponse.json({ message: 'File storage is not configured. Add the R2_* environment variables in Vercel.' }, { status: 503 });
  }

  const moved = { products: 0, gallery: 0, categories: 0, blogPosts: 0 };
  const failed: string[] = [];

  const upload = async (label: string, dataUrl: string | null) => {
    const decoded = decodeDataUrl(dataUrl);
    if (!decoded) return null;
    try {
      const key = makeObjectKey('images', `${label}.${EXT[decoded.contentType] ?? 'img'}`);
      return await putPublicObject(cfg, key, decoded.body, decoded.contentType);
    } catch (err) {
      console.error(`Image migration failed for ${label}`, err);
      failed.push(label);
      return null;
    }
  };

  const products = await prisma.product.findMany({
    where: { thumbnailUrl: { startsWith: 'data:' } },
    select: { id: true, slug: true, thumbnailUrl: true },
  });
  for (const p of products) {
    const url = await upload(`product-${p.slug}`, p.thumbnailUrl);
    if (url) {
      await prisma.product.update({ where: { id: p.id }, data: { thumbnailUrl: url } });
      moved.products++;
    }
  }

  const gallery = await prisma.productGallery.findMany({
    where: { imageUrl: { startsWith: 'data:' } },
    select: { id: true, imageUrl: true },
  });
  for (const g of gallery) {
    const url = await upload(`gallery-${g.id}`, g.imageUrl);
    if (url) {
      await prisma.productGallery.update({ where: { id: g.id }, data: { imageUrl: url } });
      moved.gallery++;
    }
  }

  const categories = await prisma.category.findMany({
    where: { imageUrl: { startsWith: 'data:' } },
    select: { id: true, slug: true, imageUrl: true },
  });
  for (const c of categories) {
    const url = await upload(`category-${c.slug}`, c.imageUrl);
    if (url) {
      await prisma.category.update({ where: { id: c.id }, data: { imageUrl: url } });
      moved.categories++;
    }
  }

  const posts = await prisma.blogPost.findMany({
    where: { imageUrl: { startsWith: 'data:' } },
    select: { id: true, slug: true, imageUrl: true },
  });
  for (const b of posts) {
    const url = await upload(`blog-${b.slug}`, b.imageUrl);
    if (url) {
      await prisma.blogPost.update({ where: { id: b.id }, data: { imageUrl: url } });
      moved.blogPosts++;
    }
  }

  return NextResponse.json({ message: 'Image migration finished', moved, failed });
}

import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/jwt';
import { toPublicProduct } from '@/lib/public-product';
import { cleanPreviewUrl, galleryImage, productImage, publicImage } from '@/lib/media';
import { ENGINE_IDS, worksOnData } from '@/lib/catalog';
import { cleanYoutubeUrl } from '@/lib/portfolio';
import prisma from '@/lib/db';
import { parseInrInput } from '@/lib/currency';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> | { slug: string } }
) {
  try {
    // Safely await params to support modern Next.js async params
    const resolvedParams = await params;
    const { slug } = resolvedParams;

    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: {
          select: { id: true, name: true, slug: true }
        },
        gallery: {
          select: { id: true, imageUrl: true, mediaType: true }
        },
        tags: {
          select: { id: true, tagName: true }
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { fullName: true }
            }
          }
        }
      }
    });

    if (!product) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }

    const isAdmin = (await requireAdmin(request)) !== null;
    if (isAdmin) {
      return NextResponse.json({ product }, { headers: { 'Cache-Control': 'private, no-store' } });
    }

    // Shoppers get short /media picture URLs instead of the stored picture data.
    const pub = toPublicProduct(product);
    const body = {
      ...pub,
      thumbnailUrl: publicImage(product.thumbnailUrl, productImage(product)),
      gallery: product.gallery.map((g) => ({ ...g, imageUrl: publicImage(g.imageUrl, galleryImage(g, product.updatedAt)) })),
    };
    const cache = request.headers.has('authorization')
      ? 'private, no-store'
      : 'public, max-age=0, s-maxage=30, stale-while-revalidate=600';
    return NextResponse.json({ product: body }, { headers: { 'Cache-Control': cache } });
  } catch (err) {
    console.error('Single product API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> | { slug: string } }
) {
  try {
    const authUser = await requireAdmin(request);
    if (!authUser || authUser.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const { slug } = resolvedParams;

    const product = await prisma.product.findUnique({
      where: { slug }
    });
    if (!product) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }

    // Delete child records to satisfy DB constraints
    await prisma.review.deleteMany({ where: { productId: product.id } });
    await prisma.productGallery.deleteMany({ where: { productId: product.id } });
    await prisma.productTag.deleteMany({ where: { productId: product.id } });
    await prisma.orderItem.deleteMany({ where: { productId: product.id } });
    await prisma.downloadToken.deleteMany({ where: { productId: product.id } });

    await prisma.product.delete({
      where: { slug }
    });

    // show the change on the cached pages straight away instead of after a few minutes
    revalidatePath('/');
    revalidatePath(`/product/${slug}`);

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error('Delete product API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> | { slug: string } }
) {
  try {
    const authUser = await requireAdmin(request);
    if (!authUser || authUser.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const { slug } = resolvedParams;
    const body = await request.json();

    const product = await prisma.product.findUnique({
      where: { slug }
    });
    if (!product) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }

    // Unpack fields we want to update
    const data: any = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.slug !== undefined) data.slug = body.slug;
    if (body.shortDescription !== undefined) data.shortDescription = body.shortDescription;
    if (body.longDescription !== undefined) data.longDescription = body.longDescription;
    if (body.price !== undefined) data.price = parseFloat(body.price);
    if (body.salePrice !== undefined) data.salePrice = body.salePrice ? parseFloat(body.salePrice) : null;
    if (body.priceInr !== undefined) data.priceInr = parseInrInput(body.priceInr);
    if (body.salePriceInr !== undefined) data.salePriceInr = parseInrInput(body.salePriceInr);
    // A rupee sale price only applies while there is a USD sale price.
    if (data.salePrice === null) data.salePriceInr = null;
    if (body.model3dUrl !== undefined) data.model3dUrl = body.model3dUrl || null;
    if (body.categoryId !== undefined) data.categoryId = body.categoryId;
    if (body.thumbnailUrl !== undefined) data.thumbnailUrl = body.thumbnailUrl;
    if (body.previewUrl !== undefined) data.previewUrl = cleanPreviewUrl(body.previewUrl);
    if (body.videoUrl !== undefined) data.videoUrl = cleanYoutubeUrl(body.videoUrl);
    Object.assign(data, worksOnData(body.worksOn));
    if (body.version !== undefined) data.version = body.version;
    if (body.downloadSize !== undefined) data.downloadSize = body.downloadSize;
    if (body.requirements !== undefined) data.requirements = body.requirements;
    if (body.installationGuide !== undefined) data.installationGuide = body.installationGuide;
    if (body.seoTitle !== undefined) data.seoTitle = body.seoTitle ? String(body.seoTitle).slice(0, 120) : null;
    if (body.seoDescription !== undefined) data.seoDescription = body.seoDescription ? String(body.seoDescription).slice(0, 300) : null;
    if (body.isFeatured !== undefined) data.isFeatured = !!body.isFeatured;
    if (body.isTrending !== undefined) data.isTrending = !!body.isTrending;
    if (body.isFree !== undefined) data.isFree = !!body.isFree;
    if (body.isVisible !== undefined) data.isVisible = !!body.isVisible;
    if (body.game !== undefined) data.game = body.game;
    if (Array.isArray(body.engines)) data.engines = body.engines.filter((v: unknown) => typeof v === 'string' && ENGINE_IDS.includes(v as string));
    if (body.zipUrl !== undefined) data.zipUrl = body.zipUrl;

    const willBeFree = data.isFree !== undefined
      ? data.isFree
      : (data.price === 0 || product.isFree);

    if (willBeFree) {
      data.isFree = true;
      data.price = 0;
      data.salePrice = null;
      data.priceInr = null;
      data.salePriceInr = null;
    }

    const updated = await prisma.product.update({
      where: { slug },
      data
    });

    // show the change on the cached pages straight away instead of after a few minutes
    revalidatePath('/');
    revalidatePath(`/product/${slug}`);
    if (updated.slug !== slug) revalidatePath(`/product/${updated.slug}`);

    return NextResponse.json({ message: 'Product updated successfully', product: updated });
  } catch (err) {
    console.error('Patch product API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}


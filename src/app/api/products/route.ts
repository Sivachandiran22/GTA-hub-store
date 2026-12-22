import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/jwt';
import { cleanPreviewUrl, productCardSelect, withCardImage } from '@/lib/media';
import { parseInrInput } from '@/lib/currency';
import { BRAND } from '@/lib/brand';
import { ENGINE_IDS, worksOnData } from '@/lib/catalog';
import { cleanYoutubeUrl } from '@/lib/portfolio';
import prisma from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const minPrice = searchParams.get('minPrice') ? parseFloat(searchParams.get('minPrice')!) : undefined;
    const maxPrice = searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : undefined;
    const sort = searchParams.get('sort') || 'newest';
    const type = searchParams.get('type') || 'all'; // 'all', 'free', 'paid'
    const game = searchParams.get('game');
    
    // Hidden products and download locations are for admins only.
    const isAdmin = (await requireAdmin(request)) !== null;
    const showHidden = isAdmin && searchParams.get('showHidden') === 'true';
    
    // Build where clause
    const where: any = {};
    if (!showHidden) {
      where.isVisible = true;
    }
    
    if (game && game !== 'all') {
      where.game = game;
    }

    const engine = searchParams.get('engine');
    if (engine && ENGINE_IDS.includes(engine)) {
      where.engines = { has: engine };
    }
    
    if (category && category !== 'all') {
      where.category = { slug: category };
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { shortDescription: { contains: search } },
        { longDescription: { contains: search } }
      ];
    }
    
    if (type === 'free') {
      where.isFree = true;
    } else if (type === 'paid') {
      where.isFree = false;
    }
    
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    // Build orderBy clause
    let orderBy: any = { createdAt: 'desc' };
    if (sort === 'popular') {
      orderBy = { downloadsCount: 'desc' };
    } else if (sort === 'price-asc') {
      orderBy = { price: 'asc' };
    } else if (sort === 'price-desc') {
      orderBy = { price: 'desc' };
    } else if (sort === 'rating') {
      orderBy = { rating: 'desc' };
    }

    // Shoppers get card fields only, with a short /media picture URL; admins get the full rows to edit.
    const products = isAdmin
      ? await prisma.product.findMany({
          where,
          orderBy,
          include: {
            category: { select: { name: true, slug: true } },
            tags: { select: { tagName: true } },
          },
        })
      : (await prisma.product.findMany({ where, orderBy, select: productCardSelect })).map(withCardImage);

    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: {
            products: {
              where: {
                isVisible: showHidden ? undefined : true,
                game: (game && game !== 'all') ? game : undefined
              }
            }
          }
        }
      }
    });

    // Public lists are cached at Vercel's edge for a minute, then refreshed in the background.
    const cache = isAdmin || request.headers.has('authorization')
      ? 'private, no-store'
      : 'public, max-age=0, s-maxage=60, stale-while-revalidate=600';
    return NextResponse.json({ products, categories }, { headers: { 'Cache-Control': cache } });
  } catch (err) {
    console.error('Products API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  // Admin create product
  try {
    const authPayload = await requireAdmin(request);
    if (!authPayload || authPayload.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      slug,
      shortDescription,
      longDescription,
      price,
      salePrice,
      priceInr,
      salePriceInr,
      model3dUrl,
      categoryId,
      thumbnailUrl,
      previewUrl,
      version,
      downloadSize,
      requirements,
      installationGuide,
      isFeatured,
      isFree,
      zipUrl,
      game,
      engines,
      isVisible
    } = body;

    if (!title || !slug || !shortDescription || !longDescription || price === undefined || !categoryId || !thumbnailUrl || !zipUrl) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const existingProduct = await prisma.product.findUnique({
      where: { slug }
    });
    if (existingProduct) {
      return NextResponse.json({ message: 'A product with this URL slug already exists.' }, { status: 400 });
    }

    const parsedPrice = parseFloat(price);
    const itemIsFree = !!isFree || parsedPrice === 0;
    const finalPrice = itemIsFree ? 0 : parsedPrice;
    const finalSalePrice = itemIsFree ? null : (salePrice ? parseFloat(salePrice) : null);

    const product = await prisma.product.create({
      data: {
        title,
        slug,
        shortDescription,
        longDescription,
        price: finalPrice,
        salePrice: finalSalePrice,
        priceInr: itemIsFree ? null : parseInrInput(priceInr),
        salePriceInr: itemIsFree || finalSalePrice === null ? null : parseInrInput(salePriceInr),
        model3dUrl: model3dUrl || null,
        categoryId,
        thumbnailUrl,
        previewUrl: cleanPreviewUrl(previewUrl),
        videoUrl: cleanYoutubeUrl(body.videoUrl),
        ...worksOnData(body.worksOn),
        version: version || '1.0.0',
        downloadSize: downloadSize || '0 MB',
        requirements,
        installationGuide,
        isFeatured: !!isFeatured,
        isFree: itemIsFree,
        isVisible: isVisible !== undefined ? !!isVisible : true,
        game: game || "GTA5",
        engines: cleanEngines(engines),
        zipUrl,
        seoTitle: `${title} - ${BRAND.name}`,
        seoDescription: shortDescription,
      },
    });

    // show the change on the cached pages straight away instead of after a few minutes
    revalidatePath('/');
    revalidatePath(`/product/${product.slug}`);

    return NextResponse.json({ message: 'Product created successfully', product }, { status: 201 });
  } catch (err) {
    console.error('Create product API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

/** Keeps only known engine IDs from the admin form. */
function cleanEngines(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && ENGINE_IDS.includes(v)) : [];
}

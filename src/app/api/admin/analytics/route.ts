import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { syncAllProductDownloads, totalDownloadClicks, uniqueDownloaders } from '@/lib/stats';

export async function GET(request: Request) {
  try {
    const authPayload = await requireAdmin(request);
    if (!authPayload) {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    // Keep the public download numbers honest (one per customer, admin tests excluded).
    await syncAllProductDownloads();

    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      completed,
      totalCustomers,
      totalProducts,
      recentOrders,
      products,
      buyers,
      clicks,
      viewsToday,
      views7,
      views30,
      visitors7,
      productViews,
    ] = await Promise.all([
      prisma.order.aggregate({ where: { status: 'COMPLETED' }, _sum: { netAmount: true }, _count: { id: true } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.order.findMany({
        where: { status: { not: 'AWAITING_PAYMENT' } },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          user: { select: { fullName: true, email: true } },
          orderItems: { include: { product: { select: { title: true } } } },
        },
      }),
      prisma.product.findMany({
        select: { id: true, slug: true, title: true, price: true, category: { select: { name: true } } },
      }),
      uniqueDownloaders(),
      totalDownloadClicks(),
      prisma.visitorLog.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.visitorLog.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.visitorLog.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.visitorLog.groupBy({ by: ['ipHash'], where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.visitorLog.groupBy({
        by: ['path'],
        where: { path: { startsWith: '/product/' } },
        _count: { path: true },
      }),
    ]);

    const viewsBySlug = new Map(productViews.map((v) => [v.path.replace('/product/', ''), v._count.path]));

    const productStats = products
      .map((p) => {
        const views = viewsBySlug.get(p.slug) ?? 0;
        const customers = buyers.get(p.id) ?? 0;
        return {
          id: p.id,
          title: p.title,
          price: p.price,
          category: p.category.name,
          views,
          customers,
          downloads: clicks.get(p.id) ?? 0,
        };
      })
      .sort((a, b) => b.customers - a.customers || b.views - a.views)
      .slice(0, 8);

    return NextResponse.json({
      summary: {
        totalOrders: completed._count.id,
        totalRevenue: Math.round((completed._sum.netAmount ?? 0) * 100) / 100,
        totalCustomers,
        totalProducts,
        viewsToday,
        views7,
        views30,
        visitors7: visitors7.length,
      },
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.user.fullName,
        customerEmail: o.user.email,
        amount: o.netAmount,
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentIntentId: o.paymentIntentId,
        rejectionReason: o.rejectionReason,
        date: o.createdAt,
        items: o.orderItems.map((item) => item.product.title),
      })),
      topProducts: productStats,
    });
  } catch (err) {
    console.error('Admin Analytics API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

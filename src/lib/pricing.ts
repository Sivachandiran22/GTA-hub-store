import prisma from '@/lib/db';
import { BRAND } from '@/lib/brand';
import { itemPriceInr } from '@/lib/currency';

// No tax is added: shop prices are the final price. If the store registers for GST, set the rate here
// and in CartContext (and show the GSTIN on invoices).
export const TAX_RATE = 0;

export const itemPrice = (p: { isFree: boolean; price: number; salePrice: number | null }) =>
  p.isFree || p.price === 0 ? 0 : p.salePrice !== null ? p.salePrice : p.price;

/** Prices a cart on the server, so the amount charged never comes from the browser. */
export async function priceCart(productIdList: unknown, couponCode: unknown, inrRate?: number) {
  if (!Array.isArray(productIdList) || productIdList.length === 0 || !productIdList.every((id) => typeof id === 'string')) {
    return { error: 'No products in order', status: 400 } as const;
  }
  const products = await prisma.product.findMany({ where: { id: { in: productIdList as string[] } } });
  if (products.length === 0) return { error: 'Products not found', status: 404 } as const;

  const subtotal = products.reduce((sum, p) => sum + itemPrice(p), 0);

  let discountAmount = 0;
  let discountPct = 0;
  if (typeof couponCode === 'string' && couponCode.trim()) {
    const coupon = await prisma.coupon.findUnique({ where: { code: couponCode.trim().toUpperCase() } });
    if (coupon && coupon.active && (!coupon.expiresAt || new Date() < coupon.expiresAt)) {
      discountPct = coupon.discountPercentage;
      discountAmount = (subtotal * discountPct) / 100;
    }
  }

  const netBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = netBase > 0 ? netBase * TAX_RATE : 0;
  // Round to cents so every provider charges exactly the stored amount.
  const totalAmount = Math.round((netBase + taxAmount) * 100) / 100;

  // Rupee total for Razorpay: uses the admin's INR prices where set (rupees, 2 decimals).
  let totalInr: number | null = null;
  if (inrRate) {
    const subtotalInr = products.reduce((sum, p) => sum + itemPriceInr(p, inrRate), 0);
    const netInr = Math.max(0, subtotalInr - (subtotalInr * discountPct) / 100);
    totalInr = Math.round(netInr * (1 + TAX_RATE) * 100) / 100;
  }

  return { products, subtotal, discountAmount, taxAmount, totalAmount, totalInr };
}

export function newOrderNumber() {
  return `${BRAND.orderPrefix}-${Math.floor(100000 + Math.random() * 900000)}-${Math.random()
    .toString(36)
    .substring(2, 5)
    .toUpperCase()}`;
}

'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useCurrency } from '@/context/CurrencyContext';
import { itemPriceInr } from '@/lib/currency';

export interface Product {
  id: string;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  /** The admin's own rupee prices; when empty, INR is converted from USD. */
  priceInr?: number | null;
  salePriceInr?: number | null;
  thumbnailUrl: string;
  /** Animated GIF/WebP shown on hover. */
  previewUrl?: string | null;
  category: { name: string; slug: string };
  downloadSize?: string;
  version?: string;
  game?: string;
  engines?: string[];
  model3dUrl?: string | null;
  isFree?: boolean;
}

interface CartItem {
  product: Product;
}

interface Coupon {
  code: string;
  discountPercentage: number;
}

interface CartContextType {
  cart: CartItem[];
  coupon: Coupon | null;
  couponError: string | null;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  isInCart: (productId: string) => boolean;
  cartCount: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  /** The same amounts in rupees, using the admin's INR prices where set (what Razorpay charges). */
  subtotalInr: number;
  discountInr: number;
  totalInr: number;
  /** True once the saved cart has been read from this browser. */
  isLoaded: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { inrRate } = useCurrency();

  // Load cart from localStorage
  useEffect(() => {
    const storedCart = localStorage.getItem('gta_hub_cart');
    if (storedCart) {
      try {
        const parsed = JSON.parse(storedCart);
        const sanitized = Array.isArray(parsed)
          ? parsed.map((item: any) => {
              if (item?.product) {
                const isFreeProduct = item.product.isFree || item.product.price === 0;
                return {
                  ...item,
                  product: {
                    ...item.product,
                    price: isFreeProduct ? 0 : item.product.price,
                    salePrice: isFreeProduct ? null : item.product.salePrice,
                    isFree: isFreeProduct || false,
                    // carts saved before /media held the whole picture as text
                    thumbnailUrl:
                      typeof item.product.thumbnailUrl === 'string' && item.product.thumbnailUrl.startsWith('data:')
                        ? `/media/product/${item.product.id}`
                        : item.product.thumbnailUrl,
                  },
                };
              }
              return item;
            })
          : [];
        setCart(sanitized);
      } catch (e) {
        console.error('Failed to parse cart data', e);
      }
    }
    const storedCoupon = localStorage.getItem('gta_hub_coupon');
    if (storedCoupon) {
      try {
        setCoupon(JSON.parse(storedCoupon));
      } catch (e) {
        console.error('Failed to parse coupon data', e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save cart to localStorage
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('gta_hub_cart', JSON.stringify(cart));
    }
  }, [cart, isLoaded]);

  // Save coupon to localStorage
  useEffect(() => {
    if (isLoaded) {
      if (coupon) {
        localStorage.setItem('gta_hub_coupon', JSON.stringify(coupon));
      } else {
        localStorage.removeItem('gta_hub_coupon');
      }
    }
  }, [coupon, isLoaded]);

  const addToCart = (product: Product) => {
    if (!isInCart(product.id)) {
      const isFreeProduct = product.isFree || product.price === 0;
      const normalizedProduct: Product = {
        ...product,
        price: isFreeProduct ? 0 : product.price,
        salePrice: isFreeProduct ? null : product.salePrice,
        isFree: isFreeProduct || false,
      };
      setCart((prev) => [...prev, { product: normalizedProduct }]);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCoupon(null);
  };

  const isInCart = (productId: string) => {
    return cart.some((item) => item.product.id === productId);
  };

  const applyCoupon = async (code: string): Promise<boolean> => {
    setCouponError(null);
    try {
      const res = await fetch(`/api/coupons/validate?code=${code}`);
      const data = await res.json();
      if (res.ok && data.valid) {
        setCoupon({
          code: data.code,
          discountPercentage: data.discountPercentage,
        });
        return true;
      } else {
        setCouponError(data.message || 'Invalid coupon code');
        return false;
      }
    } catch (err) {
      setCouponError('Error validating coupon');
      return false;
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponError(null);
  };

  const cartCount = cart.length;

  const subtotal = cart.reduce((sum, item) => {
    const isFreeItem = item.product.isFree || item.product.price === 0;
    const price = isFreeItem
      ? 0
      : item.product.salePrice !== null && item.product.salePrice !== undefined
      ? item.product.salePrice
      : item.product.price;
    return sum + price;
  }, 0);

  const discountAmount = coupon ? (subtotal * coupon.discountPercentage) / 100 : 0;
  const taxAmount = 0; // no tax is added; see TAX_RATE in src/lib/pricing.ts
  const total = subtotal - discountAmount + taxAmount;

  const subtotalInr = cart.reduce((sum, item) => sum + itemPriceInr(item.product, inrRate), 0);
  const discountInr = coupon ? (subtotalInr * coupon.discountPercentage) / 100 : 0;
  const totalInr = Math.round((subtotalInr - discountInr) * 100) / 100;

  return (
    <CartContext.Provider
      value={{
        isLoaded,
        cart,
        coupon,
        couponError,
        applyCoupon,
        removeCoupon,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        cartCount,
        subtotal,
        discountAmount,
        taxAmount,
        total,
        subtotalInr,
        discountInr,
        totalInr,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

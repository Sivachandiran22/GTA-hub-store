import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import ShopContent from './shop-content';

export const metadata: Metadata = {
  title: 'Shop GTA V mods, FiveM props and 3D assets',
  description:
    'Browse every Buffy Mods product: GTA V and FiveM props, peds and maps, and game-ready 3D models for Blender, Unity and Unreal. Prices in your own currency, instant download.',
  alternates: { canonical: '/shop' },
};

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="wrap min-h-[60svh] pt-16 text-muted">Loading the shop</div>}>
      <ShopContent />
    </Suspense>
  );
}

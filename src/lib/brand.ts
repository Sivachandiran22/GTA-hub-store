/**
 * Single source of truth for the brand. Change the name, emails or payment IDs
 * here and every page picks it up.
 */
export const BRAND = {
  name: 'Buffy Mods',
  short: 'Buffy',
  suffix: 'Mods',
  domain: 'buffymods.com',
  tagline: 'Game mods, 3D assets & custom builds',
  description:
    'Buffy Mods — premium GTA V & FiveM mods, mods for other games, ready-to-use 3D assets for Blender, Unity and Unreal, and made-to-order custom builds.',
  // Until buffymods.com is connected, fall back to the Vercel production address.
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://buffymods.com'),
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'vasigaming2k23@gmail.com',
  upiId: 'vasigaming@upi',
  orderPrefix: 'BFY',
} as const;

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
  // Switch to https://buffymods.com once the domain is bought.
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://buffymods.vercel.app',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'vasigaming2k23@gmail.com',
  upiId: 'vasigaming@upi',
  orderPrefix: 'BFY',
  // The registered business behind the brand (GST: proprietorship). Shown on the site for payment-provider checks.
  operator: 'Rajeshwari Store',
  proprietor: 'Veerakesari Siva Chandiran',
  location: 'Neyveli, Tamil Nadu, India',
} as const;

/** The main action: the same words in the nav, the hero and the footer, and nowhere else as a filled button. */
export const MAIN_ACTION = { label: 'Browse the shop', href: '/shop' } as const;

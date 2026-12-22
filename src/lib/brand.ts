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
  // The shop's own address (www is the main one; buffymods.com redirects to it).
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://www.buffymods.com',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'buffymods@gmail.com',
  youtubeUrl: 'https://www.youtube.com/@buffymods',
  upiId: 'vasigaming@upi',
  orderPrefix: 'BFY',
} as const;

/** The main action: the same words in the nav, the hero and the footer, and nowhere else as a filled button. */
export const MAIN_ACTION = { label: 'Browse the shop', href: '/shop' } as const;

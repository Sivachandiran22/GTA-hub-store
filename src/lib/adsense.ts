/**
 * Google AdSense publisher ID, e.g. "ca-pub-1234567890123456".
 * Set NEXT_PUBLIC_ADSENSE_CLIENT in Vercel to switch on the AdSense code,
 * the site verification tag and /ads.txt. Empty means no ads anywhere.
 */
export function adsenseClient(): string | null {
  const raw = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').trim();
  return /^ca-pub-\d{10,20}$/.test(raw) ? raw : null;
}

/** Pages where no advert may appear (sign-in, payment, account and admin screens). */
export const NO_ADS_PATHS = ['/admin', '/checkout', '/cart', '/login', '/register', '/dashboard'];

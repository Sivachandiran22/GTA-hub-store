/** Shared class strings for the restyled pages, so every form and panel looks the same. */
export const field =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none';
export const area =
  'min-h-[120px] w-full rounded-xl border border-line bg-surface px-4 py-3 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none';
export const panel = 'rounded-2xl border border-line bg-surface p-6 sm:p-8';
export const label = 't-label mb-2 block text-muted';

/** Where to go after signing in: the page in ?redirect= when it is one of ours, else the account page. */
export function afterSignIn(fallback = '/dashboard') {
  if (typeof window === 'undefined') return fallback;
  const to = new URLSearchParams(window.location.search).get('redirect');
  return to && to.startsWith('/') && !to.startsWith('//') && !to.startsWith('/\\') ? to : fallback;
}

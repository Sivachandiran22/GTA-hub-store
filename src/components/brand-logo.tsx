import { BRAND } from '@/lib/brand';

/** Square "B" mark used as the logo icon and favicon. */
export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a594ff" />
          <stop offset="1" stopColor="#6d4cff" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#bm-g)" />
      <path
        d="M21 15h14.5c6.6 0 10.5 3.4 10.5 8.6 0 3.4-1.8 5.9-4.7 7 3.9 1 6.2 3.9 6.2 7.9 0 6-4.5 9.5-11.6 9.5H21V15Zm8.4 13.4h5c2.4 0 3.8-1.2 3.8-3.2s-1.4-3.1-3.8-3.1h-5v6.3Zm0 13.1h5.8c2.7 0 4.2-1.3 4.2-3.5s-1.5-3.4-4.2-3.4h-5.8v6.9Z"
        fill="#0b0a10"
      />
      <circle cx="50" cy="14" r="5" fill="#ffb020" />
    </svg>
  );
}

/** Full logo: mark + "BUFFY mods" wordmark. */
export default function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const mark = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const text = size === 'sm' ? 'text-lg' : 'text-xl';
  return (
    <span className="inline-flex items-center space-x-2">
      <BrandMark className={`${mark} transition-transform duration-300 group-hover:rotate-6`} />
      <span className={`font-display ${text} font-black tracking-wider uppercase text-white`}>
        {BRAND.short.toUpperCase()}
        <span className="text-xs ml-1 px-1.5 py-0.5 bg-brand-orange text-black rounded font-sans tracking-normal lowercase font-bold align-middle">
          {BRAND.suffix.toLowerCase()}
        </span>
      </span>
    </span>
  );
}

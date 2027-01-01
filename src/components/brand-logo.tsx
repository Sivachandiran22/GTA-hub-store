import { BRAND } from '@/lib/brand';

/** The arc mark: an arch, read as a doorway into a world. Off-white on dark, crimson nowhere. */
export function BrandMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M2.5 21.5V12a9.5 9.5 0 0 1 19 0v9.5h-6V12a3.5 3.5 0 0 0-7 0v9.5z" />
    </svg>
  );
}

/** The logo: the arc and the name at 20px in the display face. */
export default function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <BrandMark className={size === 'sm' ? 'h-5 w-5' : 'h-6 w-6'} />
      <span style={{ fontFamily: "var(--font-archivo)", fontStretch: "110%", fontWeight: 600, letterSpacing: "-0.025em" }} className={`whitespace-nowrap ${size === 'sm' ? 'text-lg' : 'text-xl'} leading-none`}>{BRAND.name}</span>
    </span>
  );
}

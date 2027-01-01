'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import ProductCard from '@/components/product-card';

/** A row of mods that steps along by itself. It rests under the pointer, on focus, off screen, when paused and under reduced motion. */
export default function ProductRail({ products }: { products: any[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const resting = useRef(false);
  const [paused, setPaused] = useState(false);

  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const width = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0');
    const end = el.scrollWidth - el.clientWidth - 4;
    if (dir === 1 && el.scrollLeft >= end) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir === -1 && el.scrollLeft <= 4) el.scrollTo({ left: end + 4, behavior: 'smooth' });
    else el.scrollBy({ left: dir * width, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = rail.current;
    if (!el || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let visible = false;
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 });
    seen.observe(el);
    const t = setInterval(() => { if (visible && !resting.current && !document.hidden) step(1); }, 3200);
    return () => { clearInterval(t); seen.disconnect(); };
  }, [paused]);

  const btn =
    'inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-ground text-ink transition-colors hover:border-accent hover:text-accent';

  return (
    <div
      onPointerEnter={() => { resting.current = true; }}
      onPointerLeave={() => { resting.current = false; }}
      onFocus={() => { resting.current = true; }}
      onBlur={() => { resting.current = false; }}
    >
      <ul ref={rail} className="rail" aria-label="Trending mods">
        {products.map((p, i) => (
          <li key={p.id}>
            <ProductCard product={p} eager={i < 5} />
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" className={btn} onClick={() => step(-1)} aria-label="Earlier mods"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" className={btn} onClick={() => setPaused((v) => !v)} aria-label={paused ? 'Start the sliding row' : 'Pause the sliding row'}>
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
        <button type="button" className={btn} onClick={() => step(1)} aria-label="More mods"><ChevronRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
}

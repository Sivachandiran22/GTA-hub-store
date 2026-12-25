'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider, useCart } from '@/context/CartContext';
import { CurrencyProvider, useCurrency } from '@/context/CurrencyContext';
import { CURRENCIES } from '@/lib/currency';
import BrandLogo from '@/components/brand-logo';
import { BRAND, MAIN_ACTION } from '@/lib/brand';
import { signInHref } from '@/lib/ui';
import Script from 'next/script';
import { adsenseClient, NO_ADS_PATHS } from '@/lib/adsense';
import { ShoppingBag, User, Search, LogOut, Menu, X, Shield, Check } from 'lucide-react';

const NAV_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'GTA V mods', href: '/shop?game=GTA5' },
  { name: '3D assets', href: '/shop?game=3D_MODEL' },
  { name: 'Tamil Nadu', href: '/tamil-nadu' },
  { name: 'Custom orders', href: '/custom-orders' },
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Support', href: '/contact' },
];

const iconBtn =
  'inline-flex h-11 w-11 items-center justify-center rounded-full text-ink/80 hover:text-ink hover:bg-white/5 transition-colors';

function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const { cartCount, isLoaded } = useCart();
  const { currency, setCurrency } = useCurrency();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); setAccountOpen(false); }, [pathname, searchParams]);
  // the account menu closes on a click anywhere else
  useEffect(() => {
    if (!accountOpen) return;
    const onDown = (e: MouseEvent) => { if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [accountOpen]);

  // Escape closes the menu and the search; the page behind the open menu does not scroll.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenuOpen(false); setSearchOpen(false); setAccountOpen(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  // A short note under the header each time something goes into the cart.
  const [added, setAdded] = useState(false);
  const lastCount = useRef<number | null>(null);
  useEffect(() => {
    if (!isLoaded) return;
    const before = lastCount.current;
    lastCount.current = cartCount;
    if (before !== null && cartCount > before && pathname !== '/cart') {
      setAdded(true);
      const t = setTimeout(() => setAdded(false), 4000);
      return () => clearTimeout(t);
    }
  }, [cartCount, isLoaded, pathname]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) router.push(`/shop?search=${encodeURIComponent(query.trim())}`);
  };

  const isActive = (href: string) => {
    const [path, qs] = href.split('?');
    if (!qs) return pathname === path;
    return pathname === path && searchParams.get('game') === new URLSearchParams(qs).get('game');
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-ground border-b border-line">
      <div className="wrap grid h-[var(--nav)] grid-cols-[auto_1fr_auto] items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label={`${BRAND.name} home`} className="justify-self-start">
          <BrandLogo />
        </Link>

        <nav aria-label="Main" className="hidden lg:flex items-center 2xl:gap-1">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? 'page' : undefined}
              className={`relative whitespace-nowrap px-2 py-2 text-[15px] transition-colors 2xl:px-3 ${
                l.href === '/' ? 'hidden' : '' // the logo also goes home
              } ${
                isActive(l.href) ? 'text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {l.name}
              {isActive(l.href) && <span className="absolute inset-x-2 2xl:inset-x-3 -bottom-px h-px bg-ink" />}
            </Link>
          ))}
        </nav>

        <div className="col-start-3 flex items-center justify-self-end gap-1">
          <button onClick={() => setSearchOpen((v) => !v)} className={iconBtn} aria-label="Search the shop" aria-expanded={searchOpen}>
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Show prices in"
            className="hidden xl:block h-11 rounded-full bg-transparent px-2 text-[15px] text-muted hover:text-ink focus:text-ink cursor-pointer"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code} className="bg-surface text-ink">{c.code}</option>
            ))}
          </select>

          <Link href="/cart" className={`${iconBtn} relative`} aria-label={`Cart, ${cartCount} items`}>
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-medium leading-none text-ground">
                {cartCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link href="/admin" className={`${iconBtn} hidden sm:inline-flex`} aria-label="Admin" title="Admin">
                  <Shield className="h-5 w-5" />
                </Link>
              )}
              <div ref={accountRef} className="relative hidden sm:block">
                <button
                  onClick={() => setAccountOpen((v) => !v)}
                  className={iconBtn}
                  aria-label="Your account"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  title={user?.fullName}
                >
                  <User className="h-5 w-5" />
                </button>
                {accountOpen && (
                  <div role="menu" className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface py-2 shadow-[0_12px_40px_rgb(0_0_0/0.5)]">
                    <div className="border-b border-line px-4 pb-3 pt-1">
                      <p className="truncate text-ink">{user?.fullName || 'Your account'}</p>
                      {user?.email && <p className="truncate text-[14px] text-muted">{user.email}</p>}
                    </div>
                    <Link role="menuitem" href="/dashboard" className="flex h-11 items-center gap-3 px-4 text-ink hover:bg-white/5">
                      <User className="h-4 w-4 text-muted" aria-hidden="true" /> Your orders and downloads
                    </Link>
                    {isAdmin && (
                      <Link role="menuitem" href="/admin" className="flex h-11 items-center gap-3 px-4 text-ink hover:bg-white/5">
                        <Shield className="h-4 w-4 text-muted" aria-hidden="true" /> Admin
                      </Link>
                    )}
                    <button role="menuitem" onClick={() => { setAccountOpen(false); logout(); }} className="flex h-11 w-full items-center gap-3 border-t border-line px-4 text-left text-ink hover:bg-white/5">
                      <LogOut className="h-4 w-4 text-muted" aria-hidden="true" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link href={signInHref(pathname)} className="hidden sm:inline-flex h-11 items-center whitespace-nowrap px-3 text-[15px] text-muted hover:text-ink">
              Sign in
            </Link>
          )}

          <Link href={MAIN_ACTION.href} className="btn btn--primary hidden xl:inline-flex ml-2">
            {MAIN_ACTION.label}
          </Link>

          <button onClick={() => setMenuOpen((v) => !v)} className={`${iconBtn} lg:hidden`} aria-label="Menu" aria-expanded={menuOpen}>
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {added && (
        <div role="status" className="absolute inset-x-0 top-full">
          <div className="wrap flex justify-end">
            <div className="mt-3 flex w-full items-center justify-between gap-6 rounded-2xl border border-line bg-surface px-5 py-3 shadow-[0_12px_40px_rgb(0_0_0/0.5)] sm:w-auto">
              <span className="flex items-center gap-2 text-ink"><Check className="h-4 w-4 text-accent" aria-hidden="true" /> Added to your cart</span>
              <Link href="/cart" className="link whitespace-nowrap">View cart ({cartCount})</Link>
            </div>
          </div>
        </div>
      )}

      {searchOpen && (
        <div className="border-t border-line bg-ground">
          <form onSubmit={submitSearch} className="wrap flex items-center gap-3 py-4" role="search">
            <Search className="h-5 w-5 text-muted" aria-hidden="true" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search mods, props and 3D assets"
              aria-label="Search the shop"
              className="h-11 flex-1 bg-transparent text-lg text-ink placeholder:text-muted focus:outline-none"
            />
            <button type="submit" className="btn btn--secondary">Search</button>
          </form>
        </div>
      )}

      {menuOpen && (
        <div className="lg:hidden border-t border-line bg-ground h-[calc(100svh-var(--nav))] overflow-y-auto">
          <nav aria-label="Main" className="wrap flex flex-col py-6">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="display py-3 text-[28px] text-ink border-b border-line">
                {l.name}
              </Link>
            ))}
          </nav>
          <div className="wrap flex flex-col gap-3 pb-8">
            <label className="flex items-center justify-between py-2 text-muted">
              <span>Show prices in</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="h-11 rounded-full bg-surface px-4 text-ink"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </label>
            {isAuthenticated ? (
              <>
                {isAdmin && <Link href="/admin" className="btn btn--secondary">Admin</Link>}
                <Link href="/dashboard" className="btn btn--secondary">Your account</Link>
                <button onClick={logout} className="btn btn--secondary">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link href={signInHref(pathname)} className="btn btn--secondary">Sign in</Link>
                <Link href={signInHref(pathname, '/register')} className="btn btn--secondary">Create an account</Link>
              </>
            )}
            <Link href={MAIN_ACTION.href} className="btn btn--primary">{MAIN_ACTION.label}</Link>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const year = new Date().getFullYear();
  const cols = [
    {
      title: 'Shop',
      links: [
        { name: 'All products', href: '/shop' },
        { name: 'GTA V and FiveM', href: '/shop?game=GTA5' },
        { name: '3D assets', href: '/shop?game=3D_MODEL' },
        { name: 'Free downloads', href: '/shop?type=free' },
      ],
    },
    {
      title: 'Studio',
      links: [
        { name: 'Custom orders', href: '/custom-orders' },
        { name: '3D services', href: '/3d-services' },
        { name: 'Portfolio', href: '/portfolio' },
        { name: 'Install guides', href: '/blog' },
      ],
    },
    {
      title: 'Help',
      links: [
        { name: 'About us', href: '/about' },
        { name: 'Contact', href: '/contact' },
        { name: 'Your account', href: '/dashboard' },
        { name: 'Questions', href: '/#faq' },
        { name: 'Privacy', href: '/privacy' },
        { name: 'Terms', href: '/terms' },
        { name: 'Disclaimer', href: '/disclaimer' },
      ],
    },
  ];

  return (
    <footer id="contact" className="border-t border-line bg-ground">
      <div className="wrap pt-24 pb-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="display t-h2 text-ink max-w-[14ch]">Mods and models, made to be used.</p>
            <Link href={MAIN_ACTION.href} className="btn btn--primary mt-8">{MAIN_ACTION.label}</Link>
            <p className="mt-6"><a href={`mailto:${BRAND.supportEmail}`} className="link text-lg">{BRAND.supportEmail}</a></p>
            <p className="mt-3"><a href={BRAND.youtubeUrl} target="_blank" rel="noopener noreferrer" className="link text-lg">Watch on YouTube</a></p>
          </div>
          {cols.map((c) => (
            <div key={c.title} className="lg:col-span-2 lg:col-start-auto">
              <p className="t-label text-muted mb-4">{c.title}</p>
              <ul className="space-y-3">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-ink/90 hover:text-ink">{l.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* the close: the name set wide across the container */}
        <p
          aria-hidden="true"
          className="display mt-24 select-none text-ink leading-[0.85] whitespace-nowrap"
          style={{ fontSize: 'clamp(64px, 15.2vw, 212px)', fontStretch: '125%', letterSpacing: '-0.045em' }}
        >
          {BRAND.name}
        </p>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-[15px] text-muted md:flex-row md:justify-between">
          <p>© {year} {BRAND.name}</p>
          <p className="max-w-[60ch] md:text-right">
            Independent creator. Not affiliated with Rockstar Games, Take-Two Interactive or Cfx.re. Every asset is our own work.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/api') || pathname.startsWith('/admin')) return;
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname }),
    }).catch(() => {});
  }, [pathname]);

  // Google AdSense: loaded once the publisher ID is set, never on sign-in, payment, account or admin pages.
  const adClient = adsenseClient();
  const adsAllowed = !!adClient && !!pathname && !NO_ADS_PATHS.some((p) => pathname.startsWith(p));

  return (
    <AuthProvider>
      {adsAllowed && (
        <Script
          id="adsense"
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`}
        />
      )}
      <CurrencyProvider>
        <CartProvider>
          <div className="flex min-h-screen flex-col bg-ground text-ink">
            <React.Suspense fallback={<div className="fixed inset-x-0 top-0 z-50 h-[var(--nav)] border-b border-line bg-ground" />}>
              <Navigation />
            </React.Suspense>
            <main className="flex-grow pt-[var(--nav)]">{children}</main>
            <Footer />
          </div>
        </CartProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}

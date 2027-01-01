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
import YoutubeIcon from '@/components/youtube-icon';
import { ShoppingBag, User, Search, LogOut, Menu, X, Shield, Check, House, LayoutGrid, Mail, Wrench } from 'lucide-react';

const NAV_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'All mods', href: '/shop' },
  { name: 'Peds', href: '/shop?category=peds' },
  { name: 'Props', href: '/shop?category=props' },
  { name: 'Vehicles', href: '/shop?category=vehicles' },
  { name: 'MLO', href: '/shop?category=mlo' },
  { name: 'Maps', href: '/shop?category=maps' },
  { name: '3D assets', href: '/shop?game=3D_MODEL' },
  { name: 'Free mods', href: '/shop?type=free' },
];

const TOP_LINKS = [
  { name: 'Contact', href: '/contact' },
  { name: 'About', href: '/about' },
  { name: 'How to install', href: '/blog' },
  { name: 'Custom orders', href: '/custom-orders' },
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Tamil Nadu', href: '/tamil-nadu' },
  { name: 'Terms', href: '/terms' },
];

const iconBtn =
  'inline-flex h-11 w-11 items-center justify-center rounded-full text-ink/80 hover:text-ink hover:bg-raised transition-colors';

function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const { cartCount, isLoaded, total, totalInr } = useCart();
  const { currency, setCurrency, format, formatInr } = useCurrency();
  const cartTotal = currency === 'INR' ? formatInr(totalInr) : format(total);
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
    if (pathname !== path) return false;
    const want = new URLSearchParams(qs);
    // "All mods" is the shop with no category, game or price picked
    return ['category', 'game', 'type'].every((k) => {
      const now = searchParams.get(k);
      return (now === 'all' ? null : now) === want.get(k);
    });
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-ground shadow-[0_2px_10px_rgb(15_23_42/0.1)]">
      <div className="top-bar hidden xl:block">
        <div className="wrap flex h-full items-center justify-between gap-6">
          <form onSubmit={submitSearch} role="search" className="flex h-7 w-60 overflow-hidden rounded bg-white">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for mods"
              aria-label="Search the shop"
              className="min-w-0 flex-1 bg-white px-3 text-[14px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
            />
            <button type="submit" aria-label="Search" className="inline-flex w-9 cursor-pointer items-center justify-center bg-[#0f172a] text-white"><Search className="h-4 w-4" /></button>
          </form>
          <div className="flex items-center">
            <nav aria-label="Help and company" className="flex items-center">
              {TOP_LINKS.map((l) => <Link key={l.href} href={l.href}>{l.name}</Link>)}
            </nav>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              aria-label="Show prices in"
              className="ml-2 h-7 cursor-pointer rounded bg-white/15 px-1.5 text-[14px] text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-white text-slate-900">{c.code}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="wrap grid h-[var(--row)] grid-cols-[1fr_auto_1fr] items-center gap-3 xl:grid-cols-[auto_1fr_auto] xl:gap-6">
        <div className="flex items-center xl:hidden">
          <button onClick={() => { setMenuOpen((v) => !v); setSearchOpen(false); }} className={`${iconBtn} -ml-2`} aria-label="Menu" aria-expanded={menuOpen}>
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <button onClick={() => { setSearchOpen((v) => !v); setMenuOpen(false); }} className={iconBtn} aria-label="Search the shop" aria-expanded={searchOpen}>
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
        </div>

        <Link href="/" aria-label={`${BRAND.name} home`}>
          <BrandLogo />
        </Link>

        <nav aria-label="Main" className="hidden xl:flex items-center justify-center">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? 'page' : undefined} className="nav-link">
              {l.name}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-1">
          <Link href="/cart" className="relative inline-flex h-11 min-w-11 items-center justify-center gap-2 px-2 text-ink hover:text-accent" aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
            <span className="nav-link hidden !p-0 xl:inline-flex" aria-hidden="true">Cart / {cartTotal}</span>
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute right-0 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-medium leading-none text-on-accent">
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
                  <div role="menu" className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface py-2 shadow-[0_12px_40px_rgb(15_23_42/0.18)]">
                    <div className="border-b border-line px-4 pb-3 pt-1">
                      <p className="truncate text-ink">{user?.fullName || 'Your account'}</p>
                      {user?.email && <p className="truncate text-[14px] text-muted">{user.email}</p>}
                    </div>
                    <Link role="menuitem" href="/dashboard" className="flex h-11 items-center gap-3 px-4 text-ink hover:bg-raised">
                      <User className="h-4 w-4 text-muted" aria-hidden="true" /> Your orders and downloads
                    </Link>
                    {isAdmin && (
                      <Link role="menuitem" href="/admin" className="flex h-11 items-center gap-3 px-4 text-ink hover:bg-raised">
                        <Shield className="h-4 w-4 text-muted" aria-hidden="true" /> Admin
                      </Link>
                    )}
                    <button role="menuitem" onClick={() => { setAccountOpen(false); logout(); }} className="flex h-11 w-full items-center gap-3 border-t border-line px-4 text-left text-ink hover:bg-raised">
                      <LogOut className="h-4 w-4 text-muted" aria-hidden="true" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link href={signInHref(pathname)} className="nav-link !hidden sm:!inline-flex">
              Login / Register
            </Link>
          )}
        </div>
      </div>

      <p className="store-strip">{BRAND.name} official store</p>

      {added && (
        <div role="status" className="absolute inset-x-0 top-full">
          <div className="wrap flex justify-end">
            <div className="mt-3 flex w-full items-center justify-between gap-6 rounded-2xl border border-line bg-surface px-5 py-3 shadow-[0_12px_40px_rgb(15_23_42/0.18)] sm:w-auto">
              <span className="flex items-center gap-2 text-ink"><Check className="h-4 w-4 text-accent" aria-hidden="true" /> Added to your cart</span>
              <Link href="/cart" className="link whitespace-nowrap">View cart ({cartCount})</Link>
            </div>
          </div>
        </div>
      )}

      {searchOpen && (
        <div className="border-t border-line bg-ground xl:hidden">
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
        <div className="xl:hidden border-t border-line bg-ground h-[calc(100svh-var(--nav))] overflow-y-auto pb-16">
          <nav aria-label="Main" className="wrap flex flex-col py-6">
            {[...NAV_LINKS, ...TOP_LINKS].map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? 'page' : undefined} className="display border-b border-line py-3 text-[18px] text-ink aria-[current]:text-accent">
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
    <footer id="contact" className="mt-auto border-t border-line bg-raised">
      <div className="wrap py-12">
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Ways to pay">
          {['UPI', 'Visa', 'Mastercard', 'RuPay', 'PayPal', 'USDT'].map((m) => (
            <li key={m} className="rounded-md bg-ground px-3 py-1 text-[14px] text-ink" style={{ fontWeight: 700 }}>{m}</li>
          ))}
        </ul>
        <div className="mt-9 grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <BrandLogo />
            <p className="mt-4"><a href={`mailto:${BRAND.supportEmail}`} className="link">{BRAND.supportEmail}</a></p>
            <p className="mt-2"><a href={BRAND.youtubeUrl} target="_blank" rel="noopener noreferrer" className="link">Watch on YouTube</a></p>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <p className="display mb-3 text-[16px] text-ink">{c.title}</p>
              <ul className="space-y-2 text-[15px]">
                {c.links.map((l) => (
                  <li key={l.href}><Link href={l.href} className="inline-block py-0.5 text-muted hover:text-accent">{l.name}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-line pt-6 text-center text-[14px] text-muted">
          <p>Copyright {year} © <strong className="text-ink">{BRAND.name}</strong></p>
          <p className="mx-auto mt-2 max-w-[70ch]">
            Independent creator. Not affiliated with Rockstar Games, Take-Two Interactive or Cfx.re. Every asset is our own work.
          </p>
        </div>
      </div>
    </footer>
  );
}

/** The floating YouTube and email buttons on the right edge of wide screens. */
function SideLinks() {
  const box = 'inline-flex h-10 w-10 items-center justify-center rounded-lg text-white shadow-md transition-transform hover:scale-110';
  return (
    <div className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2 min-[1440px]:flex">
      <a href={BRAND.youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="Buffy Mods on YouTube" className={`${box} bg-[#ff0033]`}><YoutubeIcon className="h-5 w-5" plain /></a>
      <a href={`mailto:${BRAND.supportEmail}`} aria-label="Email Buffy Mods" className={`${box} bg-[#0f172a]`}><Mail className="h-5 w-5" /></a>
    </div>
  );
}

/** The bar along the bottom of phones and tablets. */
function TabBar() {
  const pathname = usePathname();
  const { cartCount } = useCart();
  const { isAuthenticated } = useAuth();
  const tabs = [
    { name: 'Home', href: '/', icon: House },
    { name: 'All mods', href: '/shop', icon: LayoutGrid },
    { name: 'Custom', href: '/custom-orders', icon: Wrench },
    { name: 'Cart', href: '/cart', icon: ShoppingBag },
    { name: 'Account', href: isAuthenticated ? '/dashboard' : signInHref(pathname), icon: User },
  ];
  return (
    <nav aria-label="Quick links" className="tab-bar">
      {tabs.map((t) => (
        <Link key={t.name} href={t.href} aria-current={pathname === t.href.split('?')[0] ? 'page' : undefined}>
          <t.icon className="h-5 w-5" aria-hidden="true" />
          {t.name}
          {t.name === 'Cart' && cartCount > 0 && (
            <span className="absolute left-1/2 top-1 ml-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] leading-none text-on-accent">{cartCount}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // the admin panel keeps the dark look; the store is light
  const isAdminPage = !!pathname && pathname.startsWith('/admin');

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
          <div className={`flex min-h-screen flex-col bg-ground text-ink ${isAdminPage ? 'theme-dark' : 'has-tab-bar'}`}>
            <React.Suspense fallback={<div className="fixed inset-x-0 top-0 z-50 h-[var(--nav)] border-b border-line bg-ground" />}>
              <Navigation />
            </React.Suspense>
            <main className="flex-grow pt-[var(--nav)]">{children}</main>
            <Footer />
            {!isAdminPage && <SideLinks />}
            {!isAdminPage && <TabBar />}
          </div>
        </CartProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}

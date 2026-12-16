'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider, useCart } from '@/context/CartContext';
import { CurrencyProvider, useCurrency } from '@/context/CurrencyContext';
import { CURRENCIES } from '@/lib/currency';
import CursorGlow from '@/components/visual/cursor-glow';
import Particles from '@/components/visual/particles';
import ChatWidget from '@/components/chat-widget';
import BrandLogo from '@/components/brand-logo';
import { BRAND } from '@/lib/brand';
import { 
  ShoppingBag, 
  User, 
  Search, 
  Heart, 
  LogOut, 
  Menu, 
  X, 
  ChevronDown, 
  Shield, 
  Mail, 
  Send,
  MessageSquare,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';

function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const { cartCount } = useCart();
  const { currency, setCurrency } = useCurrency();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [customOrdersOpen, setCustomOrdersOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(BRAND.supportEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const isLinkActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/shop') return pathname === '/shop' && !searchParams.get('game');
    if (href.includes('?')) {
      const [path, query] = href.split('?');
      const params = new URLSearchParams(query);
      const gameParam = params.get('game');
      return pathname === path && searchParams.get('game') === gameParam;
    }
    return pathname === href;
  };

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Shop', href: '/shop' },
    { name: 'GTA V', href: '/shop?game=GTA5' },
    { name: '3D Assets', href: '/shop?game=3D_MODEL' },
    { name: 'Custom Orders', href: '/custom-orders' },
    { name: 'Portfolio', href: '/portfolio' },
    { name: 'Support', href: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-brand-bg/70 backdrop-blur-md transition-all duration-300">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center group" aria-label={`${BRAND.name} home`}>
          <BrandLogo />
        </Link>

        {/* Desktop Nav links */}
        <nav className="hidden md:flex items-center space-x-8">
          {navLinks.map((link) => {
            const isActive = isLinkActive(link.href);
            if (link.href === '#custom-orders') {
              return (
                <button
                  key={link.name}
                  onClick={() => setCustomOrdersOpen(true)}
                  className="text-sm font-medium tracking-wide uppercase transition-colors duration-200 hover:text-brand-green text-gray-400 cursor-pointer"
                >
                  {link.name}
                </button>
              );
            }
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`text-sm font-medium tracking-wide uppercase transition-colors duration-200 hover:text-brand-green ${
                  isActive ? 'text-brand-green border-b-2 border-brand-green pb-1 mt-0.5' : 'text-gray-400'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center space-x-4">
          {/* Search Toggle */}
          <div className="relative">
            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <input
                  type="text"
                  placeholder="Search mods..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-40 md:w-56 rounded-full bg-brand-card border border-white/10 px-4 py-1.5 text-xs text-white focus:border-brand-green focus:outline-none"
                  autoFocus
                />
                <button type="button" onClick={() => setSearchOpen(false)} className="absolute right-3 text-gray-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="text-gray-400 hover:text-white transition-colors p-1"
                aria-label="Search mods"
              >
                <Search className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Currency picker */}
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Display currency"
            title="Show prices in"
            className="rounded bg-brand-card border border-white/10 px-1.5 py-1 text-[11px] font-bold text-gray-300 focus:border-brand-green focus:outline-none cursor-pointer"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>

          {/* Cart Icon */}
          <Link href="/cart" className="relative text-gray-400 hover:text-white transition-colors p-1" aria-label="Shopping Cart">
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-orange text-[9px] font-bold text-black animate-bounce">
                {cartCount}
              </span>
            )}
          </Link>

          {/* User Auth Profile / Dropdown */}
          <div className="hidden sm:block">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center space-x-1 rounded-md bg-brand-green/10 border border-brand-green/20 px-2.5 py-1 text-xs text-brand-green hover:bg-brand-green/20 transition-all font-semibold uppercase"
                  >
                    <Shield className="h-3 w-3" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  className="text-xs text-gray-400 hover:text-white font-medium hover:underline flex items-center space-x-1"
                >
                  <User className="h-4 w-4" />
                  <span className="max-w-[100px] truncate">{user?.fullName.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={logout}
                  className="text-gray-400 hover:text-brand-orange transition-colors p-1"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-gray-400 hover:text-white uppercase transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded bg-brand-green px-3.5 py-1.5 text-xs font-bold text-black uppercase transition-all hover:bg-opacity-80 shadow-md shadow-brand-green/20"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-gray-400 hover:text-white transition-colors"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/5 bg-brand-bg px-4 py-4 space-y-3">
          {navLinks.map((link) => {
            if (link.href === '#custom-orders') {
              return (
                <button
                  key={link.name}
                  onClick={() => {
                    setCustomOrdersOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="block w-full text-left py-2 text-sm font-semibold uppercase text-gray-300 hover:text-brand-green cursor-pointer"
                >
                  {link.name}
                </button>
              );
            }
            return (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-semibold uppercase text-gray-300 hover:text-brand-green"
              >
                {link.name}
              </Link>
            );
          })}
          {/* User Auth Section (Mobile) */}
          <div className="border-t border-white/5 pt-4">
            {isAuthenticated ? (
              <div className="space-y-3">
                <div className="text-sm text-gray-400">
                  Logged in as <span className="text-white font-bold">{user?.fullName}</span>
                </div>
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center space-x-2 rounded bg-brand-green/10 border border-brand-green/20 py-2 text-sm font-semibold text-brand-green"
                  >
                    <Shield className="h-4 w-4" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center space-x-2 rounded bg-brand-card border border-white/10 py-2 text-sm font-semibold text-white"
                >
                  <User className="h-4 w-4" />
                  <span>My Account Dashboard</span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-center space-x-2 rounded bg-brand-orange/10 border border-brand-orange/20 py-2 text-sm font-semibold text-brand-orange"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex justify-center rounded border border-white/10 py-2 text-sm font-bold text-white uppercase"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex justify-center rounded bg-brand-green py-2 text-sm font-bold text-black uppercase"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Custom Orders overlay modal */}
      {customOrdersOpen && (
        <div 
          onClick={() => setCustomOrdersOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-lg border border-brand-green/30 bg-brand-card p-6 shadow-2xl space-y-4 cursor-default"
          >
            <button 
              onClick={() => setCustomOrdersOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            
            <div className="inline-flex items-center space-x-2 rounded-full bg-brand-green/10 border border-brand-green/20 px-3 py-1 text-[10px] text-brand-green font-bold uppercase tracking-wider">
              <Sparkles className="h-3 w-3" />
              <span>Tailored Digital Assets</span>
            </div>

            <h3 className="font-display text-lg font-black uppercase text-white tracking-wide">
              Custom 3D Models & Peds
            </h3>
            
            <p className="text-xs text-gray-400 leading-relaxed font-sans">
              Looking for custom FiveM Peds, optimized vehicle skins, or bespoke 3D buildings and props? We specialize in modeling, texturing, and game-ready optimization tailored to your specifications.
            </p>

            <div className="rounded bg-black/40 border border-white/5 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-sans">
                <span className="text-gray-400">Email Contact:</span>
                <div className="flex items-center space-x-1.5">
                  <span className="text-brand-green font-bold select-all font-mono">{BRAND.supportEmail}</span>
                  <button 
                    onClick={handleCopyEmail}
                    className="p-1 text-gray-500 hover:text-white transition-colors rounded hover:bg-white/5 cursor-pointer"
                    title="Copy email to clipboard"
                  >
                    {copiedEmail ? <Check className="h-3.5 w-3.5 text-brand-green" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-gray-500 leading-normal font-sans">
                Send us an email or message us on WhatsApp with your design requirements, reference photos, or concept plans, and we will get back to you!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={`mailto:${BRAND.supportEmail}?subject=Custom%20Asset%20Inquiry`}
                className="flex items-center justify-center space-x-2 rounded bg-brand-green py-2.5 text-xs font-black uppercase text-black tracking-wider hover:bg-opacity-90 transition-all font-display"
              >
                <span>Send Email</span>
              </a>
              <a
                href="https://wa.me/918667527400"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center space-x-2 rounded bg-[#25D366] py-2.5 text-xs font-black uppercase text-white tracking-wider hover:bg-opacity-90 transition-all font-display"
              >
                <span>WhatsApp</span>
              </a>
            </div>

            <button
              onClick={() => setCustomOrdersOpen(false)}
              className="w-full flex items-center justify-center rounded border border-white/10 bg-transparent py-2.5 text-xs font-black uppercase text-gray-400 hover:bg-white/5 transition-all font-display mt-1 cursor-pointer"
            >
              Close Window
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail.trim()) {
      setNewsletterSubscribed(true);
      setNewsletterEmail('');
      setTimeout(() => setNewsletterSubscribed(false), 5000);
    }
  };

  return (
    <footer className="z-10 mt-auto border-t border-white/5 bg-brand-bg px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Logo & About */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center group" aria-label={`${BRAND.name} home`}>
              <BrandLogo size="sm" />
            </Link>
            <p className="text-xs text-gray-400 leading-relaxed">
              {BRAND.description}
            </p>
            {/* Social media connections */}
            <div className="flex space-x-3 pt-2">
              <a
                href="https://discord.gg"
                target="_blank"
                rel="noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded bg-brand-card border border-white/5 text-gray-400 hover:text-brand-green hover:border-brand-green transition-all"
              >
                <MessageSquare className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${BRAND.supportEmail}`}
                className="flex h-8 w-8 items-center justify-center rounded bg-brand-card border border-white/5 text-gray-400 hover:text-brand-green hover:border-brand-green transition-all"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white mb-4">Marketplace</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/shop" className="text-gray-400 hover:text-white transition-colors">All Products</Link>
              </li>
              <li>
                <Link href="/shop?category=peds" className="text-gray-400 hover:text-white transition-colors">Peds Models</Link>
              </li>
              <li>
                <Link href="/shop?category=mlo" className="text-gray-400 hover:text-white transition-colors">MLO Interiors</Link>
              </li>
              <li>
                <Link href="/shop?category=scripts" className="text-gray-400 hover:text-white transition-colors">FiveM Scripts</Link>
              </li>
              <li>
                <Link href="/shop?type=free" className="text-gray-400 hover:text-white transition-colors">Free Downloads</Link>
              </li>
            </ul>
          </div>

          {/* Legal / Info */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white mb-4">Support</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/contact" className="text-gray-400 hover:text-white transition-colors">Contact Form</Link>
              </li>
              <li>
                <Link href="/contact#faq" className="text-gray-400 hover:text-white transition-colors">Frequently Asked Qs</Link>
              </li>
              <li>
                <Link href="/blog" className="text-gray-400 hover:text-white transition-colors">Tutorials & Guides</Link>
              </li>
              <li>
                <span className="text-gray-500">Terms of Service</span>
              </li>
            </ul>
          </div>

          {/* Newsletter subscription */}
          <div className="space-y-4">
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white">Newsletter</h4>
            <p className="text-xs text-gray-400 leading-relaxed">
              Subscribe to receive updates about new mod releases, scripts, and limited-time coupons.
            </p>
            <form onSubmit={handleSubscribe} className="flex max-w-sm items-center relative">
              <input
                type="email"
                placeholder="Your email address"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                required
                className="w-full rounded bg-brand-card border border-white/10 px-3.5 py-2 text-xs text-white focus:border-brand-green focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 bottom-1 rounded bg-brand-green px-3 text-black hover:bg-opacity-90 transition-colors"
                aria-label="Subscribe"
              >
                <Send className="h-3 w-3" />
              </button>
            </form>
            {newsletterSubscribed && (
              <p className="text-[11px] text-brand-green">
                Thanks! You have been successfully subscribed.
              </p>
            )}
          </div>
        </div>

        {/* Trademark Disclaimer */}
        <div className="mt-8 border-t border-white/5 pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-500">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <p className="mt-2 sm:mt-0 max-w-md text-center sm:text-right leading-relaxed">
            Disclaimer: We are not affiliated with, authorized, or endorsed by Rockstar Games, Take-Two Interactive, or FiveM. All assets are custom creations.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith('/api') || pathname.startsWith('/admin')) return;

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ path: pathname }),
    }).catch((err) => console.error('Failed to log page visit telemetry:', err));
  }, [pathname]);

  return (
    <AuthProvider>
     <CurrencyProvider>
      <CartProvider>
        {/* Theme FX */}
        <CursorGlow />
        <Particles />
        <ChatWidget />
        
        {/* Page Structure */}
        <div className="relative z-10 flex min-h-screen flex-col bg-brand-bg text-gray-200 bg-grid-pattern">
          <React.Suspense fallback={<div className="h-16 border-b border-white/5 bg-brand-bg/70" />}>
            <Navigation />
          </React.Suspense>
          <main className="flex-grow">
            {children}
          </main>
          <Footer />
        </div>
      </CartProvider>
     </CurrencyProvider>
    </AuthProvider>
  );
}

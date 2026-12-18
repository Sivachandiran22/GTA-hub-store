'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ProductCard from '@/components/product-card';
import { GAMES, ENGINES, ASSET_SEGMENT, gameById } from '@/lib/catalog';
import { Search } from 'lucide-react';

interface CategoryWithCount {
  id: string;
  name: string;
  slug: string;
  _count: { products: number };
}

interface ProductType {
  id: string;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  priceInr?: number | null;
  salePriceInr?: number | null;
  thumbnailUrl: string;
  downloadsCount: number;
  rating: number;
  isFeatured: boolean;
  isTrending?: boolean;
  isFree: boolean;
  category: { name: string; slug: string };
}

export default function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL query state
  const activeCategory = searchParams.get('category') || 'all';
  const activeSearch = searchParams.get('search') || '';
  const activeType = searchParams.get('type') || 'all'; // all, free, paid
  const activeSort = searchParams.get('sort') || 'newest';
  const activeMinPrice = searchParams.get('minPrice') || '';
  const activeMaxPrice = searchParams.get('maxPrice') || '';
  const activeGame = searchParams.get('game') || 'all';
  const activeEngine = searchParams.get('engine') || '';
  const activeGameInfo = gameById(activeGame);

  // Local component state
  const [products, setProducts] = useState<ProductType[]>([]);
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  // Local filter form states
  const [searchInput, setSearchInput] = useState(activeSearch);
  const [minPriceInput, setMinPriceInput] = useState(activeMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(activeMaxPrice);

  // Update input states when URL parameters change
  useEffect(() => {
    setSearchInput(activeSearch);
    setMinPriceInput(activeMinPrice);
    setMaxPriceInput(activeMaxPrice);
  }, [activeSearch, activeMinPrice, activeMaxPrice]);

  // Fetch catalog on URL query change
  useEffect(() => {
    const fetchCatalog = async () => {
      setLoading(true);
      try {
        const queryParts = [];
        if (activeGame && activeGame !== 'all') queryParts.push(`game=${activeGame}`);
        if (activeEngine) queryParts.push(`engine=${activeEngine}`);
        if (activeCategory && activeCategory !== 'all') queryParts.push(`category=${activeCategory}`);
        if (activeSearch) queryParts.push(`search=${encodeURIComponent(activeSearch)}`);
        if (activeType && activeType !== 'all') queryParts.push(`type=${activeType}`);
        if (activeSort) queryParts.push(`sort=${activeSort}`);
        if (activeMinPrice) queryParts.push(`minPrice=${activeMinPrice}`);
        if (activeMaxPrice) queryParts.push(`maxPrice=${activeMaxPrice}`);

        const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        const res = await fetch(`/api/products${queryString}`);
        const data = await res.json();
        
        if (res.ok) {
          setProducts(data.products || []);
          setCategories(data.categories || []);
        }
      } catch (err) {
        console.error('Failed to load shop items', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCatalog();
  }, [activeCategory, activeSearch, activeType, activeSort, activeMinPrice, activeMaxPrice, activeGame, activeEngine]);

  const updateQueries = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, val]) => {
      if (val === null || val === '') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });
    router.push(`/shop?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateQueries({ search: searchInput || null });
  };

  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    updateQueries({
      minPrice: minPriceInput || null,
      maxPrice: maxPriceInput || null,
    });
  };

  const resetFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    router.push('/shop');
  };

  const field =
    'h-11 w-full rounded-full bg-surface px-4 text-[16px] text-ink placeholder:text-muted border border-line focus:border-ink/40 focus:outline-none';
  const option = (active: boolean) =>
    `flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[16px] transition-colors ${
      active ? 'bg-white/[0.08] text-ink' : 'text-muted hover:text-ink'
    }`;
  const heading = activeSearch
    ? `Results for “${activeSearch}”`
    : activeGameInfo
      ? `${activeGameInfo.label}${activeGame === ASSET_SEGMENT ? '' : ' mods'}`
      : activeType === 'free'
        ? 'Free downloads'
        : 'The shop';

  return (
    <div className="wrap pt-12 pb-24 lg:pt-16">
      <div className="flex flex-col gap-6 border-b border-line pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="display t-h1 text-ink">{heading}</h1>
          <p className="mt-3 text-muted">
            {loading ? 'Loading the catalogue' : `${products.length} ${products.length === 1 ? 'item' : 'items'}`}
          </p>
        </div>
        <label className="flex items-center gap-3 text-muted">
          <span className="text-[15px]">Sort by</span>
          <select
            value={activeSort}
            onChange={(e) => updateQueries({ sort: e.target.value })}
            className="h-11 rounded-full border border-line bg-surface px-4 text-[16px] text-ink focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="popular">Most downloaded</option>
            <option value="rating">Highest rated</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
          </select>
        </label>
      </div>

      <nav aria-label="Games" className="flex gap-2 overflow-x-auto py-6 whitespace-nowrap">
        {[
          { id: 'all', label: 'All', href: '/shop', comingSoon: false },
          ...GAMES.map((g) => ({ id: g.id, label: g.label, href: `/shop?game=${g.id}`, comingSoon: !!g.comingSoon })),
        ].map((tab) => (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={activeGame === tab.id ? 'page' : undefined}
            className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-[16px] transition-colors ${
              activeGame === tab.id ? 'bg-ink text-ground' : 'bg-surface text-muted hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.comingSoon && <span className={activeGame === tab.id ? 'text-ground/60' : 'text-muted'}>· soon</span>}
          </Link>
        ))}
      </nav>

      <div className="grid gap-12 lg:grid-cols-12 lg:gap-6">
        <aside className="space-y-10 lg:col-span-3" aria-label="Filters">
          <form onSubmit={handleSearchSubmit} className="relative" role="search">
            <Search className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-muted" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search the shop"
              aria-label="Search the shop"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={`${field} pl-11`}
            />
          </form>

          {activeGame === ASSET_SEGMENT ? (
            <div>
              <p className="t-label mb-3 text-muted">Engine or format</p>
              {[{ id: '', label: 'All formats' }, ...ENGINES].map((eng) => (
                <button key={eng.id || 'all'} onClick={() => updateQueries({ engine: eng.id || null })} className={option(activeEngine === eng.id)}>
                  {eng.label}
                </button>
              ))}
            </div>
          ) : (
            <div>
              <p className="t-label mb-3 text-muted">Category</p>
              <button onClick={() => updateQueries({ category: 'all' })} className={option(activeCategory === 'all')}>
                Everything
              </button>
              {categories.filter((cat) => cat._count.products > 0 || activeCategory === cat.slug).map((cat) => (
                <button key={cat.id} onClick={() => updateQueries({ category: cat.slug })} className={option(activeCategory === cat.slug)}>
                  <span>{cat.name}</span>
                  <span className="text-[15px] text-muted">{cat._count.products}</span>
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="t-label mb-3 text-muted">Price</p>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-surface p-1">
              {[
                { name: 'All', value: 'all' },
                { name: 'Paid', value: 'paid' },
                { name: 'Free', value: 'free' },
              ].map((t) => (
                <button
                  key={t.value}
                  onClick={() => updateQueries({ type: t.value })}
                  aria-pressed={activeType === t.value}
                  className={`h-9 rounded-full text-[15px] transition-colors ${
                    activeType === t.value ? 'bg-ink text-ground' : 'text-muted hover:text-ink'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <form onSubmit={handlePriceApply} className="mt-4 flex items-center gap-2">
              <input type="number" min="0" placeholder="Min $" aria-label="Lowest price in US dollars" value={minPriceInput} onChange={(e) => setMinPriceInput(e.target.value)} className={field} />
              <span className="text-muted">to</span>
              <input type="number" min="0" placeholder="Max $" aria-label="Highest price in US dollars" value={maxPriceInput} onChange={(e) => setMaxPriceInput(e.target.value)} className={field} />
              <button type="submit" className="btn btn--secondary px-4">Go</button>
            </form>
          </div>

          <button onClick={resetFilters} className="link text-[16px]">Clear all filters</button>
        </aside>

        <div className="lg:col-span-9">
          {activeGameInfo?.comingSoon && products.length === 0 && !loading ? (
            <div className="rounded-2xl bg-surface px-8 py-20">
              <h2 className="display t-h2 text-ink">{activeGameInfo.label} mods are on the way</h2>
              <p className="t-lead mt-4 text-muted measure">
                We are building the first packs for this game now. If you need something sooner, we can make it for you.
              </p>
              <Link href="/custom-orders" className="btn btn--secondary mt-8">Order a custom build</Link>
            </div>
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              {[...Array(6)].map((_, i) => (
                <div key={i}>
                  <div className="aspect-square rounded-xl bg-surface" />
                  <div className="mt-4 h-5 w-3/4 rounded bg-surface" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-surface" />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p as any} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface px-8 py-20">
              <h2 className="display t-h3 text-ink">Nothing matches those filters</h2>
              <p className="mt-3 text-muted measure">Try a wider price, another category, or clear the filters to see everything.</p>
              <button onClick={resetFilters} className="btn btn--secondary mt-8">Clear all filters</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { useCart, Product } from '@/context/CartContext';

import { useAuth } from '@/context/AuthContext';
import FormattedPrice from '@/components/formatted-price';
import { ASSET_SEGMENT, engineLabel, gameById, worksOnOf } from '@/lib/catalog';
import { Check, Play } from 'lucide-react';
import { youtubeId } from '@/lib/portfolio';
import { BRAND } from '@/lib/brand';

const BRAND_NAME = BRAND.name;

interface GalleryItem {
  id: string;
  imageUrl: string;
  mediaType: string;
}

interface ReviewWithUser {
  id: string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  adminReply: string | null;
  helpfulVotes: number;
  createdAt: string;
  user: { fullName: string };
}

interface ProductDetailsType extends Product {
  shortDescription: string;
  longDescription: string;
  downloadsCount: number;
  rating: number;
  isFeatured: boolean;
  isFree: boolean;
  requirements: string | null;
  installationGuide: string | null;
  compatibilityGta: string;
  compatibilityFivem: string;
  author: string;
  createdAt: string;
  gallery: GalleryItem[];
  tags: Array<{ id: string; tagName: string }>;
  reviews: ReviewWithUser[];
  model3dUrl?: string | null;
  previewUrl?: string | null;
  videoUrl?: string | null;
}

export default function ProductView({
  slug,
  initial,
}: {
  slug: string;
  /** Rendered on the server, so the page arrives filled in with no loading step. */
  initial?: { product: ProductDetailsType; related: ProductDetailsType[] };
}) {
  const router = useRouter();
  const { addToCart, isInCart } = useCart();
  const { isAuthenticated, token } = useAuth();

  const [product, setProduct] = useState<ProductDetailsType | null>(initial?.product ?? null);
  const [related, setRelated] = useState<ProductDetailsType[]>(initial?.related ?? []);
  const [loading, setLoading] = useState(!initial);
  const [activeTab, setActiveTab] = useState<'description' | 'requirements' | 'installation'>('description');
  const [activeImage, setActiveImage] = useState<string>(initial?.product.previewUrl || initial?.product.thumbnailUrl || '');
  const [show3d, setShow3d] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  
  // Review form states
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (initial) return; // already rendered on the server
    const fetchProductDetails = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/${slug}`);
        const data = await res.json();
        
        if (res.ok && data.product) {
          setProduct(data.product);
          setActiveImage(data.product.previewUrl || data.product.thumbnailUrl);
          setLoading(false); // Instantly render page modules to the user

          // Fetch related products in the same category in the background
          const categorySlug = data.product.category.slug;
          const relatedRes = await fetch(`/api/products?category=${categorySlug}`);
          const relatedData = await relatedRes.json();
          if (relatedRes.ok) {
            // Filter out current product
            const filtered = (relatedData.products || []).filter(
              (p: any) => p.id !== data.product.id
            );
            setRelated(filtered.slice(0, 4));
          }
        } else {
          router.push('/shop');
        }
      } catch (err) {
        console.error('Failed to fetch details', err);
        router.push('/shop');
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
  }, [slug, router, initial]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewError('');
    setReviewSuccess(false);

    try {
      const res = await fetch(`/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: product?.id,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setReviewSuccess(true);
        setReviewComment('');
        // Reload details to show review
        // a new URL skips the edge cache so the new review shows at once
        const refreshedRes = await fetch(`/api/products/${slug}?fresh=${Date.now()}`, { cache: 'no-store' });
        const refreshedData = await refreshedRes.json();
        if (refreshedRes.ok) {
          setProduct(refreshedData.product);
        }
      } else {
        setReviewError(data.message || 'Failed to submit review');
      }
    } catch (err) {
      setReviewError('Error submitting review');
    }
  };

  const handleBuyNow = () => {
    if (product) {
      addToCart(product);
      router.push('/cart');
    }
  };

  if (loading) {
    return <div className="wrap min-h-[70svh] pt-16 text-muted">Loading</div>;
  }

  if (!product) return null;

  const alreadyInCart = isInCart(product.id);
  const game = gameById(product.game);
  const videoId = youtubeId(product.videoUrl);
  const onSale = product.salePrice !== null && !product.isFree;
  const specs: Array<[string, string]> = [
    ['File size', product.downloadSize ?? ''],
    ...(game?.gtaCompat
      ? ([
          ['Works on', worksOnOf(product).label],
        ] as Array<[string, string]>)
      : product.game === ASSET_SEGMENT
        ? ([['Formats', product.engines?.length ? product.engines.map(engineLabel).join(', ') : 'See the description']] as Array<[string, string]>)
        : ([['Game', game?.label ?? 'Game mod']] as Array<[string, string]>)),
  ].filter(([, v]) => !!v) as Array<[string, string]>;

  const madeBy = /gta hub/i.test(product.author || '') ? BRAND_NAME : product.author || BRAND_NAME;

  const tabs = [
    { id: 'description', label: 'About' },
    { id: 'requirements', label: 'What you need' },
    { id: 'installation', label: 'How to install' },
  ] as const;

  return (
    <div className="wrap pt-10 pb-24 lg:pt-12">
      {/* the 3D viewer's script is fetched only once someone opens the 3D view */}
      {show3d && (
        <Script src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js" type="module" strategy="afterInteractive" />
      )}

      <nav aria-label="Breadcrumb" className="mb-8 text-[15px] text-muted">
        <Link href="/" className="hover:text-accent">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/shop" className="hover:text-accent">All mods</Link>
        <span className="mx-2">/</span>
        <Link href={`/shop?category=${product.category?.slug}`} className="hover:text-ink">{product.category?.name}</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
        {/* the screenshot, the gallery and the 3D view */}
        <div className="lg:col-span-7">
          <div className="photo relative aspect-video rounded-2xl">
            {showVideo && videoId ? (
              // loaded only after a click, so the page stays fast and YouTube sets nothing before that
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
                title={`${product.title} video`}
                className="h-full w-full"
                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : show3d && product.model3dUrl ? (
              <model-viewer
                src={`/api/proxy-model?url=${encodeURIComponent(product.model3dUrl)}#model.glb`}
                camera-controls
                auto-rotate
                shadow-intensity="1.5"
                shadow-softness="0.5"
                exposure="1.0"
                environment-image="neutral"
                style={{ width: '100%', height: '100%', outline: 'none' }}
              />
            ) : (
              <img
                src={activeImage}
                alt={product.title}
                fetchPriority="high"
                // the animation is square, so it is shown whole instead of cropped to the wide frame
                style={activeImage === product.previewUrl ? { objectFit: 'contain' } : undefined}
              />
            )}
            {product.model3dUrl && !showVideo && (
              <button onClick={() => setShow3d(!show3d)} className="btn btn--secondary absolute bottom-4 right-4">
                {show3d ? 'Show the picture' : 'Turn it in 3D'}
              </button>
            )}
          </div>

          {(videoId || product.previewUrl || (product.gallery && product.gallery.length > 0)) && (
            <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
              {[
                ...(product.previewUrl ? [{ id: 'animation', imageUrl: product.previewUrl }] : []),
                { id: 'main', imageUrl: product.thumbnailUrl },
                ...(product.gallery || []),
              ].map((img) => (
                <button
                  key={img.id}
                  onClick={() => { setShow3d(false); setShowVideo(false); setActiveImage(img.imageUrl); }}
                  aria-label="Show this picture"
                  aria-pressed={!showVideo && activeImage === img.imageUrl}
                  className={`h-16 w-28 flex-none overflow-hidden rounded-lg ring-1 transition ${
                    !showVideo && activeImage === img.imageUrl ? 'ring-ink' : 'ring-line opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.imageUrl} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
              {videoId && (
                <button
                  onClick={() => { setShow3d(false); setShowVideo(true); }}
                  aria-label="Play the video"
                  aria-pressed={showVideo}
                  className={`relative h-16 w-28 flex-none overflow-hidden rounded-lg ring-1 transition ${
                    showVideo ? 'ring-ink' : 'ring-line hover:ring-ink'
                  }`}
                >
                  <img src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30" aria-hidden="true">
                    <span className="inline-flex h-7 w-10 items-center justify-center rounded-lg bg-[#ff0033] text-white">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* the name, the price and the buy buttons */}
        <div className="lg:col-span-5 lg:col-start-8">
          <div className="lg:sticky lg:top-[calc(var(--nav)+32px)]">
            <h1 className="display text-ink" style={{ fontSize: 'clamp(24px, 1vw + 18px, 34px)' }}>{product.title}</h1>
            <p className="mt-3 text-[17px] text-ink">By {madeBy}</p>
            <p className="mt-1 text-muted">
              {product.rating.toFixed(1)} out of 5 · {product.reviews.length} {product.reviews.length === 1 ? 'review' : 'reviews'} · {product.downloadsCount} downloads
            </p>

            <p className="mt-5 display text-ink" style={{ fontSize: 30 }}>
              {product.isFree ? 'Free' : onSale ? (
                <>
                  <span className="text-accent"><FormattedPrice price={product.salePrice as number} inr={product.salePriceInr} /></span>{' '}
                  <span className="text-[20px] text-muted line-through"><FormattedPrice price={product.price} inr={product.priceInr} /></span>
                </>
              ) : (
                <FormattedPrice price={product.price} inr={product.priceInr} />
              )}
            </p>

            <ul className="mt-5 space-y-2.5 rounded-2xl border border-line bg-surface p-5 text-[15px] text-ink">
              {[
                ...(game?.gtaCompat ? [`Works on: ${worksOnOf(product).label}`] : []),
                product.isFree ? 'Free to download from your account' : 'Download links appear as soon as the payment clears',
                'Make a new download link any time from your account',
                ...(product.isFree ? [] : ['Secure payment by Razorpay or PayPal']),
              ].map((t) => (
                <li key={t} className="flex gap-3"><Check className="mt-1 h-4 w-4 flex-none text-emerald-700" aria-hidden="true" />{t}</li>
              ))}
              {!product.isFree && <li className="border-t border-dashed border-line pt-3 text-muted">This is a digital product, so a completed sale is final. If it will not run, we help you fix it.</li>}
            </ul>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button onClick={() => addToCart(product)} disabled={alreadyInCart} className="btn btn--dark">
                {alreadyInCart ? <><Check className="h-4 w-4" /> In your cart</> : 'Add to cart'}
              </button>
              <button onClick={handleBuyNow} className="btn btn--primary">{product.isFree ? 'Get it free' : 'Buy now'}</button>
            </div>

            <dl className="mt-7 border-t border-line">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-b border-line py-3.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* details, reviews and related */}
      <div className="mt-16 grid gap-16 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-7">
          <div role="tablist" className="flex gap-6 overflow-x-auto border-t border-line">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
                className={`h-12 flex-none border-t-[3px] text-[15px] whitespace-nowrap transition-colors ${
                  activeTab === t.id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="mt-8 whitespace-pre-line text-[17px] leading-[1.7] text-ink/90 measure">
            {activeTab === 'description' && product.longDescription}
            {activeTab === 'requirements' && (product.requirements || 'Nothing special: drop it into single player with OpenIV, or into a standard FiveM server.')}
            {activeTab === 'installation' &&
              (product.installationGuide ||
                '1. Unzip the download.\n2. Put the resource folder in your FiveM resources.\n3. Add ensure [mod-name] to server.cfg.')}
          </div>

          <section className="mt-20" aria-labelledby="reviews">
            <h2 id="reviews" className="display t-h3 text-ink">Reviews</h2>
            {product.reviews.length > 0 ? (
              <ul className="mt-6">
                {product.reviews.map((rev) => (
                  <li key={rev.id} className="border-t border-line py-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <p className="text-ink">
                        {rev.user.fullName}
                        {rev.isVerifiedPurchase && <span className="text-muted"> · bought it</span>}
                      </p>
                      <p className="text-[15px] text-muted">
                        {rev.rating} out of 5 · {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <p className="mt-3 text-ink/90 measure">{rev.comment}</p>
                    {rev.adminReply && (
                      <p className="mt-4 border-l-2 border-line pl-4 text-muted measure">
                        <span className="text-ink">Reply from {BRAND_NAME}: </span>{rev.adminReply}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-muted">No reviews yet.</p>
            )}

            <div className="mt-8 rounded-2xl bg-surface p-6">
              <h3 className="text-[19px] text-ink">Write a review</h3>
              {isAuthenticated ? (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <label className="flex items-center gap-3 text-muted">
                    Rating
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(parseInt(e.target.value))}
                      className="h-11 rounded-full border border-line bg-ground px-4 text-ink"
                    >
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}
                    </select>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="What did you think?"
                    aria-label="Your review"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                    className="w-full rounded-xl border border-line bg-ground p-4 text-[16px] text-ink placeholder:text-muted focus:border-ink/40 focus:outline-none"
                  />
                  {reviewError && <p className="text-accent">{reviewError}</p>}
                  {reviewSuccess && <p className="text-ink">Thanks, your review is up.</p>}
                  <button type="submit" className="btn btn--secondary">Post review</button>
                </form>
              ) : (
                <p className="mt-2 text-muted">
                  <Link href="/login" className="link">Sign in</Link> to write one.
                </p>
              )}
            </div>
          </section>
        </div>

        {related.length > 0 && (
          <aside className="lg:col-span-4 lg:col-start-9" aria-labelledby="related">
            <h2 id="related" className="display t-h3 text-ink">More like this</h2>
            <ul className="mt-6 space-y-6">
              {related.map((p) => (
                <li key={p.id}>
                  <Link href={`/product/${p.slug}`} className="card-link group flex items-center gap-4">
                    <span className="photo block aspect-video w-32 flex-none rounded-lg">
                      <img src={p.thumbnailUrl} alt="" loading="lazy" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-ink line-clamp-2 group-hover:underline underline-offset-4">{p.title}</span>
                      <span className="mt-1 block text-[15px] text-muted">{p.isFree ? 'Free' : <FormattedPrice price={p.salePrice ?? p.price} inr={p.salePrice != null ? p.salePriceInr : p.priceInr} />}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}

-- Hand-picked "Trending" flag for products. Additive only.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isTrending" BOOLEAN NOT NULL DEFAULT false;

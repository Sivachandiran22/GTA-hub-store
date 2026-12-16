-- Buffy Mods: engines on products, new brand defaults, custom orders and portfolio.
-- Additive only: no existing data is changed or removed.

-- AlterTable
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "engines" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Product" ALTER COLUMN "author" SET DEFAULT 'Buffy Mods Team';

-- AlterTable
ALTER TABLE "BlogPost" ALTER COLUMN "author" SET DEFAULT 'Buffy Mods';

-- CreateTable
CREATE TABLE IF NOT EXISTS "CustomOrder" (
    "id" TEXT NOT NULL,
    "requestNumber" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "game" TEXT NOT NULL DEFAULT 'GTA5',
    "assetType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "referenceLinks" TEXT,
    "budgetUsd" DOUBLE PRECISION,
    "deadline" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "quoteUsd" DOUBLE PRECISION,
    "adminNote" TEXT,
    "deliveryNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PortfolioItem" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT NOT NULL,
    "videoUrl" TEXT,
    "game" TEXT NOT NULL DEFAULT 'GTA5',
    "clientName" TEXT,
    "testimonial" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortfolioItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "CustomOrder_requestNumber_key" ON "CustomOrder"("requestNumber");

-- AddForeignKey
ALTER TABLE "CustomOrder" ADD CONSTRAINT "CustomOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

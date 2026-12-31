CREATE TABLE IF NOT EXISTS "StoreSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StoreSetting_pkey" PRIMARY KEY ("key")
);

-- Only the server (table owner) may read or change settings.
ALTER TABLE "StoreSetting" ENABLE ROW LEVEL SECURITY;

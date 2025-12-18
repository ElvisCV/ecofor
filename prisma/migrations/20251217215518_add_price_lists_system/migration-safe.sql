-- Script SQL seguro que verifica existencia antes de crear
-- Usa este script si obtienes errores de "already exists"

-- CreateEnum (solo si no existe)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PriceListType') THEN
        CREATE TYPE "public"."PriceListType" AS ENUM ('STANDARD', 'WHOLESALE', 'CUSTOM', 'PROMOTIONAL');
    END IF;
END $$;

-- CreateTable price_lists (solo si no existe)
CREATE TABLE IF NOT EXISTS "public"."price_lists" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" "public"."PriceListType" NOT NULL DEFAULT 'STANDARD',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "price_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable product_prices (solo si no existe)
CREATE TABLE IF NOT EXISTS "public"."product_prices" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "priceListId" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "minQuantity" INTEGER NOT NULL DEFAULT 1,
    "maxQuantity" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "product_prices_pkey" PRIMARY KEY ("id")
);

-- AlterTable users (agregar priceListId solo si no existe)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'users' 
        AND column_name = 'priceListId'
    ) THEN
        ALTER TABLE "public"."users" ADD COLUMN "priceListId" TEXT;
    END IF;
END $$;

-- CreateIndex (solo si no existen)
CREATE INDEX IF NOT EXISTS "price_lists_type_idx" ON "public"."price_lists"("type");
CREATE INDEX IF NOT EXISTS "price_lists_active_idx" ON "public"."price_lists"("active");
CREATE INDEX IF NOT EXISTS "price_lists_isDefault_idx" ON "public"."price_lists"("isDefault");
CREATE INDEX IF NOT EXISTS "price_lists_deletedAt_idx" ON "public"."price_lists"("deletedAt");
CREATE INDEX IF NOT EXISTS "price_lists_type_active_idx" ON "public"."price_lists"("type", "active");
CREATE INDEX IF NOT EXISTS "product_prices_productId_idx" ON "public"."product_prices"("productId");
CREATE INDEX IF NOT EXISTS "product_prices_priceListId_idx" ON "public"."product_prices"("priceListId");
CREATE INDEX IF NOT EXISTS "product_prices_active_idx" ON "public"."product_prices"("active");
CREATE INDEX IF NOT EXISTS "product_prices_deletedAt_idx" ON "public"."product_prices"("deletedAt");
CREATE INDEX IF NOT EXISTS "product_prices_productId_priceListId_idx" ON "public"."product_prices"("productId", "priceListId");
CREATE INDEX IF NOT EXISTS "product_prices_priceListId_active_idx" ON "public"."product_prices"("priceListId", "active");
CREATE INDEX IF NOT EXISTS "users_priceListId_idx" ON "public"."users"("priceListId");

-- AddForeignKey (solo si no existen)
DO $$ 
BEGIN
    -- ProductPrice -> Product
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'product_prices_productId_fkey'
    ) THEN
        ALTER TABLE "public"."product_prices" 
        ADD CONSTRAINT "product_prices_productId_fkey" 
        FOREIGN KEY ("productId") 
        REFERENCES "public"."products"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- ProductPrice -> PriceList
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'product_prices_priceListId_fkey'
    ) THEN
        ALTER TABLE "public"."product_prices" 
        ADD CONSTRAINT "product_prices_priceListId_fkey" 
        FOREIGN KEY ("priceListId") 
        REFERENCES "public"."price_lists"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- User -> PriceList
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'users_priceListId_fkey'
    ) THEN
        ALTER TABLE "public"."users" 
        ADD CONSTRAINT "users_priceListId_fkey" 
        FOREIGN KEY ("priceListId") 
        REFERENCES "public"."price_lists"("id") 
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateUniqueConstraint (solo si no existe)
CREATE UNIQUE INDEX IF NOT EXISTS "product_prices_productId_priceListId_minQuantity_key" 
ON "public"."product_prices"("productId", "priceListId", "minQuantity");



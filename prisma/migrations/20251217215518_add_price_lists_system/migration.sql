-- CreateEnum
CREATE TYPE "public"."PriceListType" AS ENUM ('STANDARD', 'WHOLESALE', 'CUSTOM', 'PROMOTIONAL');

-- CreateTable
CREATE TABLE "public"."price_lists" (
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

-- CreateTable
CREATE TABLE "public"."product_prices" (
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

-- AlterTable
-- Agregar campo priceListId a users (opcional, puede ser NULL)
-- Esto es seguro porque es un campo nuevo opcional
ALTER TABLE "public"."users" ADD COLUMN "priceListId" TEXT;

-- CreateIndex
CREATE INDEX "price_lists_type_idx" ON "public"."price_lists"("type");

-- CreateIndex
CREATE INDEX "price_lists_active_idx" ON "public"."price_lists"("active");

-- CreateIndex
CREATE INDEX "price_lists_isDefault_idx" ON "public"."price_lists"("isDefault");

-- CreateIndex
CREATE INDEX "price_lists_deletedAt_idx" ON "public"."price_lists"("deletedAt");

-- CreateIndex
CREATE INDEX "price_lists_type_active_idx" ON "public"."price_lists"("type", "active");

-- CreateIndex
CREATE INDEX "product_prices_productId_idx" ON "public"."product_prices"("productId");

-- CreateIndex
CREATE INDEX "product_prices_priceListId_idx" ON "public"."product_prices"("priceListId");

-- CreateIndex
CREATE INDEX "product_prices_active_idx" ON "public"."product_prices"("active");

-- CreateIndex
CREATE INDEX "product_prices_deletedAt_idx" ON "public"."product_prices"("deletedAt");

-- CreateIndex
CREATE INDEX "product_prices_productId_priceListId_idx" ON "public"."product_prices"("productId", "priceListId");

-- CreateIndex
CREATE INDEX "product_prices_priceListId_active_idx" ON "public"."product_prices"("priceListId", "active");

-- CreateIndex
-- Índice para búsqueda rápida de usuarios por lista de precios
CREATE INDEX "users_priceListId_idx" ON "public"."users"("priceListId");

-- AddForeignKey
-- Relación ProductPrice -> Product (CASCADE para mantener integridad)
ALTER TABLE "public"."product_prices" ADD CONSTRAINT "product_prices_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
-- Relación ProductPrice -> PriceList (CASCADE para mantener integridad)
ALTER TABLE "public"."product_prices" ADD CONSTRAINT "product_prices_priceListId_fkey" FOREIGN KEY ("priceListId") REFERENCES "public"."price_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
-- Relación User -> PriceList (SET NULL para no eliminar usuarios si se elimina lista)
ALTER TABLE "public"."users" ADD CONSTRAINT "users_priceListId_fkey" FOREIGN KEY ("priceListId") REFERENCES "public"."price_lists"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateUniqueConstraint
-- Un precio por producto/lista/cantidad mínima
-- Esto previene duplicados y permite precios por volumen
CREATE UNIQUE INDEX "product_prices_productId_priceListId_minQuantity_key" ON "public"."product_prices"("productId", "priceListId", "minQuantity");




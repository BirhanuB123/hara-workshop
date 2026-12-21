-- Gallery ordering and reliable deletes for product photos.
--
-- Both columns are added with defaults and are NOT NULL, so this is safe to run while the
-- API is serving: existing rows get the default, nothing is rewritten in place beyond the
-- backfill below, and no running query sees a missing column.

-- AlterTable
ALTER TABLE "products_productimage" ADD COLUMN "order" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "products_productimage" ADD COLUMN "public_id" VARCHAR(255) NOT NULL DEFAULT '';

-- Backfill: preserve the order the site shows today. serialize.ts sorted the gallery as
-- "main photo first, then NEWEST upload first", so this ranking must match that exactly —
-- ordering ascending here would silently reshuffle every existing product gallery.
WITH ranked AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (
      PARTITION BY "product_id"
      ORDER BY "is_primary" DESC, "created_at" DESC
    ) - 1 AS rn
  FROM "products_productimage"
)
UPDATE "products_productimage" AS p
SET "order" = ranked.rn
FROM ranked
WHERE p."id" = ranked."id";

-- CreateIndex
CREATE INDEX "products_productimage_product_id_order_idx" ON "products_productimage"("product_id", "order");

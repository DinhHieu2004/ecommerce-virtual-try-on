DO $$
BEGIN
    IF to_regclass('public."cart_items "') IS NOT NULL AND to_regclass('public.cart_items') IS NULL THEN
        ALTER TABLE "cart_items " RENAME TO cart_items;
    END IF;
    IF to_regclass('public.carts') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_cart_user_status ON carts (user_id, status);
    END IF;
    IF to_regclass('public.cart_items') IS NOT NULL THEN
        ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS item_key varchar(140);
        UPDATE cart_items SET item_key = CASE WHEN variant_id IS NULL OR variant_id = '' THEN product_id ELSE product_id || ':' || variant_id END WHERE item_key IS NULL;
        ALTER TABLE cart_items ALTER COLUMN item_key SET NOT NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS uk_cart_item_key ON cart_items (cart_id, item_key);
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_cart_item_quantity') THEN
            ALTER TABLE cart_items ADD CONSTRAINT ck_cart_item_quantity CHECK (quantity > 0);
        END IF;
    END IF;
END $$;

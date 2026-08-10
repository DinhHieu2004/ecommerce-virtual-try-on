DO $$
BEGIN
    IF to_regclass('public.orders') IS NOT NULL THEN
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS seller_archived boolean NOT NULL DEFAULT false;
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_key varchar(100);
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS shop_id varchar(64);
        CREATE UNIQUE INDEX IF NOT EXISTS uk_order_checkout_shop ON orders (user_id, checkout_key, shop_id) WHERE checkout_key IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_order_checkout_key ON orders (user_id, checkout_key) WHERE checkout_key IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders (user_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (status, created_at);
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_order_amounts') THEN
            ALTER TABLE orders ADD CONSTRAINT ck_order_amounts CHECK (total_amount >= 0 AND total_price >= 0);
        END IF;
    END IF;
    IF to_regclass('public.order_items') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_order_item_quantity_amounts') THEN
        ALTER TABLE order_items ADD CONSTRAINT ck_order_item_quantity_amounts CHECK (quantity > 0 AND unit_price >= 0 AND subtotal >= 0 AND discount_amount >= 0 AND final_price >= 0);
    END IF;
    IF to_regclass('public.return_requests') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_return_order_item_requester ON return_requests (order_id, order_item_id, requester_id);
        CREATE INDEX IF NOT EXISTS idx_return_status_expiry ON return_requests (status, expiry_at);
    END IF;
END $$;

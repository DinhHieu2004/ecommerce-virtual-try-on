DO $$
BEGIN
    IF to_regclass('public.voucher_usages') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_voucher_usage_order ON voucher_usages (order_id);
        CREATE INDEX IF NOT EXISTS idx_voucher_usage_capacity ON voucher_usages (voucher_id, status, user_id);
    END IF;
    IF to_regclass('public.flash_sale_purchases') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_flash_sale_purchase_idempotency ON flash_sale_purchases (idempotency_key);
        CREATE INDEX IF NOT EXISTS idx_flash_sale_user_item_status ON flash_sale_purchases (promotion_item_id, user_id, status);
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_flash_sale_purchase_quantity') THEN
            ALTER TABLE flash_sale_purchases ADD CONSTRAINT ck_flash_sale_purchase_quantity CHECK (quantity > 0);
        END IF;
    END IF;
    IF to_regclass('public.promotion_items') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_promotion_item_quantities') THEN
        ALTER TABLE promotion_items ADD CONSTRAINT ck_promotion_item_quantities CHECK (sold_quantity >= 0 AND (stock_limit IS NULL OR stock_limit > 0) AND original_price >= 0 AND promotional_price >= 0);
    END IF;
END $$;

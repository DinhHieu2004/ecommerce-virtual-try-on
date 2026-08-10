DO $$
BEGIN
    IF to_regclass('public.carts') IS NOT NULL THEN
        ALTER TABLE carts ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
    IF to_regclass('public.cart_items') IS NOT NULL THEN
        ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
END $$;

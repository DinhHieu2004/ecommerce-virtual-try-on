DO $$
BEGIN
    IF to_regclass('public.promotion_items') IS NOT NULL THEN
        ALTER TABLE promotion_items ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
    IF to_regclass('public.flash_sale_purchases') IS NOT NULL THEN
        ALTER TABLE flash_sale_purchases ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
    IF to_regclass('public.outbox_events') IS NOT NULL THEN
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
END $$;

DO $$
BEGIN
    IF to_regclass('public.shops') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_shop_owner ON shops (owner_id);
        ALTER TABLE shops ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_shop_ratings') THEN
            ALTER TABLE shops ADD CONSTRAINT ck_shop_ratings CHECK (rating_count >= 0 AND rating_total >= 0);
        END IF;
    END IF;
    CREATE TABLE IF NOT EXISTS processed_review_events (
        event_id varchar(220) PRIMARY KEY,
        processed_at timestamptz NOT NULL
    );
END $$;

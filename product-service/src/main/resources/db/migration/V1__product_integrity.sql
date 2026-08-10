DO $$
BEGIN
    IF to_regclass('public.product_variants') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_product_variant_stock_price') THEN
        ALTER TABLE product_variants ADD CONSTRAINT ck_product_variant_stock_price CHECK (stock_quantity >= 0 AND price >= 0);
    END IF;
    CREATE TABLE IF NOT EXISTS stock_reservation_items (
        id varchar(64) PRIMARY KEY,
        reservation_id varchar(64) NOT NULL,
        variant_id varchar(64) NOT NULL,
        quantity integer NOT NULL,
        status varchar(16) NOT NULL,
        created_at timestamptz NOT NULL,
        updated_at timestamptz NOT NULL,
        CONSTRAINT uk_stock_reservation_variant UNIQUE (reservation_id, variant_id),
        CONSTRAINT ck_stock_reservation_quantity CHECK (quantity > 0)
    );
    CREATE INDEX IF NOT EXISTS idx_stock_reservation_id ON stock_reservation_items (reservation_id);
    CREATE TABLE IF NOT EXISTS product_creation_outbox (
        id varchar(64) PRIMARY KEY,
        product_id varchar(64) NOT NULL,
        payload text NOT NULL,
        status varchar(16) NOT NULL,
        attempts integer NOT NULL,
        next_attempt_at timestamptz NOT NULL,
        locked_at timestamptz,
        sent_at timestamptz,
        last_error varchar(2000),
        created_at timestamptz NOT NULL,
        updated_at timestamptz NOT NULL,
        version bigint NOT NULL DEFAULT 0,
        CONSTRAINT uk_product_creation_outbox_product UNIQUE (product_id)
    );
    CREATE INDEX IF NOT EXISTS idx_product_creation_outbox_due ON product_creation_outbox (status, next_attempt_at);
END $$;

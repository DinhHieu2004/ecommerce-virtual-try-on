DO $$
BEGIN
    IF to_regclass('public.payments') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_payment_order ON payments (order_id);
        CREATE UNIQUE INDEX IF NOT EXISTS uk_payment_code ON payments (payment_code);
        CREATE UNIQUE INDEX IF NOT EXISTS uk_payment_gateway_transaction ON payments (gateway_transaction_id) WHERE gateway_transaction_id IS NOT NULL;
        ALTER TABLE payments ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_payment_amount') THEN
            ALTER TABLE payments ADD CONSTRAINT ck_payment_amount CHECK (amount > 0);
        END IF;
    END IF;
END $$;

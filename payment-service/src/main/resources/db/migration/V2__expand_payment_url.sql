DO $$
BEGIN
    IF to_regclass('public.payments') IS NOT NULL THEN
        ALTER TABLE payments
            ALTER COLUMN payment_url TYPE TEXT;
    END IF;
END $$;

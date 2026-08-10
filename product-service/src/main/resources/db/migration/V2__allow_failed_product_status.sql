DO $$
BEGIN
    IF to_regclass('public.products') IS NOT NULL THEN
        ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
        ALTER TABLE products
            ADD CONSTRAINT products_status_check
            CHECK (status IN ('unused', 'used', 'creating', 'failed'));
    END IF;
END $$;

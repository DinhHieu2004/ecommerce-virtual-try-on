DO $$
BEGIN
    IF to_regclass('public.product_variants') IS NOT NULL THEN
        UPDATE product_variants
        SET is_active = TRUE
        WHERE is_active IS NULL;

        ALTER TABLE product_variants
            ALTER COLUMN is_active SET DEFAULT TRUE;

        ALTER TABLE product_variants
            ALTER COLUMN is_active SET NOT NULL;
    END IF;
END $$;

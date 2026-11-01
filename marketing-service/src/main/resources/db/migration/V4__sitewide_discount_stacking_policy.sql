ALTER TABLE IF EXISTS site_wide_discounts
    ADD COLUMN IF NOT EXISTS stackable_with_shop_promotions BOOLEAN NOT NULL DEFAULT TRUE;

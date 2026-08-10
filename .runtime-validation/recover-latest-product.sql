\set ON_ERROR_STOP on

BEGIN;

INSERT INTO product_images(image_id, aspect_ratio, display_order, image_type, image_url, product_id)
VALUES (
    '9c607270-3a78-4f79-8ea1-6a0e0504cdfc', NULL, 1, 'gallery',
    'http://localhost:8888/api/v1/file/media/download/5334a739-ba32-4808-a375-ef976d531f97.jpg',
    'f483fd44-fa50-4d7e-8c6d-96c0bbe25670')
ON CONFLICT (image_id) DO NOTHING;

INSERT INTO product_attributes(attribute_id, attribute_name, attribute_value, created_at, product_id)
VALUES (
    '8c37c3de-3664-405e-a2f7-0880426987ea', 'Chất liệu', 'Cotton',
    '2026-08-09 10:14:32.291753+00', 'f483fd44-fa50-4d7e-8c6d-96c0bbe25670')
ON CONFLICT (attribute_id) DO NOTHING;

INSERT INTO product_classifications(classification_id, classification_level, classification_name, product_id)
VALUES (
    'dfd25a03-8d93-45f4-a2ea-ebd1c5b18a68', '_1', 'Size',
    'f483fd44-fa50-4d7e-8c6d-96c0bbe25670')
ON CONFLICT (classification_id) DO NOTHING;

INSERT INTO classification_options(option_id, display_order, option_image, option_name, classification_id)
VALUES
    ('992a49bc-6857-425e-b683-c2ff985ccbea', 1, NULL, 'L', 'dfd25a03-8d93-45f4-a2ea-ebd1c5b18a68'),
    ('55a2c265-500c-4c6f-80f1-70a3c91557f7', 2, NULL, 'XL', 'dfd25a03-8d93-45f4-a2ea-ebd1c5b18a68'),
    ('064e0ab0-bb34-4e0d-9832-b0d58d89e33a', 3, NULL, 'XXL', 'dfd25a03-8d93-45f4-a2ea-ebd1c5b18a68')
ON CONFLICT (option_id) DO NOTHING;

INSERT INTO product_variants(
    variant_id, created_at, is_active, price, sku, stock_quantity, updated_at, variant_image, product_id)
VALUES
    ('1fb9137c-ce7d-49ca-bf85-dd06e1bb07ab', '2026-08-09 10:14:33.013778+00', NULL,
     2000000.00, 'PL-L-f483fd44', 100, '2026-08-09 10:14:33.013778+00',
     'http://localhost:8888/api/v1/file/media/download/46df879c-6016-4421-9eda-25dc1fe09c17.jpg',
     'f483fd44-fa50-4d7e-8c6d-96c0bbe25670'),
    ('06dc10f4-0b11-4bb6-8f4e-ab28540e9317', '2026-08-09 10:14:33.013778+00', NULL,
     2000000.00, 'PL-XL', 100, '2026-08-09 10:14:33.013778+00',
     'http://localhost:8888/api/v1/file/media/download/1ce91ab2-48ea-4b45-afe6-c656099f5015.jpg',
     'f483fd44-fa50-4d7e-8c6d-96c0bbe25670'),
    ('2e735fe1-ed95-4b15-a9ba-905e8024070d', '2026-08-09 10:14:33.014301+00', NULL,
     2000000.00, 'PL-XXL', 100, '2026-08-09 10:14:33.014301+00',
     'http://localhost:8888/api/v1/file/media/download/0d977215-c9d0-4c7f-9d4b-893fd2d60569.jpg',
     'f483fd44-fa50-4d7e-8c6d-96c0bbe25670')
ON CONFLICT (variant_id) DO NOTHING;

INSERT INTO variant_options(variant_option_id, option_id, variant_id)
VALUES
    (uuid_generate_v4()::text, '992a49bc-6857-425e-b683-c2ff985ccbea', '1fb9137c-ce7d-49ca-bf85-dd06e1bb07ab'),
    (uuid_generate_v4()::text, '55a2c265-500c-4c6f-80f1-70a3c91557f7', '06dc10f4-0b11-4bb6-8f4e-ab28540e9317'),
    (uuid_generate_v4()::text, '064e0ab0-bb34-4e0d-9832-b0d58d89e33a', '2e735fe1-ed95-4b15-a9ba-905e8024070d');

INSERT INTO product_progress(product_id, attributes_done, images_done, variants_done, shipping_done)
VALUES ('f483fd44-fa50-4d7e-8c6d-96c0bbe25670', true, true, true, true)
ON CONFLICT (product_id) DO UPDATE SET
    attributes_done = EXCLUDED.attributes_done,
    images_done = EXCLUDED.images_done,
    variants_done = EXCLUDED.variants_done,
    shipping_done = EXCLUDED.shipping_done;

UPDATE products
SET status = 'unused', updated_at = now()
WHERE product_id = 'f483fd44-fa50-4d7e-8c6d-96c0bbe25670';

UPDATE product_creation_task_execution
SET status = 'COMPLETED', last_error = NULL, completed_at = now(), updated_at = now()
WHERE product_id = 'f483fd44-fa50-4d7e-8c6d-96c0bbe25670';

COMMIT;

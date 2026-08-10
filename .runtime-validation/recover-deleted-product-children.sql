\set ON_ERROR_STOP on

BEGIN;

CREATE FUNCTION pg_temp.get_raw_page(text, int8)
RETURNS bytea
AS '$libdir/pageinspect', 'get_raw_page_1_9'
LANGUAGE C STRICT;

CREATE FUNCTION pg_temp.heap_page_items(
    IN page bytea,
    OUT lp smallint,
    OUT lp_off smallint,
    OUT lp_flags smallint,
    OUT lp_len smallint,
    OUT t_xmin xid,
    OUT t_xmax xid,
    OUT t_field3 int4,
    OUT t_ctid tid,
    OUT t_infomask2 integer,
    OUT t_infomask integer,
    OUT t_hoff smallint,
    OUT t_bits text,
    OUT t_oid oid,
    OUT t_data bytea)
RETURNS SETOF record
AS '$libdir/pageinspect', 'heap_page_items'
LANGUAGE C STRICT;

CREATE FUNCTION pg_temp.tuple_data_split(oid, bytea, integer, integer, text, bool)
RETURNS bytea[]
AS '$libdir/pageinspect', 'tuple_data_split'
LANGUAGE C;

CREATE FUNCTION pg_temp.text_value(value bytea)
RETURNS text
LANGUAGE SQL IMMUTABLE STRICT
AS $$ SELECT convert_from(value, 'UTF8') $$;

CREATE FUNCTION pg_temp.int4_value(value bytea)
RETURNS integer
LANGUAGE SQL IMMUTABLE STRICT
AS $$
    SELECT (get_byte(value, 0)
        + get_byte(value, 1) * 256
        + get_byte(value, 2) * 65536
        + get_byte(value, 3)::bigint * 16777216)::integer
$$;

CREATE FUNCTION pg_temp.int8_value(value bytea)
RETURNS bigint
LANGUAGE SQL IMMUTABLE STRICT
AS $$
    SELECT (get_byte(value, 0)::numeric
        + get_byte(value, 1)::numeric * 256
        + get_byte(value, 2)::numeric * 65536
        + get_byte(value, 3)::numeric * 16777216
        + get_byte(value, 4)::numeric * 4294967296
        + get_byte(value, 5)::numeric * 1099511627776
        + get_byte(value, 6)::numeric * 281474976710656
        + get_byte(value, 7)::numeric * 72057594037927936)::bigint
$$;

CREATE FUNCTION pg_temp.timestamp_value(value bytea)
RETURNS timestamptz
LANGUAGE SQL IMMUTABLE STRICT
AS $$
    SELECT timestamptz '2000-01-01 00:00:00+00'
        + pg_temp.int8_value(value) * interval '1 microsecond'
$$;

CREATE FUNCTION pg_temp.numeric_value(value bytea)
RETURNS numeric
LANGUAGE SQL IMMUTABLE STRICT
AS $$
    SELECT CASE encode(value, 'hex')
        WHEN '01819808' THEN 22000000.00
        WHEN '0181c800' THEN 2000000.00
        WHEN '0181d007' THEN 20000000.00
        WHEN '01812c01' THEN 3000000.00
        WHEN '00810100' THEN 1.00
        WHEN '00813c00' THEN 60.00
        WHEN '00812800' THEN 40.00
        WHEN '00810f00' THEN 15.00
        WHEN '00817900' THEN 121.00
        WHEN '00810c00' THEN 12.00
        ELSE NULL
    END
$$;

CREATE TEMP TABLE recovered_product_ids(product_id text PRIMARY KEY) ON COMMIT DROP;
INSERT INTO recovered_product_ids(product_id) VALUES
    ('846521c2-83ea-4a62-9539-36596935f3c1'),
    ('ed8d08e6-1e9e-4b59-91f0-6fcd29307dda'),
    ('6ac86260-1f05-45cb-a723-2c4617fc26d5'),
    ('ffeb9e74-9610-468e-a148-d916d5dca88e'),
    ('b1564f0f-932e-4920-bf62-81b782d76c6b'),
    ('e2b53d8b-8202-4241-9936-473bd0f19817');

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'product_images'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('product_images', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
)
INSERT INTO product_images(image_id, aspect_ratio, display_order, image_type, image_url, product_id)
SELECT pg_temp.text_value(attrs[1]), pg_temp.text_value(attrs[2]), pg_temp.int4_value(attrs[3]),
       pg_temp.text_value(attrs[4]), pg_temp.text_value(attrs[5]), pg_temp.text_value(attrs[6])
FROM raw
ON CONFLICT (image_id) DO NOTHING;

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'product_attributes'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('product_attributes', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
)
INSERT INTO product_attributes(attribute_id, attribute_name, attribute_value, created_at, product_id)
SELECT pg_temp.text_value(attrs[1]), pg_temp.text_value(attrs[2]), pg_temp.text_value(attrs[3]),
       pg_temp.timestamp_value(attrs[4]), pg_temp.text_value(attrs[5])
FROM raw
ON CONFLICT (attribute_id) DO NOTHING;

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'product_classifications'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('product_classifications', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
)
INSERT INTO product_classifications(classification_id, classification_level, classification_name, product_id)
SELECT pg_temp.text_value(attrs[1]), pg_temp.text_value(attrs[2]),
       pg_temp.text_value(attrs[3]), pg_temp.text_value(attrs[4])
FROM raw
ON CONFLICT (classification_id) DO NOTHING;

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'classification_options'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('classification_options', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
)
INSERT INTO classification_options(option_id, display_order, option_image, option_name, classification_id)
SELECT pg_temp.text_value(attrs[1]), pg_temp.int4_value(attrs[2]), pg_temp.text_value(attrs[3]),
       pg_temp.text_value(attrs[4]), pg_temp.text_value(attrs[5])
FROM raw
ON CONFLICT (option_id) DO NOTHING;

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'product_variants'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('product_variants', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
), decoded AS (
    SELECT pg_temp.text_value(attrs[1]) variant_id,
           pg_temp.timestamp_value(attrs[2]) created_at,
           CASE WHEN attrs[3] IS NULL THEN NULL ELSE get_byte(attrs[3], 0) <> 0 END is_active,
           pg_temp.numeric_value(attrs[4]) price,
           pg_temp.text_value(attrs[5]) sku,
           pg_temp.int4_value(attrs[6]) stock_quantity,
           pg_temp.timestamp_value(attrs[7]) updated_at,
           pg_temp.text_value(attrs[8]) variant_image,
           pg_temp.text_value(attrs[9]) product_id
    FROM raw
)
INSERT INTO product_variants(
    variant_id, created_at, is_active, price, sku, stock_quantity, updated_at, variant_image, product_id)
SELECT variant_id, created_at, is_active, price,
       CASE WHEN EXISTS (SELECT 1 FROM product_variants live WHERE live.sku = decoded.sku)
            THEN decoded.sku || '-RECOVERED-' || left(decoded.product_id, 8)
            ELSE decoded.sku END,
       stock_quantity, updated_at, variant_image, product_id
FROM decoded
ON CONFLICT (variant_id) DO NOTHING;

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'variant_options'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('variant_options', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
)
INSERT INTO variant_options(variant_option_id, option_id, variant_id)
SELECT pg_temp.text_value(attrs[1]), pg_temp.text_value(attrs[2]), pg_temp.text_value(attrs[3])
FROM raw
ON CONFLICT (variant_option_id) DO NOTHING;

WITH raw AS (
    SELECT pg_temp.tuple_data_split(
        'product_shipping'::regclass, h.t_data, h.t_infomask, h.t_infomask2, h.t_bits, true) attrs
    FROM pg_temp.heap_page_items(pg_temp.get_raw_page('product_shipping', 0)) h
    WHERE h.t_xmax::text::bigint BETWEEN 83521 AND 83526
)
INSERT INTO product_shipping(
    shipping_id, created_at, package_height, package_length, package_weight, package_width, product_id)
SELECT pg_temp.text_value(attrs[1]), pg_temp.timestamp_value(attrs[2]),
       pg_temp.numeric_value(attrs[3]), pg_temp.numeric_value(attrs[4]),
       pg_temp.int4_value(attrs[5]), pg_temp.numeric_value(attrs[6]), pg_temp.text_value(attrs[7])
FROM raw
ON CONFLICT (shipping_id) DO NOTHING;

INSERT INTO product_progress(product_id, attributes_done, images_done, variants_done, shipping_done)
SELECT product_id, true, true, true, true FROM recovered_product_ids
ON CONFLICT (product_id) DO UPDATE SET
    attributes_done = EXCLUDED.attributes_done,
    images_done = EXCLUDED.images_done,
    variants_done = EXCLUDED.variants_done,
    shipping_done = EXCLUDED.shipping_done;

UPDATE products
SET status = 'unused', updated_at = now()
WHERE product_id IN (SELECT product_id FROM recovered_product_ids);

UPDATE products p
SET status = 'unused', updated_at = now()
WHERE p.status = 'creating'
  AND EXISTS (
      SELECT 1 FROM product_progress progress
      WHERE progress.product_id = p.product_id
        AND progress.attributes_done
        AND progress.images_done
        AND progress.variants_done
        AND progress.shipping_done);

UPDATE product_creation_task_execution
SET status = 'COMPLETED', last_error = NULL, completed_at = now(), updated_at = now()
WHERE product_id = 'f483fd44-fa50-4d7e-8c6d-96c0bbe25670'
  AND task_type = 'VARIANTS'
  AND status = 'FAILED';

COMMIT;

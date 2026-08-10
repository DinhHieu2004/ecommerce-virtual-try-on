DO $$
BEGIN
    IF to_regclass('public.return_requests') IS NOT NULL THEN
        ALTER TABLE return_requests
            ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
END $$;

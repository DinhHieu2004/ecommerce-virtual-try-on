DO $$
BEGIN
    IF to_regclass('public.outbox_events') IS NOT NULL THEN
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS dead boolean NOT NULL DEFAULT false;
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0;
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz;
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS locked_at timestamptz;
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS sent_at timestamptz;
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS last_error varchar(2000);
        ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;

        UPDATE outbox_events
        SET next_attempt_at = COALESCE(next_attempt_at, created_at, CURRENT_TIMESTAMP)
        WHERE next_attempt_at IS NULL;

        ALTER TABLE outbox_events ALTER COLUMN next_attempt_at SET NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_marketing_outbox_due
            ON outbox_events (sent, dead, next_attempt_at, created_at);
    END IF;
END $$;

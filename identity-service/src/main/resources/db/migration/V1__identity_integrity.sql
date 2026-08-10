DO $$
BEGIN
    IF to_regclass('public.users') IS NOT NULL THEN
        CREATE UNIQUE INDEX IF NOT EXISTS uk_users_username ON users (username) WHERE username IS NOT NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS uk_users_email_lower ON users (lower(email)) WHERE email IS NOT NULL;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS version bigint NOT NULL DEFAULT 0;
    END IF;
    IF to_regclass('public.invalidated_token') IS NOT NULL THEN
        CREATE INDEX IF NOT EXISTS idx_invalidated_token_expiry ON invalidated_token (expiry_time);
    END IF;
END $$;

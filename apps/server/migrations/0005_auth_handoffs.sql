ALTER TABLE auth_accounts ADD COLUMN authorization_generation INTEGER NOT NULL DEFAULT 0
    CHECK (authorization_generation >= 0);
ALTER TABLE auth_accounts ADD COLUMN attempt_creation_cutoff INTEGER NOT NULL DEFAULT 0
    CHECK (attempt_creation_cutoff >= 0);

ALTER TABLE auth_attempts ADD COLUMN publication_marker BLOB
    CHECK (length(publication_marker) = 32);
ALTER TABLE auth_attempts ADD COLUMN verified_account_id TEXT REFERENCES auth_accounts (id);
ALTER TABLE auth_attempts ADD COLUMN account_authorization_generation INTEGER
    CHECK (account_authorization_generation >= 0);
ALTER TABLE auth_attempts ADD COLUMN provider_verified_at_ms INTEGER
    CHECK (provider_verified_at_ms >= created_at_ms);
ALTER TABLE auth_attempts ADD COLUMN csrf_digest BLOB CHECK (length(csrf_digest) = 32);
ALTER TABLE auth_attempts ADD COLUMN handoff_expires_at_ms INTEGER
    CHECK (handoff_expires_at_ms <= hard_expires_at_ms
        AND handoff_expires_at_ms > provider_verified_at_ms)
    CHECK (state NOT IN ('verified', 'ready') OR (
        verified_account_id IS NOT NULL
        AND account_authorization_generation IS NOT NULL
        AND provider_verified_at_ms IS NOT NULL
        AND csrf_digest IS NOT NULL
        AND handoff_expires_at_ms IS NOT NULL
    ));

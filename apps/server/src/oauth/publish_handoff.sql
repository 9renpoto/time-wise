UPDATE auth_attempts
SET state = 'verified',
    publication_marker = NULL,
    verified_account_id = (
        SELECT account_id FROM auth_identities WHERE provider = 'github' AND subject = ?3
    ),
    account_authorization_generation = (
        SELECT account.authorization_generation
        FROM auth_identities AS identity
        JOIN auth_accounts AS account ON account.id = identity.account_id
        WHERE identity.provider = 'github' AND identity.subject = ?3
    ),
    provider_verified_at_ms = ?4,
    csrf_digest = ?5,
    handoff_expires_at_ms = min(?4 + 300000, hard_expires_at_ms)
WHERE id = ?1 AND publication_marker = ?2 AND state = 'processing'
RETURNING verified_account_id

UPDATE auth_attempts
SET publication_marker = ?4,
    state = CASE WHEN purpose = 'reauthenticate' AND NOT EXISTS (
        SELECT 1
        FROM auth_sessions AS session
        JOIN auth_identities AS identity ON identity.account_id = session.account_id
        WHERE session.id = auth_attempts.target_session_id
          AND identity.provider = 'github' AND identity.subject = ?5
    ) THEN 'failed' ELSE 'processing' END
WHERE id = ?1
  AND generation = ?2
  AND state = 'processing'
  AND processing_marker = ?3
  AND publication_marker IS NULL
  AND browser_cookie_digest IS NOT NULL
  AND oauth_state_digest IS NULL
  AND encrypted_pkce_verifier IS NULL
  AND ?7 >= processing_started_at_ms
  AND ?7 <= ?6
  AND ?6 < processing_started_at_ms + 30000
  AND ?6 < hard_expires_at_ms
  AND (purpose = 'login' OR EXISTS (
      SELECT 1
      FROM auth_sessions AS session
      JOIN auth_accounts AS account ON account.id = session.account_id
      WHERE session.id = auth_attempts.target_session_id
        AND session.generation = ?2
        AND session.revoked_at_ms IS NULL
        AND ?6 >= session.issued_at_ms
        AND ?6 < session.idle_expires_at_ms
        AND ?6 < session.absolute_expires_at_ms
        AND auth_attempts.creation_order > account.attempt_creation_cutoff
  ))
  AND (purpose = 'reauthenticate' OR NOT EXISTS (
      SELECT 1
      FROM auth_identities AS identity
      JOIN auth_accounts AS account ON account.id = identity.account_id
      WHERE identity.provider = 'github' AND identity.subject = ?5
        AND auth_attempts.creation_order <= account.attempt_creation_cutoff
  ))
RETURNING state

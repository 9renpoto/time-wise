UPDATE auth_attempts
SET state = 'ready'
WHERE id = ?1
  AND generation = ?2
  AND state IN ('verified', 'ready')
  AND ?3 >= provider_verified_at_ms
  AND ?3 < handoff_expires_at_ms
  AND browser_cookie_digest = ?4
  AND csrf_digest = ?5
  AND EXISTS (
      SELECT 1 FROM auth_accounts AS account
      WHERE account.id = auth_attempts.verified_account_id
        AND account.authorization_generation = auth_attempts.account_authorization_generation
        AND auth_attempts.creation_order > account.attempt_creation_cutoff
  )
  AND (purpose = 'login' OR EXISTS (
      SELECT 1 FROM auth_sessions AS session
      WHERE session.id = auth_attempts.target_session_id
        AND session.account_id = auth_attempts.verified_account_id
        AND session.generation = ?2
        AND session.revoked_at_ms IS NULL
        AND ?3 >= session.issued_at_ms
        AND ?3 < session.idle_expires_at_ms
        AND ?3 < session.absolute_expires_at_ms
  ))
RETURNING id

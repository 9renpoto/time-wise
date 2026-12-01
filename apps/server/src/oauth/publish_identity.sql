INSERT INTO auth_identities (provider, subject, account_id)
SELECT 'github', ?3, ?4 FROM auth_attempts
WHERE id = ?1 AND publication_marker = ?2 AND state = 'processing'
  AND purpose = 'login'
  AND NOT EXISTS (
      SELECT 1 FROM auth_identities WHERE provider = 'github' AND subject = ?3
  )

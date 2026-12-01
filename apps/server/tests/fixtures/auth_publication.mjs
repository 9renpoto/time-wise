async function verify(db, migrations) {
  for (const migration of migrations) await db.exec(migration);
  const digest = (value) => new Uint8Array(32).fill(value);
  const equal = (actual, expected, label) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(label);
  };
  const seed = (id, marker, target = null) => db.prepare(`
    INSERT INTO auth_attempts (
      id, generation, client_profile_id, purpose, target_session_id, state,
      comparison_code, claim_challenge_digest, created_at_ms, browser_cookie_digest,
      processing_started_at_ms, processing_marker
    ) VALUES (?, 'current', 'synthetic-profile', ?, ?, 'processing',
      'ABCDE01234', ?, 1000, ?, 2000, ?)
  `).bind(id, target ? "reauthenticate" : "login", target, digest(99), digest(marker + 20), digest(marker)).run();
  const publish = async (id, claim, marker, subject, account, now = 3000, verified = 2500, generation = "current") => {
    const [reservation, , , handoff] = await db.batch([
      db.prepare(sql.reserve).bind(id, generation, digest(claim), digest(marker), subject, now, verified),
      db.prepare(sql.account).bind(id, digest(marker), subject, account),
      db.prepare(sql.identity).bind(id, digest(marker), subject, account),
      db.prepare(sql.publish).bind(id, digest(marker), subject, verified, digest(91)),
    ]);
    return [reservation.results[0]?.state ?? null, handoff.results[0]?.verified_account_id ?? null];
  };
  const confirm = (id, cookie, csrf, now = 4000, generation = "current") =>
    db.prepare(sql.confirm).bind(id, generation, now, digest(cookie), digest(csrf)).first("id");
  const state = (id) => db.prepare("SELECT state FROM auth_attempts WHERE id = ?").bind(id).first("state");
  const total = (table) => db.prepare(`SELECT count(*) AS n FROM ${table}`).first("n");

  await seed("first", 1);
  await seed("second", 2);
  await db.prepare("UPDATE auth_attempts SET encrypted_pkce_verifier = X'01' WHERE id = 'first'").run();
  equal(await publish("first", 1, 40, "1001", "unattached"), [null, null], "PKCE material must be erased before publication");
  await db.prepare("UPDATE auth_attempts SET encrypted_pkce_verifier = NULL WHERE id = 'first'").run();
  equal(await publish("first", 9, 40, "1001", "unattached"), [null, null], "Wrong processing marker");
  equal(await publish("first", 1, 40, "1001", "unattached", 32000), [null, null], "Exact processing deadline");
  equal(await publish("first", 1, 40, "1001", "unattached", 3000, 1999), [null, null], "Proof predates admission");
  equal(await publish("first", 1, 40, "1001", "unattached", 3000, 2500, "old"), [null, null], "Stale restore generation");
  equal(await total("auth_accounts"), 0, "Losing publication must not create accounts");

  const race = await Promise.all([
    publish("first", 1, 41, "1001", "candidate-a"),
    publish("first", 1, 42, "1001", "candidate-b"),
    publish("second", 2, 43, "1001", "candidate-c"),
  ]);
  const winners = race.filter(([, account]) => account !== null);
  equal(winners.length, 2, "One publication for each attempt");
  const account = winners[0][1];
  equal(winners.map((entry) => entry[1]), [account, account], "Both logins bind to the same account");
  equal(await total("auth_accounts"), 1, "No orphan account after contention");
  equal(await total("auth_identities"), 1, "The GitHub identity is unique");
  equal(await total("auth_sessions"), 0, "Publishing must not issue sessions");

  equal(await confirm("first", 22, 91), null, "Browser isolation");
  equal(await confirm("first", 21, 90), null, "CSRF isolation");
  equal(await confirm("first", 21, 91, 4000, "old"), null, "Confirmation rejects a stale restore generation");
  equal(await confirm("first", 21, 91, 302500), null, "Exact handoff deadline");
  equal(await confirm("first", 21, 91), "first", "Bound browser can confirm");
  equal(await confirm("first", 21, 91), "first", "Confirmation is idempotent");
  equal(await state("first"), "ready", "Confirmation moves the attempt to ready");
  equal(await db.prepare("SELECT handoff_expires_at_ms FROM auth_attempts WHERE id = 'first'").first("handoff_expires_at_ms"), 302500, "Confirmation must not extend expiry");

  await seed("cancelled", 3);
  equal(await db.prepare(sql.cancel).bind("cancelled", "current", 2700, digest(99)).first("id"), "cancelled", "Cancellation commits first");
  equal(await publish("cancelled", 3, 44, "1002", "unattached"), [null, null], "Cancellation must win");
  await seed("rollback", 4);
  let rolledBack = false;
  try {
    await publish("rollback", 4, 45, "0123", "rolled-back");
  } catch (error) {
    rolledBack = String(error).includes("CHECK constraint failed");
  }
  equal(rolledBack, true, "Constraint failure in a dependent statement");
  equal(await state("rollback"), "processing", "Failed batch must not advance the attempt");
  equal(await total("auth_accounts"), 1, "Failed batch must not retain the account");
  equal(await publish("rollback", 4, 45, "1002", "second-account"), ["processing", "second-account"], "Failed batch must not leave a reservation");

  await db.prepare(`
    INSERT INTO auth_sessions (
      id, account_id, generation, provider_verified_at_ms, issued_at_ms,
      idle_expires_at_ms, absolute_expires_at_ms
    ) VALUES ('original', ?, 'current', 1000, 1500, 9000, 10000)
  `).bind(account).run();
  await seed("mismatch", 5, "original");
  equal(await publish("mismatch", 5, 46, "1002", "unused"), ["failed", null], "Reauthentication does not switch accounts");
  equal(await state("mismatch"), "failed", "Identity mismatch is terminal");
  await seed("expired-session", 6, "original");
  equal(await publish("expired-session", 6, 47, "1001", "unused", 9000), [null, null], "Idle-expired target session is rejected");
  await seed("reauth", 7, "original");
  equal(await publish("reauth", 7, 48, "1001", "unused"), ["processing", account], "Same-account reauthentication publishes");
  await db.prepare("UPDATE auth_sessions SET revoked_at_ms = 3500 WHERE id = 'original'").run();
  equal(await confirm("reauth", 27, 91), null, "A revoked target session cannot confirm");

  await seed("before-logout", 8);
  await db.prepare(`
    UPDATE auth_accounts
    SET authorization_generation = 1, attempt_creation_cutoff = (SELECT max(creation_order) FROM auth_attempts)
    WHERE id = ?
  `).bind(account).run();
  equal(await publish("before-logout", 8, 49, "1001", "unused"), [null, null], "Global logout cutoff guards publication");
  equal(await confirm("second", 22, 91), null, "Global logout guards confirmation");
  await seed("after-logout", 9);
  equal(await publish("after-logout", 9, 50, "1001", "unused"), ["processing", account], "A new attempt can publish after global logout");
  equal(await confirm("after-logout", 29, 91), "after-logout", "A new attempt uses the current account generation");
  equal(await total("auth_accounts"), 2, "Reauthentication never creates accounts");

  return { verified: true };
}

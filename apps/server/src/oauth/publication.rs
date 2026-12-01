use worker::{d1::D1Type, Error, Result};

use super::{timestamp, OAuthAttempts};

/// A successful provider verification belonging to the winning callback.
pub struct VerifiedPublication<'a> {
    pub attempt_id: &'a str,
    pub processing_marker: &'a [u8; 32],
    /// Generate a fresh random marker for each submission of the D1 batch.
    pub publication_marker: &'a [u8; 32],
    pub github_subject: &'a str,
    pub candidate_account_id: &'a str,
    pub verified_at_ms: u64,
    pub csrf_digest: &'a [u8; 32],
}

/// The result of attempting to publish a verified identity and waiting handoff.
#[derive(Debug, PartialEq, Eq)]
pub enum Publication {
    Published { account_id: String },
    IdentityMismatch,
    Unavailable,
}

/// Proofs from the browser bound to this attempt.
pub struct HandoffConfirmation<'a> {
    pub attempt_id: &'a str,
    pub cookie_digest: &'a [u8; 32],
    pub csrf_digest: &'a [u8; 32],
}

impl OAuthAttempts<'_> {
    /// Commit account association and the waiting handoff in one guarded D1 batch.
    pub async fn publish(
        &self,
        publication: VerifiedPublication<'_>,
        now_ms: u64,
    ) -> Result<Publication> {
        let attempt = D1Type::Text(publication.attempt_id);
        let marker = D1Type::Blob(publication.publication_marker);
        let subject = D1Type::Text(publication.github_subject);
        let verified_at = timestamp(publication.verified_at_ms)?;
        let new_account = [
            &attempt,
            &marker,
            &subject,
            &D1Type::Text(publication.candidate_account_id),
        ];
        let results = self
            .db
            .batch(vec![
                self.db
                    .prepare(include_str!("reserve_publication.sql"))
                    .bind_refs([
                        &attempt,
                        &D1Type::Text(self.generation),
                        &D1Type::Blob(publication.processing_marker),
                        &marker,
                        &subject,
                        &timestamp(now_ms)?,
                        &verified_at,
                    ])?,
                self.db
                    .prepare(include_str!("publish_account.sql"))
                    .bind_refs(new_account)?,
                self.db
                    .prepare(include_str!("publish_identity.sql"))
                    .bind_refs(new_account)?,
                self.db
                    .prepare(include_str!("publish_handoff.sql"))
                    .bind_refs([
                        &attempt,
                        &marker,
                        &subject,
                        &verified_at,
                        &D1Type::Blob(publication.csrf_digest),
                    ])?,
            ])
            .await?;
        let [reservation, _, _, handoff] = results.as_slice() else {
            return Err(Error::RustError(
                "Unexpected D1 publication batch size".into(),
            ));
        };
        let reserved = reservation.results::<serde_json::Value>()?;
        match reserved.first().and_then(|row| row["state"].as_str()) {
            None if reserved.is_empty() => Ok(Publication::Unavailable),
            Some("failed") => Ok(Publication::IdentityMismatch),
            Some("processing") => handoff
                .results::<serde_json::Value>()?
                .first()
                .and_then(|row| row["verified_account_id"].as_str())
                .map(|account_id| Publication::Published {
                    account_id: account_id.to_owned(),
                })
                .ok_or_else(|| Error::RustError("D1 publication did not return an account".into())),
            _ => Err(Error::RustError("Unexpected D1 reservation state".into())),
        }
    }

    /// Persist browser confirmation after the caller validates the request origin.
    pub async fn confirm(&self, proof: HandoffConfirmation<'_>, now_ms: u64) -> Result<bool> {
        let confirmed: Option<String> = self
            .db
            .prepare(include_str!("confirm_handoff.sql"))
            .bind_refs(&[
                D1Type::Text(proof.attempt_id),
                D1Type::Text(self.generation),
                timestamp(now_ms)?,
                D1Type::Blob(proof.cookie_digest),
                D1Type::Blob(proof.csrf_digest),
            ])?
            .first(Some("id"))
            .await?;
        Ok(confirmed.is_some())
    }
}

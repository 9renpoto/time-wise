//! Validated, non-destructive deployment of the authentication foundation.

use serde_json::Value;
use std::{fs, path::Path, process::Command};
use time_wise_server::Configuration;

const MIGRATIONS: &str = "apps/server/migrations";

fn validate(value: &Value) -> Result<(), String> {
    Configuration::parse(
        value["AUTH_ORIGIN"].as_str().ok_or("missing origin")?,
        value["CLIENT_PROFILE_IDS"]
            .as_str()
            .ok_or("missing profiles")?,
    )
    .map_err(str::to_owned)?;
    if value.get("AUTH_DB") != Some(&Value::Null) {
        let id = value["AUTH_DB"].as_str().ok_or("missing AUTH_DB")?;
        if id.len() != 36
            || id.bytes().enumerate().any(|(i, c)| {
                if [8, 13, 18, 23].contains(&i) {
                    c != b'-'
                } else {
                    !c.is_ascii_hexdigit()
                }
            })
            || id == "00000000-0000-0000-0000-000000000000"
        {
            return Err("invalid AUTH_DB UUID".into());
        }
    }
    Ok(())
}

fn execute(
    config: &Value,
    confirmed_id: &str,
    output: Option<&Value>,
    mut run: impl FnMut(&[&str]) -> Result<(), String>,
) -> Result<(), String> {
    validate(config)?;
    if config["AUTH_DB"] != confirmed_id {
        return Err(
            "confirm the existing AUTH_DB UUID in deployment.json and on the command line".into(),
        );
    }
    if let Some(worker) = output {
        if worker["name"] != config["name"] || worker["env"]["AUTH_DB"]["id"] != confirmed_id {
            return Err("built Worker or AUTH_DB differs from deployment.json".into());
        }
    }
    run(&[
        "d1",
        "migrations",
        "apply",
        confirmed_id,
        "--dir",
        MIGRATIONS,
    ])?;
    if output.is_some() {
        run(&["deploy", "--prebuilt"])?;
    }
    Ok(())
}

fn has_migrations(directory: &Path) -> Result<bool, String> {
    let mut found = false;
    for entry in fs::read_dir(directory).map_err(|_| "cannot read migration directory")? {
        let entry = entry.map_err(|_| "cannot read migration entry")?;
        if entry
            .path()
            .extension()
            .is_some_and(|extension| extension == "sql")
        {
            if !entry
                .file_type()
                .map_err(|_| "cannot inspect migration")?
                .is_file()
            {
                return Err("migration must be a regular SQL file".into());
            }
            found = true;
        }
    }
    Ok(found)
}

fn read_json(path: &str) -> Result<Value, String> {
    serde_json::from_slice(&fs::read(path).map_err(|_| format!("cannot read {path}"))?)
        .map_err(|_| format!("invalid JSON in {path}"))
}

fn main() -> Result<(), String> {
    let config = read_json("deployment.json")?;
    validate(&config)?;
    if !has_migrations(Path::new(MIGRATIONS))? {
        return Err("missing authentication schema".into());
    }
    let args: Vec<_> = std::env::args().skip(1).collect();
    let (id, output) = match args.as_slice() {
        [command] if command == "check" => return Ok(()),
        [command, id] if command == "migrate" => (id, None),
        [command, id] if command == "deploy" => (
            id,
            Some(read_json(
                ".cloudflare/output/v1/workers/default/worker.config.json",
            )?),
        ),
        _ => return Err("usage: deployment check | migrate UUID | deploy UUID".into()),
    };
    execute(&config, id, output.as_ref(), |args| {
        let status = Command::new("node")
            .arg("node_modules/cf/bin/cf")
            .args(args)
            .status()
            .map_err(|_| "could not start cf")?;
        if status.success() {
            Ok(())
        } else {
            Err("cf failed; deployment stopped".into())
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    const ID: &str = "11111111-2222-4333-8444-555555555555";

    fn configuration() -> Value {
        json!({"name":"synthetic-auth","AUTH_ORIGIN":"https://auth.example.com","CLIENT_PROFILE_IDS":"[\"fork-v1\"]","AUTH_DB":ID})
    }

    #[test]
    fn invalid_settings_and_unconfirmed_targets_stop_before_migration() {
        for (key, value) in [
            ("AUTH_ORIGIN", "http://example.com"),
            ("CLIENT_PROFILE_IDS", "[]"),
            ("AUTH_DB", "not-an-id"),
            ("AUTH_DB", "00000000-0000-0000-0000-000000000000"),
        ] {
            let mut config = configuration();
            config[key] = json!(value);
            assert!(validate(&config).is_err());
        }
        let mut template = configuration();
        template["AUTH_DB"] = Value::Null;
        validate(&template).unwrap();
        assert!(execute(&template, ID, None, |_| panic!()).is_err());
        assert!(execute(&configuration(), "other", None, |_| panic!()).is_err());
        let wrong = json!({"name":"synthetic-auth","env":{"AUTH_DB":{"id":"other"}}});
        assert!(execute(&configuration(), ID, Some(&wrong), |_| panic!()).is_err());
    }

    #[test]
    fn only_successful_manual_update_deploys_after_migration() {
        let worker = json!({"name":"synthetic-auth","env":{"AUTH_DB":{"id":ID}}});
        for output in [None, Some(&worker)] {
            let mut calls = Vec::new();
            execute(&configuration(), ID, output, |args| {
                calls.push(args.join(" "));
                Ok(())
            })
            .unwrap();
            assert_eq!(
                calls[0],
                format!("d1 migrations apply {ID} --dir {MIGRATIONS}")
            );
            if output.is_some() {
                assert_eq!(calls[1..], ["deploy --prebuilt"]);
            } else {
                assert_eq!(calls.len(), 1);
            }
        }
        assert!(execute(&configuration(), ID, Some(&worker), |args| {
            assert_eq!(args[0], "d1");
            Err("failed migration".into())
        })
        .is_err());
    }

    #[test]
    fn scans_only_regular_sql_files_and_fails_on_missing_directory() {
        let directory = tempfile::tempdir().unwrap();
        assert!(!has_migrations(directory.path()).unwrap());
        fs::write(directory.path().join("README.md"), "schema is deferred").unwrap();
        assert!(!has_migrations(directory.path()).unwrap());
        fs::write(directory.path().join("0001_synthetic.sql"), "SELECT 1;").unwrap();
        assert!(has_migrations(directory.path()).unwrap());
        fs::create_dir(directory.path().join("0002_invalid.sql")).unwrap();
        assert!(has_migrations(directory.path()).is_err());
        assert!(has_migrations(&directory.path().join("missing")).is_err());
    }
}

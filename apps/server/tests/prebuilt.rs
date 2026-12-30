#![cfg(unix)]

use reqwest::{blocking::Client, redirect::Policy, Method, Url};
use serde_json::{json, Value};
use std::{
    fs,
    net::TcpListener,
    os::fd::OwnedFd,
    path::Path,
    process::{Child, Command, Stdio},
    time::Duration,
};

struct Workerd(Child);

impl Drop for Workerd {
    fn drop(&mut self) {
        let _ = self.0.kill();
        self.0.wait().expect("reap workerd");
    }
}

#[test]
#[ignore = "requires npm ci and the existing cf build output"]
fn prebuilt_worker_serves_discovery_with_auth_disabled() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let read = |path: &str| -> Value {
        serde_json::from_slice(&fs::read(root.join(path)).unwrap()).unwrap()
    };
    let settings = read("deployment.json");
    let worker = read(".cloudflare/output/v1/workers/default/worker.config.json");
    let db = &worker["env"]["AUTH_DB"];
    assert_eq!(db["type"], "d1");
    assert_eq!(db["id"], settings["AUTH_DB"]);

    // Hand off the listening socket on stdin. The kernel queues the first
    // request during startup, so the HTTP timeout also bounds readiness.
    let state = tempfile::tempdir().unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let mut server = Workerd(
        Command::new(root.join("node_modules/.bin/workerd"))
            .env_clear()
            .current_dir(&root)
            .args([
                "serve",
                ".",
                "--experimental",
                "--socket-fd",
                "http=0",
                "--data-dir",
            ])
            .arg(state.path())
            .stdin(Stdio::from(OwnedFd::from(listener)))
            .spawn()
            .unwrap(),
    );
    let client = Client::builder()
        .no_proxy()
        .redirect(Policy::none())
        .timeout(Duration::from_secs(10))
        .build()
        .unwrap();
    let mut request = |method, path: &str, status| {
        let response = client
            .request(method, format!("http://{addr}{path}"))
            .send()
            .unwrap_or_else(|error| panic!("{error}, workerd status: {:?}", server.0.try_wait()));
        assert_eq!(response.status().as_u16(), status, "{path}");
        let headers = response.headers();
        assert_eq!(headers["cache-control"], "no-store");
        assert_eq!(headers["content-type"], "application/json");
        assert!(!headers.contains_key("access-control-allow-origin"));
        assert!(!headers.contains_key("location"));
        response.json::<Value>().unwrap()
    };
    let origin = Url::parse(settings["AUTH_ORIGIN"].as_str().unwrap()).unwrap();
    let profiles: Value =
        serde_json::from_str(settings["CLIENT_PROFILE_IDS"].as_str().unwrap()).unwrap();
    assert_eq!(
        request(Method::GET, "/v1/auth/config", 200_u16),
        json!({
            "protocol_version": 1, "auth_origin": origin.origin().ascii_serialization(),
            "client_profile_ids": profiles
        })
    );
    for (method, path) in [
        (Method::POST, "/v1/auth/attempts"),
        (
            Method::GET,
            "/auth/github/callback?code=synthetic&state=synthetic",
        ),
    ] {
        assert_eq!(
            request(method, path, 503),
            json!({"error":"authentication_unavailable"})
        );
    }
}

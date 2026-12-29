import { readBuildOutput } from "@cloudflare/build-output-utils";
import { Miniflare } from "miniflare";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

test("the cf bundle serves discovery with authentication disabled", async (t) => {
  const settings = JSON.parse(await readFile("deployment.json", "utf8"));
  const { workers } = await readBuildOutput(process.cwd());
  const { config, bundleDir } = workers.default;
  assert.equal(config.env.AUTH_DB.type, "d1");
  assert.equal(config.env.AUTH_DB.id ?? null, settings.AUTH_DB);

  // Miniflare takes module contents instead of the build manifest's disk references.
  const { mainModule, modules } = config.manifest;
  for (const [name, module] of Object.entries(modules)) {
    module.contents = await readFile(join(bundleDir, name));
  }
  const runtime = new Miniflare({
    workers: [{ config: { ...config, manifest: { mainModule, modules } } }],
  });
  t.after(() => runtime.dispose());

  async function request(method, path, status) {
    const url = new URL(path, settings.AUTH_ORIGIN);
    const response = await runtime.dispatchFetch(url.href, {
      method,
      redirect: "manual",
    });
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("content-type"), "application/json");
    assert.equal(response.headers.has("access-control-allow-origin"), false);
    assert.equal(response.headers.has("location"), false);
    return response.json();
  }

  assert.deepEqual(await request("GET", "/v1/auth/config", 200), {
    protocol_version: 1,
    auth_origin: new URL(settings.AUTH_ORIGIN).origin,
    client_profile_ids: JSON.parse(settings.CLIENT_PROFILE_IDS),
  });
  const unavailable = { error: "authentication_unavailable" };
  assert.deepEqual(await request("POST", "/v1/auth/attempts", 503), unavailable);
  const callback = "/auth/github/callback?code=synthetic&state=synthetic";
  assert.deepEqual(await request("GET", callback, 503), unavailable);
});

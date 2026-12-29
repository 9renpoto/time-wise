import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const versionScript = resolve(".github/scripts/set-version.mjs");
const caskScript = resolve(".github/scripts/homebrew-cask.mjs");

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), "time-wise-release-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function run(script, args, cwd) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GH_REPO: "9renpoto/time-wise" },
  });
}

test("release tags must match all version sources", (t) => {
  const directory = fixture(t);
  mkdirSync(join(directory, "apps/desktop/src-tauri"), { recursive: true });
  for (const path of [
    "Cargo.toml",
    "Cargo.lock",
    "apps/desktop/src-tauri/tauri.conf.json",
  ]) {
    copyFileSync(path, join(directory, path));
  }
  assert.equal(run(versionScript, ["0.2.0"], directory).status, 0);
  assert.equal(
    run(versionScript, ["--check-tag", "v0.2.0"], directory).status,
    0,
  );
  assert.notEqual(
    run(versionScript, ["--check-tag", "v0.3.0"], directory).status,
    0,
  );
  assert.notEqual(run(versionScript, ["--check-tag"], directory).status, 0);
  writeFileSync(
    join(directory, "apps/desktop/src-tauri/tauri.conf.json"),
    '{"version":"0.3.0"}',
  );
  assert.notEqual(
    run(versionScript, ["--check-tag", "v0.2.0"], directory).status,
    0,
  );
});

const arm = "Time Wise_0.2.0_aarch64.dmg";
const intel = "Time Wise_0.2.0_x64.dmg";

test("cask restricts the checksummed release DMG to Apple Silicon", (t) => {
  const directory = fixture(t);
  writeFileSync(join(directory, arm), "arm");
  const result = run(caskScript, ["v0.2.0", directory]);
  assert.equal(result.status, 0, result.stderr);
  const digest = createHash("sha256").update("arm").digest("hex");
  assert.ok(result.stdout.includes(`sha256 "${digest}"`));
  assert.ok(
    result.stdout.includes(
      'url "https://github.com/9renpoto/time-wise/releases/download/v#{version}/Time%20Wise_0.2.0_aarch64.dmg"',
    ),
  );
  assert.match(result.stdout, /^  depends_on arch: :arm64$/m);
  assert.doesNotMatch(result.stdout, /intel|x64|:no_check/);
  assert.ok(result.stdout.includes('app "Time Wise.app"'));
});

for (const [scenario, files] of [
  ["missing", []],
  ["duplicate", [arm, "Other_0.2.0_aarch64.dmg"]],
  ["wrong version", ["Time Wise_0.3.0_aarch64.dmg"]],
  ["Intel only", [intel]],
  ["mixed architectures", [arm, intel]],
]) {
  test(`cask rejects invalid DMGs: ${scenario}`, (t) => {
    const directory = fixture(t);
    for (const file of files) writeFileSync(join(directory, file), "fixture");
    const result = run(caskScript, ["v0.2.0", directory]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
  });
}

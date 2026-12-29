#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [tag, directory] = process.argv.slice(2);
if (!/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(tag ?? "") || !directory) {
  throw new Error("Usage: homebrew-cask.mjs <vSemVer> <asset-directory>");
}
const version = tag.slice(1);
const repository = process.env.GH_REPO ?? "9renpoto/time-wise";
if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
  throw new Error("Invalid GitHub repository");
}
const dmgs = readdirSync(directory).filter((file) => file.endsWith(".dmg"));
if (dmgs.length !== 1 || !dmgs[0].endsWith(`_${version}_aarch64.dmg`)) {
  throw new Error(`Expected exactly one DMG ending in _${version}_aarch64.dmg`);
}
const [file] = dmgs;
const sha256 = createHash("sha256")
  .update(readFileSync(join(directory, file)))
  .digest("hex");

console.log(`cask "time-wise" do
  version "${version}"
  sha256 "${sha256}"

  url "https://github.com/${repository}/releases/download/v#{version}/${encodeURIComponent(file)}"
  name "Time Wise"
  desc "Track focused-application time and store usage history on your device"
  homepage "https://github.com/${repository}"

  depends_on arch: :arm64
  depends_on :macos

  app "Time Wise.app"
end`);

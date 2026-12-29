# Tag-based releases

Release tags are the publication boundary. Pushing `vMAJOR.MINOR.PATCH` builds
Windows installers and one macOS DMG for Apple Silicon. Tags must match
the versions in `Cargo.toml`, `Cargo.lock`, and the Tauri configuration. A
prerelease tag such as `v0.2.0-rc.1` publishes a GitHub prerelease and does not
update the stable Homebrew cask. Linux installers are not distributed.

## One-time Homebrew setup

1. Confirm the existing public `9renpoto/homebrew-tap` repository has an initial commit on
   its default branch. Homebrew calls this tap `9renpoto/tap`.
2. Create a fine-grained personal access token scoped to that repository with
   **Contents: read and write** permission. Add it to this application's Actions
   secrets as `HOMEBREW_TAP_TOKEN`. The application's `GITHUB_TOKEN` cannot write
   to another repository. Never commit the token.
3. To use another tap, set the Actions variable `HOMEBREW_TAP` to its full
   `owner/homebrew-name` repository name and adjust the documented install
   commands. Branch protection must permit the automation's cask commit.

The workflow updates `Casks/time-wise.rb` on the tap's default branch after a
stable release is published. The generator requires exactly one DMG ending in
`_<version>_aarch64.dmg` and records its SHA-256 and `depends_on arch: :arm64`.
Intel Macs are unsupported ([ADR 0012](adr/0012-apple-silicon-distribution.md)).
The generated cask is also attached to GitHub Releases.
The first successful stable release creates the cask; installation is available
only once that update completes.

The workflow currently has no Apple Developer signing or notarization setup.
Homebrew installation does not remove macOS Gatekeeper checks; distribution of
signed and notarized macOS builds requires that setup separately. The cask does
not disable quarantine or remove application history on uninstall.

## Check the DMG before tagging

1. In Actions, select **Verify Apple Silicon DMG** → **Run workflow** on the
   candidate branch. PRs changing that workflow also run it automatically.
2. On a physical Apple Silicon test Mac, download the `macos-arm64-<sha>`
   artifact in a browser within seven days. Extract it in Finder. Check
   `commit.txt` against the intended build (PR runs build the merge commit).
   In the extracted folder run `shasum -a 256 -c SHA256SUMS` and compare the
   digest with the workflow log. Stop on any mismatch.
3. Use a clean test account without an existing installation. Open the DMG,
   copy Time Wise to Applications and launch it in Finder. Keep quarantine
   and Gatekeeper defaults. Stop at any block. Record the run URL, commit,
   macOS version, copy result and first launch or exact warning in #328
   before deciding whether to tag. Verify Homebrew separately after release.

<details>
<summary>日本語</summary>

タグ作成前に Actions の **Verify Apple Silicon DMG** → **Run workflow** で
候補ブランチを選びます。このワークフローを変更する PR でも自動実行されます。
Apple Silicon 実機のブラウザで 7 日以内に `macos-arm64-<sha>` を取得し、Finder で
展開します。`commit.txt` が対象コミット（PR ではマージコミット）と一致することを
確認し、展開先で `shasum -a 256 -c SHA256SUMS` を実行して実行ログのハッシュとも
照合します。不一致なら中止します。

既存のインストールがない検証用アカウントで DMG を開き、アプリケーションに
コピーして Finder から起動します。隔離属性と Gatekeeper は既定のまま、ブロック時は
中止します。実行 URL、コミット、macOS 版、コピー結果、初回起動結果や警告文を
#328 に記録し、タグ作成の可否を判断します。公開後の Homebrew 導入は別途検証します。

</details>

## Prepare and publish

The scheduled **Bump version (cron)** workflow runs every Tuesday at 03:15 UTC
and calls **Bump version** to open or update a draft release-review PR on the
`release` branch with a minor version increment. **Bump version** can also be
started manually with a major, minor, or patch increment. These workflows prepare
versions and release notes; they do not create tags or publish releases.

Use the Bump PR to review the version changes and release notes, check CI, and
complete pre-release validation. Once the review is complete, mark the PR ready
and merge it into `main`. Then tag the merged version commit to publish.

To prepare the version changes locally instead:

```bash
node .github/scripts/set-version.mjs 0.2.0
node .github/scripts/set-version.mjs --check-tag v0.2.0
cargo fmt --all -- --check
cargo clippy --workspace -- -D warnings
cargo test --workspace
```

Once the version commit is on `main`, tag that commit and push the tag:

```bash
git switch main
git pull --ff-only origin main
git tag -a v0.2.0 -m 'Time Wise v0.2.0'
git push origin v0.2.0
```

The **Release** workflow validates versions, creates a draft with generated
release notes, uploads both platform builds, generates the cask, and
publishes only after all builds succeed. Stable releases become the latest
release. Prereleases do not. Release runs are serialized to prevent simultaneous
tap updates.

## Verify or recover

Check that the release contains Windows `.exe` and `.msi` installers, one
Apple Silicon `.dmg`, and `time-wise.rb`. Check the Homebrew job
and the cask commit in the tap, then verify installation on a physical Apple Silicon Mac:

```bash
brew tap 9renpoto/tap
brew update
brew install --cask 9renpoto/tap/time-wise
```

Compare `shasum -a 256` of the downloaded DMG with the cask checksum.
Keep Gatekeeper at its defaults and record installation and first launch
separately in #328, including any launch restriction.

<details>
<summary>日本語</summary>

Windows 版に加え、macOS 版は Apple Silicon 専用の DMG を 1 個配布します。
Intel Mac は対象外です。安定版で tap の更新を確認し、Cask のアーキテクチャ制限と
配布 DMG の SHA-256 を照合します。署名と公証は保留中です。Gatekeeper は既定のまま、
Apple Silicon 実機でのインストールと初回起動の結果を分け、制約も #328 に記録します。

</details>

If a build fails, the release stays in draft. Re-run the failed jobs, or run
**Release** manually with the existing tag to retry a draft. An already
published release is rejected by preparation to avoid overwriting public
assets. If only the tap update fails, fix the token or tap permissions and
re-run the failed Homebrew job in the original workflow run. Do not move a
published tag; prepare a new version for application fixes.

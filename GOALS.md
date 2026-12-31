# Project Goals

How success is measured, overall and per subsystem. Every goal has a metric,
a baseline, a target, a guardrail, and a measurement method. Ordering is
priority when goals conflict. Humans approve changes to project-level goals.

## Project goals

### G1 — Reliable, privacy-preserving desktop usage measurement

- **Metric:** Desktop (`time-wise-ui` + `time-wise`) automated test pass rate, zero-warning Clippy compliance, and Octocov coverage across `apps/**`.
- **Baseline:** 71 desktop tests (`time-wise-ui`: 13, `time-wise`: 58), Ubuntu/Windows CI passing on `main`, Octocov coverage `69.7%`, CI test execution time `2m45s` (measured 2026-12-31).
- **Target:** Standard: 100% pass rate on `cargo test --workspace` and Clippy (`-D rust_2018_idioms -D warnings`). Milestone: Octocov coverage `>= 75%` by the `v0.1.0` public release.
- **Guardrail:** Octocov CI test execution time `<= 4m00s`; `0` plaintext fallbacks for local history (ADR 0002); `0` window-title or URL collection (ADR 0001); `0` Clippy warnings.
- **Method:** `cargo fmt --all -- --check && cargo clippy --workspace --bins --tests --examples -- -D rust_2018_idioms -D warnings && cargo test --workspace`, published Octocov badges (`https://9renpoto.github.io/time-wise/badges/coverage.svg` and `test-time.svg`), and physical acceptance records.

### G2 — First public desktop release and Homebrew cask distribution (v0.1.0)

- **Metric:** Number of published stable GitHub Releases containing Windows `.exe`/`.msi`, macOS Apple Silicon `.dmg`, and checksummed `time-wise.rb`, plus physical Apple Silicon Homebrew cask installation verification (`#328`).
- **Baseline:** `0` published GitHub Releases (`gh release list` empty, measured 2026-12-31). The macOS release workflow and Homebrew cask are restricted to Apple Silicon (`ADR 0012`, `#342`), with a pre-tag verification DMG workflow (`verify-macos.yml`, `#346`). Tap write verification and physical Apple Silicon Gatekeeper verification remain pending in `#328`. `set-version.mjs --check` and `release.test.mjs` pass in CI.
- **Target:** `1` published stable release (`v0.1.0`) with verified `9renpoto/tap/time-wise` cask and Gatekeeper first-launch verification recorded in `#328` by the `v0.1.0` milestone.
- **Guardrail:** `0` version mismatches across `Cargo.toml`, `Cargo.lock`, and `tauri.conf.json`; `0` cask SHA-256 discrepancies; no overwriting of published release tags.
- **Method:** `gh release list --limit 5`, `node .github/scripts/set-version.mjs --check && node --test .github/scripts/release.test.mjs`, and physical Apple Silicon `brew install --cask 9renpoto/tap/time-wise` evidence in `#328`.

### G3 — End-to-end GitHub authentication across Cloudflare Worker and Desktop (#249)

- **Metric:** Completed delivery issues under `#249` (`#195`, `#196`, `#197`, `#199`, `#200`, `#201`, `#202`, `#203`, `#279`, plus D1 sub-issues `#313`, `#316`, `#317`) and end-to-end verification of login, handoff, and session lifecycle.
- **Baseline:** Foundation (`#194`, `#277`, `#278`) complete; `5` D1 migrations (`0001`–`0005`); `24` `time-wise-server` tests (`14` unit/example + `10` ignored D1/`celld`/prebuilt tests); `GET /v1/auth/config` returns `200`, while other auth routes fail closed with `503 authentication_unavailable`; `0/9` active delivery issues closed (measured 2026-12-31).
- **Target:** Complete all `#249` delivery issues with live HTTPS domain acceptance (`#279`) and physical Windows/macOS acceptance (`#203`) by the `#249` milestone.
- **Guardrail:** Fail-closed `503` on invalid config or primary failure; `0` secret/token leaks in logs or URLs; `0` plaintext credential fallbacks on OS store errors; full isolation from local usage history and its DB key (ADRs 0002, 0010); 100% pass rate on `npm run check:deployment && npm run deploy:dry-run` and `smoke` tests.
- **Method:** `gh issue list --state open --json number,title`, `cargo test -p time-wise-server --locked`, `npm run check:deployment && npm run deploy:dry-run`, `cargo test -p time-wise-server --locked --test smoke -- --ignored --test-threads=1`, and `#279`/`#203` acceptance records.

## Subsystem goals

### Desktop Native Shell & Encrypted Storage (`apps/desktop/src-tauri`) → serves G1, G3

- **Metric:** Native crate (`time-wise`) test pass rate covering measurement, SQLCipher persistence, OS credential storage, and upcoming deep-link/auth state management.
- **Baseline:** `58` unit/integration tests defined in `apps/desktop/src-tauri` (measured 2026-12-31).
- **Target:** Standard: 100% pass rate on `cargo test -p time-wise` and Clippy (`-D rust_2018_idioms -D warnings`) on Windows and macOS CI; add integration tests for every new auth/deep-link boundary.
- **Guardrail:** `0` plaintext history or credential fallbacks; `0` regressions in existing release bundle ID or history key namespace; `0` warnings under `-D rust_2018_idioms -D warnings`.
- **Method:** `cargo clippy -p time-wise --bins --tests --examples -- -D rust_2018_idioms -D warnings && cargo test -p time-wise`.

### Desktop Web UI (`apps/desktop/src`) → serves G1

- **Metric:** Leptos UI (`time-wise-ui`) test pass rate and clean Wasm bundle compilation.
- **Baseline:** `13` unit tests defined in `apps/desktop/src` (measured 2026-12-31); `trunk build` passes in CI.
- **Target:** Standard: 100% pass rate on `cargo test -p time-wise-ui` and clean `trunk build`.
- **Guardrail:** `0` raw refresh tokens, claim verifiers, or provider secrets exposed to frontend state/events (ADR 0010); `0` Clippy warnings.
- **Method:** `cargo clippy -p time-wise-ui --bins --tests --examples -- -D rust_2018_idioms -D warnings && cargo test -p time-wise-ui && (cd apps/desktop && trunk build)`.

### Cloudflare Worker Server & Deployment (`apps/server`, `cloudflare.config.ts`, `deployment.json`) → serves G3

- **Metric:** Server unit/example test pass rate, local D1/`celld` smoke pass rate, and repeatable deployment dry-run packaging.
- **Baseline:** `14` unit/example tests, `10` ignored D1/`celld`/prebuilt tests, and `5` numbered SQL migrations (`0001`–`0005`) (measured 2026-12-31).
- **Target:** Standard: 100% pass rate across unit, Clippy, deployment dry-run, and smoke checks on every server PR; add smoke coverage for each new D1 transition and HTTP route.
- **Guardrail:** `0` edits to already-applied migrations; `0` real secrets in checked-in `deployment.json`, `cloudflare.config.ts`, or synthetic fixtures; `0` non-`503` responses on misconfigured or disabled auth routes.
- **Method:** `cargo clippy -p time-wise-server --all-targets --locked -- -D rust_2018_idioms -D warnings && cargo test -p time-wise-server --locked && npm run check:deployment && npm run deploy:dry-run && cargo test --locked -p time-wise-server --test prebuilt -- --ignored && cargo test -p time-wise-server --locked --test smoke -- --ignored --test-threads=1`.

### Release Pipeline & Bilingual Documentation (`.github/`, `docs/`) → serves G2, G1

- **Metric:** Release script test pass rate, version consistency check, and clean Japanese/English mdBook builds.
- **Baseline:** `set-version.mjs --check` and `release.test.mjs` run in CI; `docs/src/` builds via `mdbook build docs` and `mdbook build docs/en` (measured 2026-12-31).
- **Target:** Standard: 100% pass rate on version/release script checks and both mdBook builds on every relevant change.
- **Guardrail:** `0` version drift across workspace manifests and Tauri config; `0` broken English/Japanese `<details>` alignment in updated documentation.
- **Method:** `node .github/scripts/set-version.mjs --check && node --test .github/scripts/release.test.mjs && mdbook build docs && mdbook build docs/en`.

## Met goals

Foundational milestones completed before `GOALS.md` was introduced:

- Core focused-application measurement, daily/weekly dashboard visualization, onboarding, tray, autostart, and full history deletion (ADR 0001), plus encrypted local SQLite persistence (`#181`).
- Rust Worker foundation (`time-wise-server`), `celld` local smoke harness, and reproducible self-hosting Cloudflare deployment template (`#194`, `#277`, `#278`).

<details>
<summary>日本語</summary>

# プロジェクト目標

全体およびサブシステムごとの成功指標を定義する。すべての目標は指標（Metric）、ベースライン（Baseline）、ターゲット（Target）、ガードレール（Guardrail）、計測方法（Method）の 5 項目を持つ。目標同士が衝突した場合は記載順を優先順位とする。プロジェクトレベル目標の変更には人間の承認が必要。

## プロジェクト目標

### G1 — 信頼性とプライバシー保護を備えたデスクトップ利用時間計測

- **指標:** デスクトップ側（`time-wise-ui` + `time-wise`）自動テスト通過率、Clippy ゼロ警告、および `apps/**` の Octocov カバレッジ。
- **ベースライン:** デスクトップ側テスト 71 件（`time-wise-ui`: 13、`time-wise`: 58）、`main` の Ubuntu/Windows CI 成功、Octocov カバレッジ `69.7%`、CI テスト実行時間 `2m45s`（2026-12-31 計測）。
- **ターゲット:** 標準: `cargo test --workspace` および Clippy（`-D rust_2018_idioms -D warnings`）通過率 100%。マイルストーン: `v0.1.0` 公開リリースまでに Octocov カバレッジ `>= 75%`。
- **ガードレール:** Octocov CI テスト実行時間 `<= 4m00s`、ローカル履歴の平文フォールバック `0` 件（ADR 0002）、ウィンドウタイトル・URL 収集 `0` 件（ADR 0001）、Clippy 警告 `0` 件。
- **計測方法:** `cargo fmt --all -- --check && cargo clippy --workspace --bins --tests --examples -- -D rust_2018_idioms -D warnings && cargo test --workspace`、公開 Octocov バッジ（`coverage.svg` / `test-time.svg`）、および実機受け入れ記録。

### G2 — 初回公開デスクトップリリースと Homebrew Cask 配信（v0.1.0）

- **指標:** Windows `.exe`/`.msi`、macOS Apple Silicon `.dmg`、SHA-256 検証済み `time-wise.rb` を含む公開済み安定版 GitHub Release 数、および Apple Silicon 実機での Homebrew Cask インストール検証（`#328`）。
- **ベースライン:** 公開済み GitHub Release `0` 件（`gh release list` 空、2026-12-31 計測）。macOS リリースワークフローと Homebrew Cask は Apple Silicon 専用化済み（`ADR 0012`, `#342`）で、タグ前検証 DMG ワークフロー（`verify-macos.yml`, `#346`）もある。tap 書き込み確認と Apple Silicon 実機での Gatekeeper 検証は `#328` で未完了。`set-version.mjs --check` と `release.test.mjs` は CI で通過中。
- **ターゲット:** `v0.1.0` マイルストーンまでに安定版リリース `1` 件を公開し、`9renpoto/tap/time-wise` の検証と Gatekeeper 初回起動確認を `#328` に記録する。
- **ガードレール:** `Cargo.toml`・`Cargo.lock`・`tauri.conf.json` 間のバージョン不一致 `0` 件、Cask SHA-256 不一致 `0` 件、公開済みリリースタグの上書き禁止。
- **計測方法:** `gh release list --limit 5`、`node .github/scripts/set-version.mjs --check && node --test .github/scripts/release.test.mjs`、および `#328` の Apple Silicon 実機 `brew install --cask 9renpoto/tap/time-wise` 検証記録。

### G3 — Cloudflare Worker とデスクトップ間のエンドツーエンド GitHub 認証（#249）

- **指標:** `#249` 配下のデリバリー Issue（`#195`, `#196`, `#197`, `#199`, `#200`, `#201`, `#202`, `#203`, `#279`、および D1 サブ Issue `#313`, `#316`, `#317`）の完了数と、ログイン・引き渡し・セッション管理のエンドツーエンド検証。
- **ベースライン:** 基盤（`#194`, `#277`, `#278`）完了済み、D1 マイグレーション `5` 件（`0001`–`0005`）、`time-wise-server` テスト `24` 件（通常 `14` + ignored D1/`celld`/prebuilt `10`）。`GET /v1/auth/config` は `200`、その他の認証ルートは `503 authentication_unavailable` で fail-closed。アクティブなデリバリー Issue は `0/9` 完了（2026-12-31 計測）。
- **ターゲット:** `#249` マイルストーンまでに全デリバリー Issue を完了し、公式 HTTPS ドメイン受け入れ（`#279`）と Windows/macOS 実機受け入れ（`#203`）を通過する。
- **ガードレール:** 設定不備・プライマリ障害時の fail-closed（`503`）、ログ・URL へのシークレット／トークン漏えい `0` 件、OS 資格情報ストア異常時の平文フォールバック `0` 件、ローカル利用履歴および履歴 DB 鍵との完全分離（ADR 0002, 0010）、`npm run check:deployment && npm run deploy:dry-run` および `smoke` テスト通過率 100%。
- **計測方法:** `gh issue list --state open --json number,title`、`cargo test -p time-wise-server --locked`、`npm run check:deployment && npm run deploy:dry-run`、`cargo test -p time-wise-server --locked --test smoke -- --ignored --test-threads=1`、および `#279`/`#203` 受け入れ記録。

## サブシステム目標

### Desktop Native Shell & Encrypted Storage (`apps/desktop/src-tauri`) → G1, G3 に寄与

- **指標:** 計測・SQLCipher 永続化・OS 資格情報ストア・今後の deep-link/認証状態管理をカバーする `time-wise` crate のテスト通過率。
- **ベースライン:** `apps/desktop/src-tauri` に `58` 件の単体／統合テスト（2026-12-31 計測）。
- **ターゲット:** 標準: Windows/macOS CI で `cargo test -p time-wise` および Clippy（`-D rust_2018_idioms -D warnings`）通過率 100%。新しい認証・deep-link 境界ごとに統合テストを追加する。
- **ガードレール:** 履歴・資格情報の平文フォールバック `0` 件、既存リリース bundle ID や履歴鍵名前空間の破壊 `0` 件、Clippy 警告 `0` 件。
- **計測方法:** `cargo clippy -p time-wise --bins --tests --examples -- -D rust_2018_idioms -D warnings && cargo test -p time-wise`。

### Desktop Web UI (`apps/desktop/src`) → G1 に寄与

- **指標:** Leptos UI（`time-wise-ui`）のテスト通過率と Wasm バンドルビルド成功。
- **ベースライン:** `apps/desktop/src` に `13` 件の単体テスト（2026-12-31 計測）、CI で `trunk build` 通過。
- **ターゲット:** 標準: `cargo test -p time-wise-ui` 通過率 100% および `trunk build` 成功。
- **ガードレール:** 生の refresh token・claim verifier・provider シークレットのフロントエンド状態/イベントへの露出 `0` 件（ADR 0010）、Clippy 警告 `0` 件。
- **計測方法:** `cargo clippy -p time-wise-ui --bins --tests --examples -- -D rust_2018_idioms -D warnings && cargo test -p time-wise-ui && (cd apps/desktop && trunk build)`。

### Cloudflare Worker Server & Deployment (`apps/server`, `cloudflare.config.ts`, `deployment.json`) → G3 に寄与

- **指標:** サーバー単体/example テスト通過率、ローカル D1/`celld` smoke 通過率、および再現可能な配置 dry-run パッケージ化。
- **ベースライン:** 単体/example テスト `14` 件、ignored D1/`celld`/prebuilt テスト `10` 件、番号付き SQL マイグレーション `5` 件（`0001`–`0005`）（2026-12-31 計測）。
- **ターゲット:** 標準: サーバー関連の全 PR で単体・Clippy・配置 dry-run・smoke 検証通過率 100%。新しい D1 遷移と HTTP ルートごとに smoke テストを追加する。
- **ガードレール:** 適用済みマイグレーションの編集 `0` 件、リポジトリ内 `deployment.json`・`cloudflare.config.ts`・合成 fixture への実シークレット混入 `0` 件、設定不備・無効化ルートでの非 `503` 応答 `0` 件。
- **計測方法:** `cargo clippy -p time-wise-server --all-targets --locked -- -D rust_2018_idioms -D warnings && cargo test -p time-wise-server --locked && npm run check:deployment && npm run deploy:dry-run && cargo test --locked -p time-wise-server --test prebuilt -- --ignored && cargo test -p time-wise-server --locked --test smoke -- --ignored --test-threads=1`。

### Release Pipeline & Bilingual Documentation (`.github/`, `docs/`) → G2, G1 に寄与

- **指標:** リリーススクリプトテスト通過率、バージョン整合性チェック、および日本語・英語 mdBook ビルド成功。
- **ベースライン:** CI で `set-version.mjs --check` と `release.test.mjs` を実行、`docs/src/` は `mdbook build docs` / `mdbook build docs/en` でビルド可能（2026-12-31 計測）。
- **ターゲット:** 標準: 関連変更ごとにバージョン・リリーススクリプト検証および日英 mdBook ビルド通過率 100%。
- **ガードレール:** ワークスペースマニフェストと Tauri 設定間のバージョン乖離 `0` 件、更新文書の英語/日本語 `<details>` ブロック不整合 `0` 件。
- **計測方法:** `node .github/scripts/set-version.mjs --check && node --test .github/scripts/release.test.mjs && mdbook build docs && mdbook build docs/en`。

## 達成済み目標

`GOALS.md` 導入前に完了済みの基盤マイルストーン:

- フォーカスアプリ計測・日別/週別ダッシュボード・オンボーディング・トレイ・自動起動・全履歴削除（ADR 0001）、および暗号化ローカル SQLite 永続化（`#181`）。
- Rust Worker 基盤（`time-wise-server`）、`celld` ローカル smoke ハーネス、および再現可能なセルフホスト Cloudflare 配置テンプレート（`#194`, `#277`, `#278`）。

</details>

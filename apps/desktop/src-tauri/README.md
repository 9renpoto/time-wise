# Desktop Native Backend (`time-wise`)

Native Tauri v2 backend for Time Wise, responsible for focused-application
measurement, system tray integration, encrypted local SQLite persistence, and
OS credential storage. The Leptos frontend lives in the parent
[`apps/desktop/`](../README.md) directory.

## Structure

- `src/platform/`: OS-specific adapters (`macos.rs`, `windows.rs`, `noop.rs`, `mod.rs`).
- `src/usage_recorder.rs`: Foreground-change recording and 30-second checkpointing.
- `src/usage_history.rs`: Encrypted SQLite (SQLCipher) persistence.
- `src/usage_queries.rs`: Daily and weekly usage aggregation queries.
- `src/app_identity.rs`: Product-level application identity resolution.
- `src/secure_storage.rs`: Device-local OS credential storage wrapper.
- `src/lib.rs`, `src/main.rs`: Tauri setup, tray menu, commands, and binary entry point.
- `capabilities/`, `tauri.conf.json`, `Info.plist.in`, `icons/`: Tauri permissions, configuration, macOS plist template, and app icons.
- `tests/`: Integration tests (`config.rs`, `tray.rs`).

## Constraints and conventions

- Supported v1 product targets are Windows and macOS. Linux is not a supported product target; keep OS-specific code isolated in `src/platform/` so the portable core remains testable in Ubuntu CI ([ADR 0001](../../../docs/adr/0001-track-focused-application-time.md)).
- Linux development requires `libwebkit2gtk-4.1-dev` and `libayatana-appindicator3-dev` (see root [`README.md`](../../../README.md) and `.github/workflows/ci.yml`).
- Local usage history is encrypted at rest with SQLCipher using device-local OS credential storage. Never fall back to plaintext on credential-store failures ([ADR 0002](../../../docs/adr/0002-encrypt-usage-data-end-to-end.md)), and preserve the existing release bundle ID and history key namespace ([ADR 0010](../../../docs/adr/0010-desktop-authentication-handoff.md)).
- Co-locate unit tests under `#[cfg(test)]`; integration tests belong in `tests/`. Keep tests deterministic and lightweight—mock IO when possible.

## Commands

```sh
cargo clippy -p time-wise --bins --tests --examples -- -D rust_2018_idioms -D warnings
cargo test -p time-wise
```

<details>
<summary>日本語</summary>

# デスクトップネイティブバックエンド（`time-wise`）

Time Wise のネイティブ Tauri v2 バックエンドです。フォーカスアプリの計測、システムトレイ連携、暗号化ローカル SQLite 永続化、OS 資格情報ストアを担当します。Leptos フロントエンドは親ディレクトリの [`apps/desktop/`](../README.md) にあります。

## 構成

- `src/platform/`: OS 固有アダプター（`macos.rs`, `windows.rs`, `noop.rs`, `mod.rs`）。
- `src/usage_recorder.rs`: 前面切替イベントによる記録と 30 秒チェックポイント保存。
- `src/usage_history.rs`: 暗号化 SQLite（SQLCipher）永続化。
- `src/usage_queries.rs`: 日別・週別の利用時間集計クエリ。
- `src/app_identity.rs`: 製品単位のアプリ識別解決。
- `src/secure_storage.rs`: 端末限定 OS 資格情報ストアのラッパー。
- `src/lib.rs`, `src/main.rs`: Tauri 初期化、トレイメニュー、コマンド、バイナリエントリポイント。
- `capabilities/`, `tauri.conf.json`, `Info.plist.in`, `icons/`: Tauri 権限、設定、macOS plist テンプレート、アイコン。
- `tests/`: 統合テスト（`config.rs`, `tray.rs`）。

## 制約と規約

- v1 の正式サポート対象は Windows と macOS です。Linux は製品サポート対象外とし、ポータブル中核を Ubuntu CI で検証できるよう OS 固有コードを `src/platform/` に閉じ込めます（[ADR 0001](../../../docs/adr/0001-track-focused-application-time.md)）。
- Linux 開発環境では `libwebkit2gtk-4.1-dev` と `libayatana-appindicator3-dev` が必要です（ルートの [`README.md`](../../../README.md) および `.github/workflows/ci.yml` を参照）。
- ローカル利用履歴は端末限定 OS 資格情報ストアの鍵を用いて SQLCipher で暗号化します。資格情報ストアの異常時に平文保存へ退避してはならず（[ADR 0002](../../../docs/adr/0002-encrypt-usage-data-end-to-end.md)）、既存の配布版 bundle ID と履歴鍵名前空間を維持します（[ADR 0010](../../../docs/adr/0010-desktop-authentication-handoff.md)）。
- 単体テストは `#[cfg(test)]` に同一ファイルで配置し、統合テストは `tests/` に置きます。テストは決定的かつ軽量に保ち、可能な限り IO をモックします。

## コマンド

```sh
cargo clippy -p time-wise --bins --tests --examples -- -D rust_2018_idioms -D warnings
cargo test -p time-wise
```

</details>

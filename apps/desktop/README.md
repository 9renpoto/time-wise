# Desktop UI (`time-wise-ui`)

Tauri v2 application root and Leptos CSR web frontend for Time Wise. The native
shell, tray integration, measurement engine, and encrypted local storage live in
[`src-tauri/`](src-tauri/README.md).

## Structure

- `src/domain/`: Frontend domain models (`app_identity`, `usage_session`, `usage_summary`).
- `src/application/`: Application services (`usage_dashboard`).
- `src/infrastructure/`: Tauri IPC bridge (`tauri_adapter`).
- `src/presentation/`: Leptos CSR views (`root`, `dashboard`, `onboarding`, `settings`).
- `styles.css`, `index.html`, `public/`, `Trunk.toml`: Styles, entry document, static assets, and Trunk configuration.
- `dist/`: Untracked frontend build output.

## Constraints and conventions

- Reuse existing services in `src/application/` and `src/infrastructure/` before adding new helpers.
- Follow BEM naming for CSS classes (for example, `app__startup-title`). Avoid inline styles except for dynamic values computed in Leptos.
- Never expose raw authentication refresh tokens, claim verifiers, or provider secrets to frontend state or events ([ADR 0010](../../docs/adr/0010-desktop-authentication-handoff.md)).
- Co-locate unit tests under `#[cfg(test)]` and keep them deterministic and lightweight.

## Commands

Run Tauri and Trunk commands from `apps/desktop/`:

```sh
trunk serve
trunk build
cargo tauri dev
cargo tauri build
```

Run Rust lint and unit tests from the repository root or this directory:

```sh
cargo clippy -p time-wise-ui --bins --tests --examples -- -D rust_2018_idioms -D warnings
cargo test -p time-wise-ui
```

<details>
<summary>日本語</summary>

# デスクトップ UI（`time-wise-ui`）

Time Wise の Tauri v2 アプリケーションルートおよび Leptos CSR フロントエンドです。ネイティブシェル、トレイ連携、計測処理、暗号化ローカル保存は [`src-tauri/`](src-tauri/README.md) にあります。

## 構成

- `src/domain/`: フロントエンドのドメインモデル（`app_identity`, `usage_session`, `usage_summary`）。
- `src/application/`: アプリケーションサービス（`usage_dashboard`）。
- `src/infrastructure/`: Tauri IPC ブリッジ（`tauri_adapter`）。
- `src/presentation/`: Leptos CSR ビュー（`root`, `dashboard`, `onboarding`, `settings`）。
- `styles.css`, `index.html`, `public/`, `Trunk.toml`: スタイル、エントリ HTML、静的アセット、Trunk 設定。
- `dist/`: 未追跡のフロントエンドビルド成果物。

## 制約と規約

- 新しいヘルパーを追加する前に、`src/application/` および `src/infrastructure/` の既存サービスを活用する。
- CSS クラス名は BEM に従う（例: `app__startup-title`）。Leptos で計算する動的な値を除き、インラインスタイルを避ける。
- 生の認証 refresh token、claim verifier、provider シークレットをフロントエンドの状態やイベントへ露出させない（[ADR 0010](../../docs/adr/0010-desktop-authentication-handoff.md)）。
- 単体テストは `#[cfg(test)]` に同一ファイルで配置し、決定的かつ軽量に保つ。

## コマンド

Tauri / Trunk コマンドは `apps/desktop/` から実行します。

```sh
trunk serve
trunk build
cargo tauri dev
cargo tauri build
```

Rust の lint と単体テストはリポジトリルートまたはこのディレクトリから実行します。

```sh
cargo clippy -p time-wise-ui --bins --tests --examples -- -D rust_2018_idioms -D warnings
cargo test -p time-wise-ui
```

</details>

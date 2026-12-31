# Repository Guidelines

## References
- Check [`PRINCIPLES.md`](PRINCIPLES.md) for design tradeoffs, [`GOALS.md`](GOALS.md) for success metrics and guardrails, and [`docs/adr/`](docs/adr/) / [`docs/glossary.md`](docs/glossary.md) for architecture decisions and terminology.
- Read each workspace member's README for local structure, constraints, and package commands: [`apps/desktop/README.md`](apps/desktop/README.md), [`apps/desktop/src-tauri/README.md`](apps/desktop/src-tauri/README.md), and [`apps/server/README.md`](apps/server/README.md). See also [`tools/celld/README.md`](tools/celld/README.md), [`docs/self-hosting.md`](docs/self-hosting.md), and [`docs/releasing.md`](docs/releasing.md) when working on those areas.

## Cross-Workspace Rules
- `rust-toolchain.toml` pins the Rust channel, components (`rustfmt`, `clippy`, `llvm-tools`), and `wasm32-unknown-unknown` target; do not rely on a local `rustup default`.
- Rust 2021, four-space indentation, ASCII unless legacy files require otherwise. Use `snake_case` for functions/modules, `PascalCase` for types/traits, and `SCREAMING_SNAKE_CASE` for constants. Sort manifests with `cargo sort -w`.
- Install `hk` 2.7.1 or newer and run `hk install`. `hk.pkl` defines project-specific Cargo checks (`cargo-sort`, `cargo-fmt`, and path-scoped pre-push `clippy`/`test`); shared linters live in the global `hk` configuration.
- For shared manifests, cross-package changes, or release validation, run:
  - `cargo fmt --all -- --check`
  - `cargo clippy --workspace --bins --tests --examples -- -D rust_2018_idioms -D warnings`
  - `cargo test --workspace`
  - `cargo doc --workspace --no-deps`
  - `node .github/scripts/set-version.mjs --check && node --test .github/scripts/release.test.mjs` (when touching versions or releases)
  - `mdbook build docs && mdbook build docs/en` (when touching `docs/src/`)
- Ignored tests in `apps/server/tests/smoke.rs` (Docker `celld` / local D1) and `apps/server/tests/prebuilt.rs` (`cf build` prebuilt Worker check) are excluded from default `cargo test --workspace`; run them explicitly when modifying server or deployment behavior.
- Follow Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`). PRs need a concise summary, related issues, and screenshots or GIFs for desktop UI changes. Record architectural decisions in `docs/adr/`.
- Never commit secrets or place real provider secrets in `deployment.json`, `cloudflare.config.ts`, or local synthetic configs. Never mount desktop usage history or cloud credentials into `tools/celld/fixture/`.

<details>
<summary>日本語</summary>

## 参照先
- 設計上のトレードオフは [`PRINCIPLES.md`](PRINCIPLES.md)、成功指標とガードレールは [`GOALS.md`](GOALS.md)、設計判断と用語は [`docs/adr/`](docs/adr/)・[`docs/glossary.md`](docs/glossary.md) を参照する。
- 各ワークスペースの構成・制約・パッケージ単位のコマンドは、それぞれの README を確認する: [`apps/desktop/README.md`](apps/desktop/README.md)、[`apps/desktop/src-tauri/README.md`](apps/desktop/src-tauri/README.md)、[`apps/server/README.md`](apps/server/README.md)。関連領域では [`tools/celld/README.md`](tools/celld/README.md)、[`docs/self-hosting.md`](docs/self-hosting.md)、[`docs/releasing.md`](docs/releasing.md) も参照する。

## ワークスペース共通ルール
- `rust-toolchain.toml` で Rust チャンネル・コンポーネント（`rustfmt`, `clippy`, `llvm-tools`）・`wasm32-unknown-unknown` ターゲットを固定する。ローカルの `rustup default` に依存しない。
- Rust 2021、インデント 4 スペース、既存ファイルが要求する場合を除き ASCII を使用する。関数/モジュールは `snake_case`、型/trait は `PascalCase`、定数は `SCREAMING_SNAKE_CASE`。マニフェストは `cargo sort -w` で整列する。
- `hk` 2.7.1 以降をインストールし、`hk install` を実行する。`hk.pkl` にはプロジェクト固有の Cargo チェック（`cargo-sort`, `cargo-fmt`, パス限定の pre-push `clippy`/`test`）を定義し、共通 linter はグローバル `hk` 設定から実行する。
- 共有マニフェスト・パッケージ横断変更・リリース検証では以下を実行する:
  - `cargo fmt --all -- --check`
  - `cargo clippy --workspace --bins --tests --examples -- -D rust_2018_idioms -D warnings`
  - `cargo test --workspace`
  - `cargo doc --workspace --no-deps`
  - `node .github/scripts/set-version.mjs --check && node --test .github/scripts/release.test.mjs`（バージョン・リリース変更時）
  - `mdbook build docs && mdbook build docs/en`（`docs/src/` 変更時）
- `apps/server/tests/smoke.rs`（Docker `celld` / ローカル D1）および `apps/server/tests/prebuilt.rs`（`cf build` 済み Worker 検証）の ignored テストは通常の `cargo test --workspace` から除外される。サーバーや配置の挙動を変更したときは明示的に実行する。
- Conventional Commits（`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`）に従う。PR には簡潔な要約、関連 Issue、およびデスクトップ UI 変更時のスクリーンショットまたは GIF を含める。設計判断は `docs/adr/` に記録する。
- シークレットをコミットせず、`deployment.json`、`cloudflare.config.ts`、ローカルの合成設定に実プロバイダーのシークレットを置かない。`tools/celld/fixture/` にデスクトップ利用履歴やクラウド資格情報をマウントしない。

</details>

<!-- shared-agents:start -->
## Documentation and GitHub language

Write repository documentation and GitHub pull-request and issue content in
English as the primary text. Include a matching Japanese translation in a closed-by-default
`<details>` block with `<summary>日本語</summary>`. Keep the English and
Japanese versions aligned when the content changes.

GitHub content includes pull-request and issue titles, descriptions, comments,
reviews, implementation notes, test reports, and follow-up items. For titles,
use English; put the Japanese translation in the corresponding description.
Keep technical names, commands, links, and code identifiers unchanged between
languages where possible.

Chat messages are outside this bilingual requirement. Use the language preferred
by the user; a matching translation or `<details>` block is not required in chat.

Keep source-code comments in English. Do not add Japanese comments to
production code or tests; explain Japanese-specific behavior in the bilingual
documentation or code-review text instead.

## Code Review Rules

### Review language

Write every authored GitHub review finding, review summary, and follow-up in
English, followed by a matching Japanese translation in that same comment's
closed-by-default `<details>` block with `<summary>日本語</summary>`. Apply this
to each inline comment individually; a bilingual PR description or a separate
summary does not substitute for translating the comment itself.

Keep finding titles in English and include their Japanese translation inside
the corresponding details block. Preserve the same severity, trigger, impact,
recommended action, code identifiers, and links in both languages. Before
submitting a review, check each authored comment and summary for both versions,
including a written no-findings summary. Do not invent findings to satisfy the
language format.

<details>
<summary>日本語</summary>

## ドキュメントとGitHubの言語

リポジトリのドキュメントとGitHubのプルリクエスト・Issueの内容は、英語を本文
として記載する。対応する日本語訳は、初期状態で閉じた`<details>`ブロック
内に`<summary>日本語</summary>`を付けて記載する。内容を変更した場合は、
英語と日本語を同時に更新する。

GitHubの内容には、プルリクエスト・Issueのタイトル、説明、コメント、レビュー、
実装メモ、テスト結果、フォローアップ項目を含める。タイトルは英語とし、
対応する日本語訳は説明本文に記載する。技術用語、コマンド、
リンク、コード識別子は、可能な限り両言語で変更せずに維持する。

チャット上のメッセージは、この日英併記ルールの対象外とする。ユーザーが希望する
言語を使い、チャットでは対応する翻訳や`<details>`ブロックを要求しない。

ソースコードのコメントは英語で残す。本番コードやテストに日本語のコメント
を追加せず、日本語固有の挙動は日英併記のドキュメントまたはコードレビュー
本文で説明する。

## コードレビュー規則

### レビューの言語

GitHubに投稿する各レビュー指摘・総評・追記は英語を本文とし、同じコメントの
初期状態で閉じた`<details>`ブロック（`<summary>日本語</summary>`）に対応する
日本語訳を付ける。各インラインコメントに個別に適用し、PR本文や別の総評が
日英併記であっても、そのコメント自身の翻訳の代わりにはしない。

指摘のタイトルは英語とし、対応するdetailsブロック内に日本語訳を含める。
重要度・発生条件・影響・推奨対応・コード識別子・リンクは両言語で揃える。
レビュー投稿前に、指摘なしと記述する総評も含め、各投稿コメントと総評に
両言語があることを確認する。言語形式を満たすために指摘を作り出さない。

</details>
<!-- shared-agents:end -->

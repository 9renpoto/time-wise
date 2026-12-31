# Design Principles

The durable decision rules for this project, in priority order. When two
principles conflict, the earlier one wins. Agents: load this file before
proposing options on any tradeoff. Humans approve changes to this file.

## P1 — Privacy minimization over richer analytics or convenience

**Rule:** When minimizing collected and retained data conflicts with richer analytics, convenience, or recovery features, we choose data minimization.
**Because:** Usage history strongly reflects daily behavior; only a design that avoids collecting sensitive details, sending plaintext, or holding operator decryption keys structurally prevents leaks and misuse.
**Example:** Time Wise does not collect window titles, URLs, browser tabs, or GitHub profile fields (login name, email, avatar). It retains only application-level usage time and the GitHub numeric ID, encrypts local history at rest, and provides no operator recovery key (ADRs 0001, 0002, 0005).
**Rejects:** Tracking browser URLs or window titles, merging accounts by email match, or adding an operator recovery backdoor for encrypted history.

## P2 — Fail closed over degraded availability

**Rule:** When security or consistency invariants under storage, configuration, or network uncertainty conflict with availability, we fail closed and require an explicit retry or a new attempt.
**Because:** Plaintext fallbacks, stale positive caches, replica reads, and blind automatic retries silently break encryption and one-time execution guarantees.
**Example:** Invalid configuration or a D1 primary outage returns `503` without falling back to caches or replicas. OS credential-store errors never fall back to plaintext files. Ambiguous claim or refresh responses are never retried automatically and never reissue lost secrets (ADRs 0008, 0009, 0010, 0011).
**Rejects:** Writing plaintext files when Keychain is unavailable, accepting cached positive auth results during a D1 outage, or automatically resending OAuth codes or refresh tokens after timeouts.

## P3 — Strict separation of trust boundaries over unified credentials

**Rule:** When separating external identity, application sessions, history-decryption keys, and environment/deployment namespaces conflicts with simplifying through unified tokens or shared storage, we choose strict separation.
**Because:** Merging boundaries lets a compromise, logout, or environment switch (development, release, or server change) leak into unrelated layers such as local history or another deployment.
**Example:** GitHub tokens are discarded after the callback and never reused as application sessions. Successful login alone never grants history decryption. Authentication credentials are partitioned by environment and origin and isolated from the local history database key and the Leptos WebView (ADRs 0002, 0004, 0005, 0009, 0010).
**Rejects:** Reusing a GitHub token as the desktop session, sharing the same store or namespace between the history DB key and auth tokens, switching server origin implicitly from a deep link, or passing raw refresh tokens to the Leptos UI.

## P4 — Explicit boundaries over speculative heuristics

**Rule:** When explicit user actions, strict allowlists, and deterministic OS or protocol boundaries conflict with heuristic inference, implicit normalization, or automatic switching, we choose explicit boundaries.
**Because:** Heuristics (input-idle timers, cross-OS app-name merging, non-canonical URI repair, silent session replacement) introduce false classifications and hide accuracy or security defects.
**Example:** Time Wise excludes only OS screen-lock and sleep intervals rather than guessing idleness from keyboard/mouse inactivity, avoiding exclusion of passive media viewing. Unidentified time remains `Unclassified` without retroactive reclassification. Non-canonical origins and URIs are rejected without normalization, and autostart, full history deletion, browser comparison confirmation, and account switching require explicit confirmation (ADRs 0001, 0002, 0010).
**Rejects:** Adding an input-inactivity idle exclusion timer, merging Windows and macOS apps by matching display names, or normalizing malformed callback URIs into accepted ones.

## P5 — Evidence-verified boundaries over speculative scope or assumed compatibility

**Rule:** When verifying each boundary directly (unit tests, local `celld`/D1, CI packaging, live Cloudflare HTTPS, and physical Windows/macOS devices) and narrowing scope to what is verified conflicts with expanding features on docs or local passes alone, we choose boundary-specific evidence and scoped delivery.
**Because:** OS events, Gatekeeper, deep links, D1 concurrency, and Wasm runtimes exhibit failure modes that documentation review or a single environment cannot expose.
**Example:** Passkey implementation was deferred in favor of GitHub authentication due to insufficient Wasm/verifier evidence (ADR 0004). Local `celld` passes never count as completion for `#279` live HTTPS or `#203` physical device acceptance (ADRs 0006, 0010, 0011). The initial macOS Homebrew cask release is scoped to Apple Silicon where physical verification is possible (ADR 0012, `#328`).
**Rejects:** Declaring production D1 restore or HTTPS acceptance complete from `celld` smoke tests alone, marking deep-link or Gatekeeper checks done without physical devices, or adopting an unverified Wasm cryptography stack.

## P6 — Self-hostable, operator-owned deployments over single-service lock-in

**Rule:** When keeping operator-owned Cloudflare deployments and forkable build-time callback profiles conflicts with simplifying around one hard-coded official host or scheme, we choose self-hostability and deployment independence.
**Because:** Users and fork maintainers should be able to inspect, operate, and isolate their own authentication infrastructure without relying on the official deployment.
**Example:** `AUTH_ORIGIN`, `CLIENT_PROFILE_IDS`, and the D1 binding are configured per deployment. Official domains (`9renpoto.win`) and official schemes remain defaults only; fork builds may replace both the desktop scheme and callback path (ADRs 0010, 0011).
**Rejects:** Hard-coding a single official auth hostname into the desktop binary, forcing forks onto the official URI scheme, or automatically sharing accounts across distinct deployments by GitHub ID.

## P7 — Portable Rust core with thin adapters over platform-coupled frameworks

**Rule:** When keeping a lean, portable Rust core behind thin OS and Worker adapters conflicts with adopting heavyweight frameworks or leaking platform APIs into core logic, we choose the portable core and minimal dependencies.
**Because:** Confining OS-specific code (`apps/desktop/src-tauri/src/platform/`) and Worker bindings (`apps/server`) to thin boundaries keeps Ubuntu/Windows/macOS CI fast and preserves Wasm/native maintainability.
**Example:** Ubuntu CI verifies the portable core even though Linux is not a product target (ADR 0001). `apps/server` uses no extra HTTP framework for foundation routes and keeps configuration/protocol logic testable in native Rust (ADR 0011). `hk.pkl` defines only project-specific checks (ADR 0007).
**Rejects:** Adding a heavyweight HTTP framework for foundation routes, leaking `objc2`, `windows`, or `worker::Env` types into core domain modules, or expanding speculatively into unsupported Linux desktop features.

## Changelog

- 2026-12-31 — Initial set of principles (P1–P7), distilled from ADRs 0001–0012 and approved by the maintainer.

<details>
<summary>日本語</summary>

# 設計原則

このプロジェクトの永続的な判断規則を優先順に記載する。2 つの原則が衝突した場合は、番号が若い方を優先する。エージェントはトレードオフの選択肢を提案する前にこのファイルを読み込む。変更には人間の承認が必要。

## P1 — より詳細な分析や利便性より、プライバシーとデータ最小化

**規則:** 収集・保持データの最小化が、より詳細な分析・利便性・復旧機能と衝突するときは、データ最小化を選ぶ。
**理由:** 利用履歴は日々の行動を強く表すため、最初から収集せず平文送信も運営者復号経路も持たない設計だけが漏えい・悪用を構造的に防げる。
**例:** ウィンドウタイトル・URL・ブラウザタブ・GitHub プロフィール（login 名・メール・アバター）を収集せず、アプリ単位の利用時間と GitHub 数値 ID のみを保持する。ローカル履歴は端末内で暗号化し、運営者向け復旧鍵を設けない（ADR 0001, 0002, 0005）。
**却下する提案:** ブラウザ URL / ウィンドウタイトル計測の追加、メール一致によるアカウント統合、運営者による履歴復旧バックドアの追加。

## P2 — 可用性の劣化維持より、Fail closed

**規則:** ストレージ・設定・通信の異常や不確実性のもとでセキュリティ／整合性の不変条件と可用性が衝突するときは、fail closed として処理を進めず明示的な再試行または新規試行を要求する。
**理由:** 平文退避・古いキャッシュ許可・レプリカ参照・盲目的な自動再送は、暗号保護や一回性（one-time）の保証を検知不能な形で破壊する。
**例:** 設定不正や D1 プライマリ障害時はキャッシュやレプリカへ退避せず `503` を返す。OS 資格情報ストア異常時に平文保存へ退避しない。応答喪失時の claim / refresh を自動再送せず秘密も再発行しない（ADR 0008, 0009, 0010, 0011）。
**却下する提案:** Keychain 失敗時の平文ファイル保存、D1 障害時の認証成功キャッシュ利用、タイムアウト後の OAuth code / refresh token 自動再送。

## P3 — 単一資格情報による統合より、信頼境界の厳密な分離

**規則:** 外部 ID・アプリセッション・履歴復号鍵・環境／配置先名前空間の分離が、単一トークンや共有ストレージによる単純化と衝突するときは、信頼境界の分離を選ぶ。
**理由:** 境界を統合すると、ある層の侵害・ログアウト・環境切替（開発版／配布版／接続先変更）が別の層（ローカル履歴や別配置先）へ波及する。
**例:** GitHub トークンは callback 後に破棄しアプリセッションとして使わない。ログイン成功だけでは履歴復号権限を与えない。認証資格情報は環境・origin 単位で分離し、ローカル履歴鍵や Leptos WebView から隔離する（ADR 0002, 0004, 0005, 0009, 0010）。
**却下する提案:** GitHub token のデスクトップセッション流用、履歴 DB 鍵と認証トークンの同一ストア／名前空間共有、deep-link によるサーバー origin の暗黙切替、Leptos UI への生 refresh token 受け渡し。

## P4 — 推測的なヒューリスティックより、明示的な境界

**規則:** 明示的なユーザー操作・厳密な許可リスト・決定論的な OS／プロトコル境界が、ヒューリスティック推定や暗黙の正規化・自動切替と衝突するときは、明示的な境界を選ぶ。
**理由:** 推定（無操作アイドル判定、OS 横断のアプリ名統合、非正規 URI の補正、暗黙のセッション置換）は誤判定を生み、精度やセキュリティの不具合を隠す。
**例:** 動画視聴や閲覧を誤除外しないよう入力無操作によるアイドル除外は行わず OS のロック／スリープ境界のみを使う。未識別時間は推測で遡及再分類せず `Unclassified` のまま残す。非正規 origin/URI は正規化せず拒否し、自動起動・全履歴削除・ブラウザ照合確認・アカウント切替には明示確認を必須にする（ADR 0001, 0002, 0010）。
**却下する提案:** キーボード／マウス無操作タイマーによるアイドル除外、表示名一致での Windows/macOS アプリ自動統合、不正形式 callback URI の自動正規化受理。

## P5 — 推測的なスコープ拡大や仮定した互換性より、境界ごとの実証拠

**規則:** 境界ごとの実検証（単体、ローカル `celld`/D1、CI パッケージング、実 Cloudflare HTTPS、Windows/macOS 実機）と検証済み範囲への絞り込みが、文書根拠やローカル通過のみでの機能拡大と衝突するときは、境界ごとの実証拠とスコープ限定を選ぶ。
**理由:** OS イベント、Gatekeeper、deep-link、D1 並行更新、Wasm ランタイムは仕様書や単一環境の成功だけでは露出しない固有の失敗を起こす。
**例:** Wasm/verifier の検証不足からパスキー実装を見送り GitHub 認証を選定した（ADR 0004）。`celld` ローカル通過を `#279` 実 HTTPS や `#203` 実機受け入れの完了とみなさない（ADR 0006, 0010, 0011）。初回 macOS Cask 配信を実機検証可能な Apple Silicon に限定する（ADR 0012, `#328`）。
**却下する提案:** `celld` smoke 成功のみでの本番 D1 復元・HTTPS 完了宣言、実機未検証での deep-link / Gatekeeper 完了扱い、未検証 Wasm 暗号スタックの採用。

## P6 — 単一サービスへのロックインより、セルフホスト可能で運用者が所有する配置

**規則:** 運用者所有の独立した Cloudflare 配置およびフォーク可能なビルド時 callback プロファイルの維持が、単一の公式ホスト名・スキームの固定による簡略化と衝突するときは、セルフホスト可能性と配置の独立性を選ぶ。
**理由:** 利用者やフォーク保守者が公式配置に依存せず自身の認証基盤を検査・運用・隔離できる設計を保つため。
**例:** `AUTH_ORIGIN`・`CLIENT_PROFILE_IDS`・D1 binding は配置ごとに設定し、公式ドメイン（`9renpoto.win`）と公式スキームは既定値にとどめ、フォークビルドではスキームと path の双方を自由に差し替え可能とする（ADR 0010, 0011）。
**却下する提案:** デスクトップバイナリへの単一公式認証ホスト名ハードコード、フォークに対する公式スキーム強制、別配置間での GitHub ID によるアカウント自動共有。

## P7 — プラットフォーム結合フレームワークより、薄いアダプターを持つポータブルな Rust 中核

**規則:** 依存を絞ったポータブルな Rust 中核と薄い OS／Worker アダプター分離が、多機能フレームワーク導入やプラットフォーム API の中核混入と衝突するときは、ポータブル中核と最小依存を選ぶ。
**理由:** OS 固有コード（`apps/desktop/src-tauri/src/platform/`）と Worker binding（`apps/server`）を境界に閉じ込めることで、Ubuntu/Windows/macOS CI での高速な検証と Wasm/ネイティブ保守性を維持できる。
**例:** Linux は製品対象外でもポータブル中核を Ubuntu CI で検証し（ADR 0001）、`apps/server` は基盤ルートに別 HTTP フレームワークを導入せず純粋 Rust の設定／プロトコル単体テストを維持し（ADR 0011）、`hk.pkl` はプロジェクト固有検査のみを持つ（ADR 0007）。
**却下する提案:** 基盤ルートのための大型 HTTP フレームワーク追加、`objc2`/`windows`/`worker::Env` 型の中核ドメインへの漏出、アダプター境界を超えた推測的な Linux デスクトップ対応。

## 変更履歴

- 2026-12-31 — ADR 0001–0012 から抽出した初期の設計原則（P1–P7）をメンテナー承認のうえで作成。

</details>

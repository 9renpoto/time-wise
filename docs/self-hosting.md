# Deploy the authentication foundation to Cloudflare

This deploys the Rust Worker and a deployment-owned D1 binding. Authentication
currently returns `503 authentication_unavailable`: GitHub login, authentication
tables, desktop handoff and sessions are implemented in later tasks. The button
starts setup; a successful build does not prove that login or HTTPS acceptance works.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2F9renpoto%2Ftime-wise)

## First installation

1. Use the button with a **new** Worker in your own account. Keep the repository
   root so the Rust workspace and lockfiles are present. Do not point a fresh
   template at an existing installation. No separate infrastructure project is required.
2. Keep the [Cloudflare defaults](https://developers.cloudflare.com/workers/platform/deploy-buttons/):
   `npx cf build`, `npx cf deploy --prebuilt` and `npx cf previews deploy`.
   Vite runs the pinned Rust bootstrap and worker-build before bundling JS/Wasm.
   The button does not use the package deploy script or prompt for binding values.
   `AUTH_DB: null` in deployment.json selects `bindings.d1()` for automatic
   provisioning. **No SQL runs during button deployment.** Authentication stays
   disabled, even if initialization fails. The example discovery origin is a placeholder.
3. In the Cloudflare dashboard, check the account, Worker name and its **AUTH_DB**
   binding. Open the bound D1 database and copy its UUID. Stop if the binding
   is absent or ambiguous. Never infer an ID from the Worker or database name.
4. Before pushing further changes, pause automatic production deployments.
   Clone your copy and set `name` to the actual Worker name and `AUTH_DB` to that
   UUID string in root `deployment.json`. Keep both in your deployment copy across
   upgrades. Never reset the ID to null, recreate the database, or overwrite it
   with template settings. Keep account IDs out of upstream contributions.
5. Set `AUTH_ORIGIN` to your canonical HTTPS origin (assigned workers.dev host or
   configured custom domain). Only an optional root slash is allowed, with no
   user info, query or fragment. Set `CLIENT_PROFILE_IDS` to a JSON-encoded
   array string of 1–16 distinct supported desktop IDs, each 1–64 ASCII letters,
   digits, dots, underscores or hyphens. Configure DNS and TLS separately.
   workers.dev is enabled, preview URLs and observability are disabled. For a
   custom-domain-only installation, disable workersDev in cloudflare.config.ts.

## Initialize D1 separately and update the Worker

Use Node.js 24 LTS, npm, curl and a native C linker/build toolchain. On Debian/Ubuntu,
install `build-essential pkg-config libssl-dev ca-certificates curl` first;
worker-build's native dependencies need OpenSSL development headers. Cloudflare's
[build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)
includes native build tools and OpenSSL development packages. No desktop
WebKit/Tauri dependencies are needed to build this Worker. The bootstrap installs
only the pinned Rust compiler and Wasm target when missing. Run from the repository
root, after cloning your own repository:

```sh
npm ci
npm run check:deployment
npm run deploy:dry-run
npx cf login
```

The first three commands are local checks. Confirm the selected Cloudflare
account before either remote command below. Set the shell variable
`AUTH_DB_UUID` to the UUID independently verified on the target Worker.

```sh
# Apply the schema only, without publishing a Worker.
npm run db:migrate -- "$AUTH_DB_UUID"

# Publish your settings or an update after applying any pending migrations.
npm run deploy -- "$AUTH_DB_UUID"
```

For an existing installation, skip the button and copy the existing Worker
name, D1 UUID, origin and profiles into deployment.json before updating.
The runner checks the supplied UUID against the file. The update also checks
the built Worker name and binding, applies `apps/server/migrations` through
`cf d1 migrations apply` and only then runs `cf deploy --prebuilt`. Keep the
existing `d1_migrations` history and SQL filenames. Never edit applied SQL.
A failure stops publication. Inspect migration history before retrying since
earlier files may already have applied. Use backward-compatible migrations
while the previous Worker is serving traffic.

Direct cf deployments and the button bypass this ordering. Keep automatic
production updates paused unless they enforce the same sequence. Future
authentication releases must migrate first and verify the required schema
version on the bound database before serving authenticated traffic. Missing,
stale or unreadable schema must keep authentication disabled.

## Prepare the identity-only GitHub App

Before provider implementation is activated, create a separate GitHub App for each
independent deployment/environment. Set its callback to the exact configured
origin followed by `/auth/github/callback`. Disable webhook delivery and do not
request repository/organization permissions or repository installation for login.
Use the authorization-code flow with state and PKCE S256, as specified in ADR 0005.

The App client ID is configuration; its client secret is a **runtime Worker secret**.
The authentication restore generation must also live outside D1 (ADR 0008).
Their binding names and consuming checks will be introduced with the provider and
persistence implementations. This foundation consumes neither, so the button does
not request or generate credentials that it cannot yet validate. Do not add secrets
to `deployment.json`, build variables, source files or logs. Once the consuming
bindings exist, set them through Cloudflare's Worker secret UI; do not put values on command lines or print them in evidence.
A D1 restore will require changing the external generation and reauthentication.

Before enabling real authentication, require validated schema/version, runtime
secrets, GitHub App/callback registration, enabled profile catalog, HTTPS origin
and restore generation. Implement those gates in the owning authentication tasks;
this deployment template deliberately cannot enable provider traffic.

## Verify each boundary

- **Local:** Rust tests, `npm run check:deployment`, `npm run deploy:dry-run` and
  celld smoke checks validate configuration/build/runtime behavior. Repeat the
  packaging command to check reproducibility without changing cloud data.
- **CI:** the Ubuntu job packages the same locked cf/SDK combination and
  runs the existing instrumented Rust tests. A passing check is packaging evidence.
- **Cloud deployment:** record the deployed revision, Worker and D1 binding names
  and successful deployment result. Inspect only secret names/presence.
- **HTTPS (#279):** request `GET /v1/auth/config` at the configured origin and check
  status 200, `Cache-Control: no-store`, protocol version 1, matching `auth_origin`
  and the intended `client_profile_ids`. Check a login attempt returns 503 and no
  provider redirect. Separately verify DNS/TLS and the App callback registration.
- **Login acceptance:** real provider, session and physical desktop tests belong
  to their implementation issues and #203. Discovery success does not complete them.

Forked desktop builds may choose their own build-time callback scheme/path and
profile definition (ADR 0010). Changing `AUTH_ORIGIN` does not change a desktop
callback URI. Official-app connection selection and the shared profile catalog are
implemented separately; do not advertise a working desktop login at this stage.

<details>
<summary>日本語</summary>

## 新規導入とD1初期化

1. 自分のアカウントで新しいWorkerを作る場合のみボタンを使う。別途インフラの準備は不要。
   Rust workspaceを含むリポジトリのルートで既定の `npx cf build`、`npx cf deploy --prebuilt`、
   `npx cf previews deploy` を使う。Viteから固定Rust・worker-buildを呼び、JSとWasmをまとめる。
2. 初回は `AUTH_DB: null` によりD1を自動作成する。設定値の質問はなく、サンプルのoriginで配置される。
   **ボタンではSQLを適用しない。** 初期化が失敗しても認証は無効のまま。
3. Cloudflareの画面でアカウントと対象Workerを確認し、AUTH_DBに紐づくD1を開いてUUIDを控える。
   名前から推測しない。不明なら中断する。次のpush前に本番の自動配置を停止する。
   既存環境ではボタンを使わず、既存Worker名・UUID・origin・profileを引き継ぐ。
4. 自分のコピーのルートにあるdeployment.jsonのnameとAUTH_DBに実際のWorker名とUUID文字列を設定し、
   更新時も維持する。nullに戻す、テンプレートで上書きする、DBを再作成・リセットする操作は禁止。
   AUTH_ORIGINはworkers.devまたは独自ドメインの正規HTTPS originとし、末尾の / 以外のパス、
   ユーザー情報、query、fragmentは含めない。CLIENT_PROFILE_IDSは対応する一意なID 1〜16件の
   JSON配列文字列とする。各IDは英数字・ピリオド・下線・ハイフンの1〜64文字。
   DNS/TLSは別途設定する。workers.devは有効、preview URLとobservabilityは無効。
   独自ドメイン限定ならcloudflare.config.tsのworkersDevを無効にする。
5. Node.js 24、npm、curl、Cビルド環境、OpenSSL開発ヘッダーを用意する。
   ルートで `npm ci`、`npm run check:deployment`、`npm run deploy:dry-run` を実行し、
   `npx cf login` 後に対象アカウントを再確認する。実際のUUIDをシェル変数AUTH_DB_UUIDに設定する。
6. D1のみの初期化は `npm run db:migrate -- "$AUTH_DB_UUID"`、設定反映と更新は
   `npm run deploy -- "$AUTH_DB_UUID"` を使う。UUID照合後、更新ではビルド結果のWorker名と
   bindingも確認し、SQL適用が成功した場合だけ公開する。既存のd1_migrations履歴とSQLを維持する。
   失敗時は適用済みの範囲を確認してから再試行する。稼働中の旧Workerとの互換性を保つ。

ボタンや直接のcf deployではこの順序を保証できない。同じ制御を導入するまで本番自動更新は停止する。
将来の認証有効化・更新では先にmigrationを適用し、対象DBのschema versionを検証することを必須とする。
未初期化・旧版・読取失敗では認証を無効に保つ。

## GitHub Appと秘密情報

独立した配置・環境ごとに認証専用GitHub Appを登録し、callbackをorigin配下の
/auth/github/callbackへ設定する。webhookを無効にし、repository/organization権限や
installationをlogin条件にしない。ADR 0005のcode/state/PKCE S256に従う。
client secretはruntime Worker secret、restore generationはD1外へ保存する。
これらのbinding名・検証はprovider/保存実装時に導入する。未使用の秘密をこのbuttonで
生成・要求しない。source・deployment.json・build変数・logへ秘密を置かず、実装後に
Cloudflareのsecret UIで登録する。証拠には存在だけを記録する。
DB復元時は外部generation変更と再認証が必要。
schema・secret・App登録・profile catalog・HTTPS・generationの全検証が有効化条件になる。
現時点には認証の有効化flagはなく、設定済みでもprovider通信は始まらない。

## 検証の境界

localはRust test・設定check・dry-run・celld、CIは同じlocked依存によるpackage検証。
dry-runを繰り返してもcloud dataは変更しない。cloud配置はrevision・Worker/D1 bindingと
成功結果、HTTPSは#279でconfigの200/no-store/version/origin/profileとloginの503を確認する。
DNS/TLS・App callback登録は別途確認する。実login/session/実機受け入れは後続task/#203。
forkのdesktop callback scheme/pathはbuild時に任意設定でき、server originとは別の設定。
公式appの接続先選択と共有profile catalogは別途実装する。

</details>

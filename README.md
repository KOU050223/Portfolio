# KOUのPortfolioサイト

Astro（完全SSG）+ Cloudflare Workers Static Assets で構築したポートフォリオサイトです。
開発ツールチェーン（テスト・リント・フォーマット・タスク実行・コミットフック）は [Vite+ (`vp`)](https://viteplus.dev/) で統合管理しています。

## セットアップ

[Vite+](https://viteplus.dev/guide/) をインストールしたうえで依存関係をインストールします。

```bash
vp install
```

`vp install` 時に `vp config` が実行され、`.vite-hooks/pre-commit` によるコミット前チェック（`vp staged`）が自動で有効になります。

## コマンド

```bash
# 開発サーバー起動
vp run dev

# 静的サイトビルド（dist/ に出力）
vp run build

# Astro プレビュー
vp run preview

# Cloudflare Workers ローカルプレビュー
vp run preview:cf

# Cloudflare Workers へデプロイ
vp run deploy

# 品質チェック（フォーマット・リント・TypeScript 型チェック一括）
vp check
vp check --fix

# 個別チェック
vp lint
vp fmt
vp run typecheck

# テスト
vp test
vp test run
vp run test:coverage

# ステージング済みファイルのチェック
vp staged
```

## デプロイ（Cloudflare Workers + GitHub Actions）

`main` ブランチへの push、毎日 2 回（JST 0:00 / 12:00）の定期実行、または GitHub Actions の手動実行（`workflow_dispatch`）で自動ビルド・デプロイされます。

GitHub Repository Secrets に以下を登録してください。

- `NOTION_API_KEY`
- `NOTION_PROJECTS_DATA_SOURCE_ID`
- `NOTION_CAREER_DATA_SOURCE_ID`
- `CLOUDFLARE_API_TOKEN`（Cloudflare ダッシュボードの「Edit Cloudflare Workers」テンプレート等で発行。カスタムドメイン設定のため Workers Scripts: Edit / Workers Routes: Edit / Zone: Read 等を含む権限が必要）
- `CLOUDFLARE_ACCOUNT_ID`

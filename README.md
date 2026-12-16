# KOUのPortfolioサイト

Astro（完全SSG）+ Cloudflare Workers Static Assets で構築したポートフォリオサイトです。

## コマンド

```bash
# 開発サーバー起動
npm run dev

# 静的サイトビルド（dist/ に出力）
npm run build

# Astro プレビュー
npm run preview

# Cloudflare Workers ローカルプレビュー
npm run preview:cf

# Cloudflare Workers へデプロイ
npm run deploy

# 品質チェック
npm run lint
npm run format:check
npm run typecheck
npm run test:run
```

## デプロイ（Cloudflare Workers + GitHub Actions）

`main` ブランチへの push、毎日 2 回（JST 0:00 / 12:00）の定期実行、または GitHub Actions の手動実行（`workflow_dispatch`）で自動ビルド・デプロイされます。

GitHub Repository Secrets に以下を登録してください。

- `NOTION_API_KEY`
- `NOTION_PROJECTS_DATA_SOURCE_ID`
- `NOTION_CAREER_DATA_SOURCE_ID`
- `CLOUDFLARE_API_TOKEN`（Cloudflare ダッシュボードの「Edit Cloudflare Workers」テンプレート等で発行。カスタムドメイン設定のため Workers Scripts: Edit / Workers Routes: Edit / Zone: Read 等を含む権限が必要）
- `CLOUDFLARE_ACCOUNT_ID`

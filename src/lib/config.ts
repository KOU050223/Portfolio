// 環境変数の設定と管理
function resolveEnv(processVal: string | undefined, metaVal: string | undefined): string {
  if (processVal !== undefined) return processVal;
  return metaVal ?? "";
}

export const config = {
  notion: {
    apiKey: resolveEnv(process.env.NOTION_API_KEY, import.meta.env?.NOTION_API_KEY),
    projectsDataSourceId: resolveEnv(
      process.env.NOTION_PROJECTS_DATA_SOURCE_ID,
      import.meta.env?.NOTION_PROJECTS_DATA_SOURCE_ID,
    ),
    careerDataSourceId: resolveEnv(
      process.env.NOTION_CAREER_DATA_SOURCE_ID,
      import.meta.env?.NOTION_CAREER_DATA_SOURCE_ID,
    ),
  },

  github: {
    token: resolveEnv(process.env.GITHUB_TOKEN, import.meta.env?.GITHUB_TOKEN),
  },

  // 開発環境での設定
  isDevelopment: resolveEnv(process.env.NODE_ENV, import.meta.env?.MODE) === "development",

  // 本番・プレビュービルド時は Notion 設定不足や取得失敗をエラーとしてビルドを止める
  requireNotion: resolveEnv(process.env.REQUIRE_NOTION, import.meta.env?.REQUIRE_NOTION) === "true",

  isProjectsConfigValid() {
    return !!(this.notion.apiKey && this.notion.projectsDataSourceId);
  },
  isCareerConfigValid() {
    return !!(this.notion.apiKey && this.notion.careerDataSourceId);
  },
};

if (config.isDevelopment && !config.notion.apiKey) {
  console.warn("警告: NOTION_API_KEY が設定されていません。");
}

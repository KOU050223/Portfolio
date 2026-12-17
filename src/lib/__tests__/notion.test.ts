import { describe, it, expect, vi, afterEach } from "vite-plus/test";

const queryMock = vi.fn();

vi.mock("@notionhq/client", () => ({
  Client: class {
    dataSources = { query: queryMock };
  },
  isFullPage: () => true,
}));

const importNotion = async () => {
  vi.resetModules();
  return import("@/lib/notion");
};

describe("notion データ取得と REQUIRE_NOTION", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    queryMock.mockReset();
  });

  it("REQUIRE_NOTION 未設定時は Notion 設定不足でも空配列を返す", async () => {
    vi.stubEnv("REQUIRE_NOTION", "");
    vi.stubEnv("NOTION_API_KEY", "");
    vi.stubEnv("NOTION_PROJECTS_DATA_SOURCE_ID", "");
    vi.stubEnv("NOTION_CAREER_DATA_SOURCE_ID", "");

    const { getProjects, getCareer } = await importNotion();
    await expect(getProjects()).resolves.toEqual([]);
    await expect(getCareer()).resolves.toEqual([]);
  });

  it("REQUIRE_NOTION=true で設定不足ならエラーを投げる", async () => {
    vi.stubEnv("REQUIRE_NOTION", "true");
    vi.stubEnv("NOTION_API_KEY", "");
    vi.stubEnv("NOTION_PROJECTS_DATA_SOURCE_ID", "");
    vi.stubEnv("NOTION_CAREER_DATA_SOURCE_ID", "");

    const { getProjects, getCareer } = await importNotion();
    await expect(getProjects()).rejects.toThrow("REQUIRE_NOTION=true");
    await expect(getCareer()).rejects.toThrow("REQUIRE_NOTION=true");
  });

  it("REQUIRE_NOTION=true で Notion API が失敗したらエラーを伝播する", async () => {
    vi.stubEnv("REQUIRE_NOTION", "true");
    vi.stubEnv("NOTION_API_KEY", "test-key");
    vi.stubEnv("NOTION_PROJECTS_DATA_SOURCE_ID", "proj-ds");
    vi.stubEnv("NOTION_CAREER_DATA_SOURCE_ID", "career-ds");
    vi.spyOn(console, "error").mockImplementation(() => {});
    queryMock.mockRejectedValue(new Error("Notion API 503"));

    const { getProjects, getCareer } = await importNotion();
    await expect(getProjects()).rejects.toThrow("Notion API 503");
    await expect(getCareer()).rejects.toThrow("Notion API 503");
  });

  it("REQUIRE_NOTION 未設定時は Notion API が失敗しても空配列を返す", async () => {
    vi.stubEnv("REQUIRE_NOTION", "");
    vi.stubEnv("NOTION_API_KEY", "test-key");
    vi.stubEnv("NOTION_PROJECTS_DATA_SOURCE_ID", "proj-ds");
    vi.stubEnv("NOTION_CAREER_DATA_SOURCE_ID", "career-ds");
    vi.spyOn(console, "error").mockImplementation(() => {});
    queryMock.mockRejectedValue(new Error("Notion API 503"));

    const { getProjects, getCareer } = await importNotion();
    await expect(getProjects()).resolves.toEqual([]);
    await expect(getCareer()).resolves.toEqual([]);
  });
});

import { describe, it, expect } from "vite-plus/test";
import { PROFILE } from "@/lib/profile";

describe("PROFILE 定数", () => {
  it("表示名・肩書き・Twitterハンドル・アバター画像が定義されている", () => {
    expect(PROFILE.name).toBe("魚住 紘平");
    expect(PROFILE.role).toBe("Software Engineer");
    expect(PROFILE.twitterHandle).toBe("@uomikou_0223");
    expect(PROFILE.avatarImage).toBe("/tinkani.png");
  });

  it("サイト情報が定義されている", () => {
    expect(PROFILE.siteTitle).toBe("魚住 紘平 | ウオミーのポートフォリオサイト");
    expect(PROFILE.siteName).toBe("魚住 紘平 Portfolio");
    expect(PROFILE.siteUrl).toBe("https://portfolio.uomi.dev");
    expect(PROFILE.siteDomain).toBe("portfolio.uomi.dev");
  });

  it("説明文が定義されている", () => {
    expect(PROFILE.description).toContain("魚住紘平のポートフォリオサイト");
    expect(PROFILE.ogDescription).toBe("福岡工業大学情報工学科在籍のフルスタック開発者");
  });

  it("技術タグが定義されている", () => {
    expect(PROFILE.techTags).toEqual(["TypeScript", "React", "hono", "ReactNative(Expo)"]);
  });
});

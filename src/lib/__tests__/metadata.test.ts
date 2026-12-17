import { describe, it, expect } from "vite-plus/test";
import { createCareerMetadata, createPageMetadata, createProjectMetadata } from "@/lib/metadata";
import { PROFILE } from "@/lib/profile";

describe("createPageMetadata()", () => {
  it("ページパスを canonical と og:url に設定する", () => {
    const metadata = createPageMetadata({
      path: "/career",
      title: "キャリア",
      description: "説明文",
    });

    expect(metadata.canonical).toBe("/career");
    expect(metadata.canonicalUrl).toBe(`${PROFILE.siteUrl}/career`);
    expect(metadata.openGraph).toMatchObject({
      url: "/career",
      absoluteUrl: `${PROFILE.siteUrl}/career`,
      title: `キャリア | ${PROFILE.name}`,
      description: "説明文",
    });
  });

  it("title 省略時はサイトデフォルトタイトルになる", () => {
    const metadata = createPageMetadata({ path: "/" });
    expect(metadata.title).toBe(PROFILE.siteTitle);
  });

  it("og:type のデフォルトは website", () => {
    const metadata = createPageMetadata({
      path: "/hobby",
      title: "趣味",
      description: "説明文",
    });

    expect(metadata.openGraph.type).toBe("website");
  });

  it("og:type に article を指定できる", () => {
    const metadata = createPageMetadata({
      path: "/career/some-id",
      title: "タイトル",
      description: "説明文",
      type: "article",
    });

    expect(metadata.openGraph.type).toBe("article");
  });

  it("デフォルトの OG 情報（siteName・locale・画像）を含む", () => {
    const metadata = createPageMetadata({
      path: "/skill",
      title: "技術スタック",
      description: "説明文",
    });

    expect(metadata.openGraph).toMatchObject({
      siteName: PROFILE.siteName,
      locale: "ja_JP",
      image: {
        path: "/og/default.png",
        url: `${PROFILE.siteUrl}/og/default.png`,
        width: 1200,
        height: 630,
        type: "image/png",
      },
    });
    expect(metadata.twitter.imageUrl).toBe(`${PROFILE.siteUrl}/og/twitter.png`);
  });
});

describe("createCareerMetadata()", () => {
  it("キャリア詳細ページ専用の canonical・og:url・動的 OGP 画像を設定する", () => {
    const metadata = createCareerMetadata({
      id: "career-1",
      title: "インターン参加",
      description: "キャリアの説明文",
    });

    expect(metadata.canonical).toBe("/career/career-1");
    expect(metadata.openGraph).toMatchObject({
      url: "/career/career-1",
      type: "article",
      image: {
        path: "/og/career/career-1.png",
        url: `${PROFILE.siteUrl}/og/career/career-1.png`,
      },
    });
    expect(metadata.twitter.imageUrl).toBe(`${PROFILE.siteUrl}/og/career/career-1.png`);
  });
});

describe("createProjectMetadata()", () => {
  it("作品詳細ページ専用の canonical・og:url・動的 OGP 画像を設定する", () => {
    const metadata = createProjectMetadata({
      id: "project-1",
      title: "作品A",
      description: "作品の説明文",
    });

    expect(metadata.canonical).toBe("/production/project-1");
    expect(metadata.openGraph).toMatchObject({
      url: "/production/project-1",
      type: "article",
      image: {
        path: "/og/production/project-1.png",
        url: `${PROFILE.siteUrl}/og/production/project-1.png`,
      },
    });
    expect(metadata.twitter.imageUrl).toBe(`${PROFILE.siteUrl}/og/production/project-1.png`);
  });
});

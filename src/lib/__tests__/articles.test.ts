import { describe, expect, it, vi } from "vite-plus/test";
import {
  ARTICLE_SOURCES,
  getAllArticles,
  getLatestArticles,
  parseArticles,
  parseNoteTags,
  parseSizuTags,
  type ArticleSource,
} from "@/lib/articles";

const qiita: ArticleSource = {
  name: "Qiita",
  profileUrl: "https://qiita.com/KOU050223",
  feedUrl: "https://qiita.com/KOU050223/feed",
  format: "atom",
};

const note: ArticleSource = {
  name: "note",
  profileUrl: "https://note.com/kou050223",
  feedUrl: "https://note.com/kou050223/rss",
  format: "rss",
};

const qiitaFeed = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>Qiita の記事</title>
    <link rel="alternate" type="text/html" href="https://qiita.com/KOU050223/items/abc"/>
    <published>2026-11-16T09:00:00+09:00</published>
  </entry>
</feed>`;

const noteFeed = `<?xml version="1.0"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><item>
  <title><![CDATA[note の記事 & メモ]]></title>
  <link>https://note.com/kou050223/n/abc</link>
  <pubDate>Tue, 17 Nov 2026 09:00:00 +0900</pubDate>
  <media:thumbnail>https://assets.st-note.com/img/example.png</media:thumbnail>
</item></channel></rss>`;

describe("parseArticles", () => {
  it("Atom の公開日時と記事 URL を取得する", () => {
    expect(parseArticles(qiitaFeed, qiita)).toEqual([
      {
        title: "Qiita の記事",
        url: "https://qiita.com/KOU050223/items/abc",
        publishedAt: "2026-11-16T09:00:00+09:00",
        source: "Qiita",
        tags: [],
      },
    ]);
  });

  it("RSS の CDATA タイトルをそのまま取得する", () => {
    expect(parseArticles(noteFeed, note)).toEqual([
      {
        title: "note の記事 & メモ",
        url: "https://note.com/kou050223/n/abc",
        publishedAt: "Tue, 17 Nov 2026 09:00:00 +0900",
        source: "note",
        tags: [],
        imageUrl: "https://assets.st-note.com/img/example.png",
      },
    ]);
  });

  it("https 以外のサムネイル URL は無視する", () => {
    const feed = `<rss xmlns:media="http://search.yahoo.com/mrss/"><channel><item><title>記事</title><link>https://note.com/kou050223/n/abc</link><pubDate>Tue, 17 Nov 2026 09:00:00 +0900</pubDate><media:thumbnail>http://evil.example.com/x.png</media:thumbnail></item></channel></rss>`;
    expect(parseArticles(feed, note)[0].imageUrl).toBeUndefined();
  });

  it("不正な記事 URL と日付を表示対象から除外する", () => {
    const feed = `<rss><channel><item><title>危険なリンク</title><link>javascript:alert(1)</link><pubDate>Tue, 17 Nov 2026 09:00:00 +0900</pubDate></item><item><title>日付なし</title><link>https://note.com/kou050223/n/abc</link></item></channel></rss>`;
    expect(parseArticles(feed, note)).toEqual([]);
  });
});

describe("parseSizuTags", () => {
  it("__NEXT_DATA__ からタグ名を重複・空文字を除いて取得する", () => {
    const html = `<!doctype html><html><body><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(
      {
        props: {
          pageProps: {
            tags: [
              { id: 1, name: "AI" },
              { id: 2, name: " 個人開発 " },
              { id: 3, name: "AI" },
              { id: 4, name: "   " },
              { id: 5, name: 123 },
            ],
          },
        },
      },
    )}</script></body></html>`;

    expect(parseSizuTags(html)).toEqual(["AI", "個人開発"]);
  });

  it("__NEXT_DATA__ がない場合や壊れた JSON の場合は空配列を返す", () => {
    expect(parseSizuTags("<html><body>no script</body></html>")).toEqual([]);
    expect(
      parseSizuTags('<script id="__NEXT_DATA__" type="application/json">{broken</script>'),
    ).toEqual([]);
  });
});

describe("parseNoteTags", () => {
  it("JSON-LD の BlogPosting.keywords からタグ名を重複・空文字を除いて取得する", () => {
    const html = `<!doctype html><html><head><script type="application/ld+json">${JSON.stringify({
      "@context": "http://schema.org",
      "@graph": [
        { "@type": "BreadcrumbList", itemListElement: [] },
        {
          "@type": "BlogPosting",
          keywords: "運営, 交流 ,運営, ,サークル",
        },
      ],
    })}</script></head></html>`;

    expect(parseNoteTags(html)).toEqual(["運営", "交流", "サークル"]);
  });

  it("keywords が配列形式でも取得し、JSON-LD 不在や不正 JSON は無視する", () => {
    const html = `<script type="application/ld+json">{broken</script><script type="application/ld+json">${JSON.stringify(
      {
        "@type": "BlogPosting",
        keywords: ["AI", " 個人開発 ", "", 123],
      },
    )}</script>`;

    expect(parseNoteTags(html)).toEqual(["AI", "個人開発"]);
    expect(parseNoteTags("<html><body>no json-ld</body></html>")).toEqual([]);
  });
});

describe("getLatestArticles", () => {
  it("投稿数の多い配信元だけで一覧が埋まらない", async () => {
    const busyFeed = `<rss><channel>
      <item><title>最新</title><link>https://note.com/kou050223/n/new</link><pubDate>Wed, 18 Nov 2026 09:00:00 +0900</pubDate></item>
      <item><title>次</title><link>https://note.com/kou050223/n/next</link><pubDate>Tue, 17 Nov 2026 09:00:00 +0900</pubDate></item>
      <item><title>その次</title><link>https://note.com/kou050223/n/third</link><pubDate>Mon, 16 Nov 2026 09:00:00 +0900</pubDate></item>
    </channel></rss>`;
    const fetcher = vi.fn(
      async (url: string) =>
        new Response(url === note.feedUrl ? busyFeed : qiitaFeed, { status: 200 }),
    );

    const articles = await getLatestArticles([note, qiita], fetcher, 3);

    expect(articles.map((article) => article.title)).toEqual(["最新", "次", "Qiita の記事"]);
  });

  it("取得できた記事を新しい順に並べ、失敗した配信元は飛ばす", async () => {
    const fetcher = vi.fn(async (url: string) => {
      if (url === qiita.feedUrl) return new Response(qiitaFeed, { status: 200 });
      if (url === note.feedUrl) return new Response(noteFeed, { status: 200 });
      throw new Error("feed unavailable");
    });

    const articles = await getLatestArticles(
      [qiita, { ...note, name: "sizu.me", feedUrl: "https://sizu.me/uomi/rss" }, note],
      fetcher,
      2,
    );

    expect(articles.map((article) => article.title)).toEqual([
      "note の記事 & メモ",
      "Qiita の記事",
    ]);
  });

  it("Qiita API にだけある記事も取得する", async () => {
    const qiitaSource = ARTICLE_SOURCES.find((source) => source.name === "Qiita");
    expect(qiitaSource).toBeDefined();
    const apiJson = JSON.stringify([
      {
        title: "APIだけの記事",
        url: "https://qiita.com/KOU050223/items/def",
        created_at: "2026-11-17T09:00:00+09:00",
        updated_at: "2026-11-17T09:00:00+09:00",
        tags: [{ name: "Cloudflare" }],
      },
      {
        title: "Qiita の記事",
        url: "https://qiita.com/KOU050223/items/abc",
        created_at: "2026-11-16T09:00:00+09:00",
        updated_at: "2026-11-16T09:00:00+09:00",
        tags: [{ name: "CloudRun" }],
      },
    ]);
    const fetcher = vi.fn(async (url: string) => {
      if (url === qiitaSource?.feedUrl) return new Response(qiitaFeed, { status: 200 });
      if (url.includes("api/v2")) {
        return new Response(apiJson, { status: 200, headers: { "total-count": "2" } });
      }
      return new Response("not found", { status: 404 });
    });

    const articles = await getLatestArticles([qiitaSource!], fetcher, 10);

    expect(articles.map((article) => article.title)).toEqual(["APIだけの記事", "Qiita の記事"]);
    expect(articles[0].tags).toEqual(["Cloudflare"]);
  });

  it("Qiita API の2ページ目以降も取得する", async () => {
    const qiitaSource = ARTICLE_SOURCES.find((source) => source.name === "Qiita");
    expect(qiitaSource).toBeDefined();
    const firstPageItems = Array.from({ length: 100 }, (_, index) => ({
      title: `1ページ目の記事${index + 1}`,
      url: `https://qiita.com/KOU050223/items/page1-${index + 1}`,
      created_at: "2026-11-16T09:00:00+09:00",
      updated_at: "2026-11-16T09:00:00+09:00",
      tags: [],
    }));
    const secondPageItems = [
      {
        title: "101件目の記事",
        url: "https://qiita.com/KOU050223/items/page2-101",
        created_at: "2026-11-15T09:00:00+09:00",
        updated_at: "2026-11-15T09:00:00+09:00",
        tags: [],
      },
    ];
    const fetcher = vi.fn(async (url: string) => {
      if (url === qiitaSource?.feedUrl) {
        return new Response(`<feed xmlns="http://www.w3.org/2005/Atom"></feed>`, { status: 200 });
      }
      if (url.includes("api/v2")) {
        const page = new URL(url).searchParams.get("page");
        const items = page === "2" ? secondPageItems : firstPageItems;
        return new Response(JSON.stringify(items), {
          status: 200,
          headers: { "total-count": "101" },
        });
      }
      return new Response("not found", { status: 404 });
    });

    const articles = await getLatestArticles([qiitaSource!], fetcher, 101);

    expect(articles).toHaveLength(101);
    expect(articles.some((article) => article.title === "101件目の記事")).toBe(true);
  });

  it("Qiita API が失敗してもフィードの記事は残す", async () => {
    const qiitaSource = ARTICLE_SOURCES.find((source) => source.name === "Qiita");
    expect(qiitaSource).toBeDefined();
    const fetcher = vi.fn(async (url: string) => {
      if (url === qiitaSource?.feedUrl) return new Response(qiitaFeed, { status: 200 });
      if (url.includes("api/v2")) return new Response("rate limited", { status: 429 });
      return new Response("not found", { status: 404 });
    });

    const articles = await getLatestArticles([qiitaSource!], fetcher, 5);

    expect(articles[0].title).toBe("Qiita の記事");
    expect(articles[0].tags).toEqual([]);
  });
});

describe("getAllArticles", () => {
  it("記事一覧用には配信元の全記事を返す", async () => {
    const items = Array.from({ length: 12 }, (_, index) => {
      const number = index + 1;
      const pubDate = new Date(Date.UTC(2026, 0, 20 - index)).toUTCString();
      return `<item><title>記事${number}</title><link>https://note.com/kou050223/n/${number}</link><pubDate>${pubDate}</pubDate></item>`;
    }).join("");
    const fetcher = vi.fn(
      async () => new Response(`<rss><channel>${items}</channel></rss>`, { status: 200 }),
    );
    const articles = await getAllArticles([note], fetcher);

    expect(articles).toHaveLength(12);
    expect(articles[0].title).toBe("記事1");
    expect(articles[11].title).toBe("記事12");
  });

  it("sizu.me の各記事ページからタグを補足し、失敗した記事はタグなしで残す", async () => {
    const sizuSource = ARTICLE_SOURCES.find((source) => source.name === "sizu.me");
    expect(sizuSource).toBeDefined();

    const sizuFeed = `<rss version="2.0"><channel>
      <item>
        <title>タグあり記事</title>
        <link>https://sizu.me/uomi/posts/post-1</link>
        <pubDate>Thu, 10 Dec 2026 20:09:16 GMT</pubDate>
      </item>
      <item>
        <title>取得失敗する記事</title>
        <link>https://sizu.me/uomi/posts/post-2</link>
        <pubDate>Wed, 09 Dec 2026 20:09:16 GMT</pubDate>
      </item>
      <item>
        <title>通信例外になる記事</title>
        <link>https://sizu.me/uomi/posts/post-3</link>
        <pubDate>Tue, 08 Dec 2026 20:09:16 GMT</pubDate>
      </item>
    </channel></rss>`;

    const post1Html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
      props: {
        pageProps: {
          tags: [
            { id: 1, name: "ログ" },
            { id: 2, name: "備忘録" },
            { id: 3, name: "アウトプット" },
          ],
        },
      },
    })}</script>`;

    const fetcher = vi.fn(async (url: string) => {
      if (url === sizuSource?.feedUrl) return new Response(sizuFeed, { status: 200 });
      if (url === "https://sizu.me/uomi/posts/post-1") {
        return new Response(post1Html, { status: 200 });
      }
      if (url === "https://sizu.me/uomi/posts/post-2") {
        return new Response("internal error", { status: 500 });
      }
      throw new Error("network error");
    });

    const articles = await getAllArticles([sizuSource!], fetcher);

    expect(articles).toEqual([
      {
        title: "タグあり記事",
        url: "https://sizu.me/uomi/posts/post-1",
        publishedAt: "Thu, 10 Dec 2026 20:09:16 GMT",
        source: "sizu.me",
        tags: ["ログ", "備忘録", "アウトプット"],
      },
      {
        title: "取得失敗する記事",
        url: "https://sizu.me/uomi/posts/post-2",
        publishedAt: "Wed, 09 Dec 2026 20:09:16 GMT",
        source: "sizu.me",
        tags: [],
      },
      {
        title: "通信例外になる記事",
        url: "https://sizu.me/uomi/posts/post-3",
        publishedAt: "Tue, 08 Dec 2026 20:09:16 GMT",
        source: "sizu.me",
        tags: [],
      },
    ]);
  });

  it("note の各記事ページからタグを補足し、失敗した記事はタグなしで残す", async () => {
    const noteSource = ARTICLE_SOURCES.find((source) => source.name === "note");
    expect(noteSource).toBeDefined();

    const feed = `<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
      <item>
        <title>タグありnote</title>
        <link>https://note.com/kou050223/n/n1</link>
        <pubDate>Fri, 04 Dec 2026 05:20:18 +0900</pubDate>
        <media:thumbnail>https://assets.st-note.com/img/example.png</media:thumbnail>
      </item>
      <item>
        <title>取得失敗note</title>
        <link>https://note.com/kou050223/n/n2</link>
        <pubDate>Thu, 03 Dec 2026 05:20:18 +0900</pubDate>
      </item>
    </channel></rss>`;

    const n1Html = `<script type="application/ld+json">${JSON.stringify({
      "@context": "http://schema.org",
      "@graph": [{ "@type": "BlogPosting", keywords: "サークル,交流,運営" }],
    })}</script>`;

    const fetcher = vi.fn(async (url: string) => {
      if (url === noteSource?.feedUrl) return new Response(feed, { status: 200 });
      if (url === "https://note.com/kou050223/n/n1") return new Response(n1Html, { status: 200 });
      return new Response("not found", { status: 404 });
    });

    const articles = await getAllArticles([noteSource!], fetcher);

    expect(articles).toEqual([
      {
        title: "タグありnote",
        url: "https://note.com/kou050223/n/n1",
        publishedAt: "Fri, 04 Dec 2026 05:20:18 +0900",
        source: "note",
        tags: ["サークル", "交流", "運営"],
        imageUrl: "https://assets.st-note.com/img/example.png",
      },
      {
        title: "取得失敗note",
        url: "https://note.com/kou050223/n/n2",
        publishedAt: "Thu, 03 Dec 2026 05:20:18 +0900",
        source: "note",
        tags: [],
      },
    ]);
  });
});

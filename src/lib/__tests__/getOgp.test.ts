import { afterEach, describe, it, expect, vi } from "vite-plus/test";
import { getOgpImage, isValidUrl, parseOgpImage } from "@/lib/getOgp";

describe("isValidUrl()", () => {
  describe("許可するURL", () => {
    it.each([
      "https://example.com",
      "https://www.google.com/path?q=1",
      "https://example.com:8080",
      "http://8.8.8.8",
      "https://[2606:4700:4700::1111]/",
      // 172.16.0.0/12 の範囲外は許可
      "http://172.15.0.1",
      "http://172.32.0.1",
    ])("%s を許可する", (url) => {
      expect(isValidUrl(url)).toBe(true);
    });
  });

  describe("拒否するURL", () => {
    it.each([
      // HTTP/HTTPS以外のプロトコル
      "ftp://example.com",
      "file:///etc/passwd",
      // 不正なURL
      "not-a-url",
      // ローカルホスト
      "http://localhost",
      "http://localhost:3000",
      // プライベートIPv4
      "http://127.0.0.1",
      "http://127.1",
      "http://10.0.0.1",
      "http://172.16.0.1",
      "http://172.31.255.1",
      "http://192.168.1.1",
      // IPv4リンクローカル・未指定アドレス
      "http://169.254.169.254",
      "http://0.0.0.0",
      // 非標準表記のIPv4（正規化されて127.0.0.1 / 0.0.0.0になる）
      "http://2130706433/",
      "http://0x7f000001/",
      "http://0/",
      // 内部ホスト名
      "http://foo.internal",
      // IPv6ループバック
      "http://[::1]/",
      // IPv6リンクローカル fe80::/10
      "http://[fe80::1]/",
      "http://[febf::1]/",
      // IPv6ユニークローカル fc00::/7
      "http://[fc00::1]/",
      "http://[fd12::1]/",
      // IPv6未指定アドレス
      "http://[::]/",
      // IPv4マップドIPv6
      "http://[::ffff:127.0.0.1]/",
      "http://[::ffff:7f00:1]/",
      "http://[0:0:0:0:0:ffff:7f00:1]/",
    ])("%s を拒否する", (url) => {
      expect(isValidUrl(url)).toBe(false);
    });
  });
});

describe("parseOgpImage()", () => {
  const page = "https://example.com/articles/1";

  it.each([
    ['<meta property="og:image" content="https://cdn.example.com/a.png">'],
    ["<meta content='https://cdn.example.com/a.png' property='og:image' />"],
    ['<META data-n-head="1" NAME="og:image" CONTENT="https://cdn.example.com/a.png">'],
    ["<meta property=og:image content=https://cdn.example.com/a.png>"],
    ['<meta name="twitter:image" content="https://cdn.example.com/a.png">'],
  ])("%s から画像 URL を取り出す", (html) => {
    expect(parseOgpImage(html, page)).toBe("https://cdn.example.com/a.png");
  });

  it("twitter:image より og:image を優先する", () => {
    const html =
      '<meta name="twitter:image" content="/tw.png"><meta property="og:image" content="/og.png">';
    expect(parseOgpImage(html, page)).toBe("https://example.com/og.png");
  });

  it("他の属性に > を含む meta があっても読み取れる", () => {
    const html =
      '<meta name="description" content="a > b"><meta property="og:image" content="/og.png">';
    expect(parseOgpImage(html, page)).toBe("https://example.com/og.png");
  });

  it("URL 内の文字参照を戻す", () => {
    const html =
      '<meta property="og:image" content="https://cdn.example.com/a?x=1&amp;y=2&#x26;z=3">';
    expect(parseOgpImage(html, page)).toBe("https://cdn.example.com/a?x=1&y=2&z=3");
  });

  it("画像がない場合や http(s) 以外の場合は null を返す", () => {
    expect(parseOgpImage('<meta property="og:title" content="t">', page)).toBeNull();
    expect(parseOgpImage('<meta property="og:image" content="">', page)).toBeNull();
    expect(
      parseOgpImage('<meta property="og:image" content="javascript:alert(1)">', page),
    ).toBeNull();
  });
});

describe("getOgpImage()", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("同じ URL は一度だけ取得する", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response('<meta property="og:image" content="https://cdn.example.com/a.png">'),
    );
    vi.stubGlobal("fetch", fetchMock);
    const url = "https://example.com/cached";
    expect(await getOgpImage(url)).toBe("https://cdn.example.com/a.png");
    expect(await getOgpImage(url)).toBe("https://cdn.example.com/a.png");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("取得に失敗した場合は null を返す", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
    expect(await getOgpImage("https://example.com/missing")).toBeNull();
  });

  it("内部アドレスには接続しない", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getOgpImage("http://127.0.0.1/")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import { isIP } from "node:net";

/**
 * SSRF対策: URLがプライベートIPアドレスやローカルホストを指していないか検証する
 * @param url - 検証するURL
 * @returns 正当なURLであればtrue, そうでなければfalse
 */
export function isValidUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);

    // HTTP/HTTPSプロトコルのみを許可
    if (!["http:", "https:"].includes(protocol)) {
      return false;
    }

    // IPv6アドレスは [::1] のように角括弧付きで返るため除去する
    const host = hostname.replace(/^\[|\]$/g, "");

    // ローカルホストやプライベートIP範囲をブロック
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host.startsWith("127.") ||
      host.startsWith("192.168.") ||
      host.startsWith("10.") ||
      host.startsWith("169.254.") ||
      host.match(/^172\.(1[6-9]|2[0-9]|3[0-1])\./)
    ) {
      return false;
    }

    // クラウド環境の内部ホスト名をブロック
    if (host.endsWith(".internal")) {
      return false;
    }

    // IPv6の内部アドレスをブロック
    if (isIP(host) === 6) {
      const ipv6 = host.toLowerCase();
      if (
        ipv6 === "::" || // 未指定アドレス
        ipv6 === "::1" || // ループバック
        ipv6.startsWith("::ffff:") || // IPv4マップド
        /^f[cd]/.test(ipv6) || // ユニークローカル fc00::/7
        /^fe[89ab]/.test(ipv6) // リンクローカル fe80::/10
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

const META_TAG_RE = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const ATTRIBUTE_RE = /([^\s"'=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
const IMAGE_PROPERTIES = ["og:image", "og:image:url", "og:image:secure_url", "twitter:image"];

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d{1,7});/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

/** HTML の meta タグから OGP 画像の絶対 URL を取り出す */
export function parseOgpImage(html: string, pageUrl: string): string | null {
  const images = new Map<string, string>();
  for (const [tag] of html.matchAll(META_TAG_RE)) {
    const attributes = new Map<string, string>();
    for (const [, name, double, single, bare] of tag.matchAll(ATTRIBUTE_RE)) {
      attributes.set(name.toLowerCase(), double ?? single ?? bare);
    }
    const property = (attributes.get("property") ?? attributes.get("name"))?.toLowerCase();
    const content = attributes.get("content")?.trim();
    if (property && content && !images.has(property)) images.set(property, content);
  }

  const image = IMAGE_PROPERTIES.map((property) => images.get(property)).find(Boolean);
  if (!image) return null;
  try {
    const { protocol, href } = new URL(decodeEntities(image), pageUrl);
    return ["http:", "https:"].includes(protocol) ? href : null;
  } catch {
    return null;
  }
}

// ビルド内の重複リクエストを避けるインメモリキャッシュ
const ogpImageCache = new Map<string, Promise<string | null>>();

async function fetchOgpImage(url: string): Promise<string | null> {
  if (!isValidUrl(url)) {
    console.error(`[OGP Fetch] Invalid or disallowed URL: ${url}`);
    return null;
  }

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000), // 5秒のタイムアウト
      headers: {
        // 一部のサイトで403エラーを回避するためにUser-Agentを設定
        "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseOgpImage(await response.text(), response.url || url);
  } catch (error: unknown) {
    console.error(
      `[OGP Fetch] Error fetching OGP for ${url}:`,
      error instanceof Error ? error.message : "Unknown error",
    );
    return null;
  }
}

export async function getOgpImage(url: string): Promise<string | null> {
  const cached = ogpImageCache.get(url);
  if (cached) return cached;

  const promise = fetchOgpImage(url);
  ogpImageCache.set(url, promise);
  return promise;
}

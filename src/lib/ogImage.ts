import { readFile } from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { PROFILE } from "./profile";

type SatoriNode = {
  type: string;
  props: {
    src?: string;
    width?: number;
    height?: number;
    style?: Record<string, string | number>;
    children?: SatoriNode | SatoriNode[] | string | null;
  };
};

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const GOOGLE_FONTS_UA =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";

const fontCache = new Map<string, Promise<ArrayBuffer>>();
let avatarBufferCache: Promise<Buffer> | null = null;
const avatarDataUriCache = new Map<number, Promise<string>>();

function getAvatarBuffer(): Promise<Buffer> {
  if (!avatarBufferCache) {
    const relativePath = PROFILE.avatarImage.replace(/^\/+/, "");
    const filePath = path.resolve(process.cwd(), "public", relativePath);
    avatarBufferCache = readFile(filePath);
  }
  return avatarBufferCache;
}

function readPngDimensions(buffer: Buffer): { width: number; height: number } | null {
  // PNG signature (8 bytes) + IHDR length/type (8 bytes) + width (4) + height (4)
  if (buffer.length < 24) return null;
  if (buffer[0] !== 0x89 || buffer[1] !== 0x50 || buffer[2] !== 0x4e || buffer[3] !== 0x47) {
    return null;
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function downscalePngToDataUri(buffer: Buffer, targetWidth: number): string {
  let dataUri = `data:image/png;base64,${buffer.toString("base64")}`;
  const dimensions = readPngDimensions(buffer);
  if (!dimensions || dimensions.width <= targetWidth) {
    return dataUri;
  }

  let currentWidth = dimensions.width;
  let currentHeight = dimensions.height;
  // Resvg の単発大幅縮小で細い輪郭線がジャギーになるのを防ぐため、最大 1/2 ずつ段階縮小する
  while (currentWidth > targetWidth) {
    const nextWidth = Math.max(targetWidth, Math.ceil(currentWidth / 2));
    const nextHeight = Math.max(1, Math.round((currentHeight * nextWidth) / currentWidth));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${nextWidth}" height="${nextHeight}"><image href="${dataUri}" width="${nextWidth}" height="${nextHeight}"/></svg>`;
    const resized = new Resvg(svg, {
      font: { loadSystemFonts: false },
      imageRendering: 0,
      fitTo: { mode: "width", value: nextWidth },
    })
      .render()
      .asPng();
    dataUri = `data:image/png;base64,${resized.toString("base64")}`;
    currentWidth = nextWidth;
    currentHeight = nextHeight;
  }
  return dataUri;
}

function getAvatarDataUri(targetWidth: number): Promise<string> {
  const cached = avatarDataUriCache.get(targetWidth);
  if (cached) return cached;

  const promise = getAvatarBuffer().then((buffer) => downscalePngToDataUri(buffer, targetWidth));
  avatarDataUriCache.set(targetWidth, promise);
  return promise;
}

function getAvatarInnerSize(size: number): { padding: number; innerSize: number } {
  const padding = Math.round(size * 0.07);
  return { padding, innerSize: size - padding * 2 };
}

function buildAvatarNode(avatarSrc: string, size: number, marginRight?: number): SatoriNode {
  const { padding, innerSize } = getAvatarInnerSize(size);
  return {
    type: "div",
    props: {
      style: {
        width: size,
        height: size,
        borderRadius: "50%",
        backgroundColor: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding,
        overflow: "hidden",
        ...(marginRight !== undefined ? { marginRight } : {}),
      },
      children: {
        type: "img",
        props: {
          src: avatarSrc,
          width: innerSize,
          height: innerSize,
          style: {
            width: innerSize,
            height: innerSize,
            objectFit: "contain",
          },
        },
      },
    },
  };
}

function uniqueChars(text: string): string {
  return [...new Set(text.toWellFormed())].toSorted().join("");
}

async function fetchGoogleFont(weight: 400 | 700, text: string): Promise<ArrayBuffer> {
  const chars = uniqueChars(text || "A");
  const cacheKey = `${weight}:${chars}`;
  const cached = fontCache.get(cacheKey);
  if (cached) return cached;

  const promise = (async () => {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@${weight}&text=${encodeURIComponent(chars)}`;
    const cssRes = await fetch(cssUrl, {
      headers: { "User-Agent": GOOGLE_FONTS_UA },
      signal: AbortSignal.timeout(10000),
    });
    if (!cssRes.ok) {
      throw new Error(`Failed to fetch Google Fonts CSS (${cssRes.status})`);
    }
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/);
    if (!match?.[1]) {
      throw new Error("Could not extract TTF URL from Google Fonts CSS");
    }
    const fontRes = await fetch(match[1], { signal: AbortSignal.timeout(10000) });
    if (!fontRes.ok) {
      throw new Error(`Failed to fetch font binary (${fontRes.status})`);
    }
    return fontRes.arrayBuffer();
  })();

  fontCache.set(cacheKey, promise);
  return promise;
}

const graphemeSegmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });

function toGraphemes(text: string): string[] {
  return Array.from(graphemeSegmenter.segment(text), ({ segment }) => segment);
}

export function truncateText(text: string, maxLength: number): string {
  const normalized = toGraphemes(text.toWellFormed().replace(/\s+/g, " ").trim());
  if (normalized.length <= maxLength) return normalized.join("");
  return `${normalized.slice(0, maxLength - 1).join("")}…`;
}

async function renderNodeToPng(node: SatoriNode, allText: string): Promise<Uint8Array> {
  const [regular, bold] = await Promise.all([
    fetchGoogleFont(400, allText),
    fetchGoogleFont(700, allText),
  ]);

  const svg = await satori(node as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: [
      { name: "Noto Sans JP", data: regular, weight: 400, style: "normal" },
      { name: "Noto Sans JP", data: bold, weight: 700, style: "normal" },
    ],
  });

  const resvg = new Resvg(svg, {
    font: { loadSystemFonts: false },
    imageRendering: 0,
    fitTo: { mode: "width", value: OG_WIDTH },
  });
  return resvg.render().asPng();
}

interface SharedSiteOgOptions {
  avatarSrc: string;
  backgroundColor: string;
  headerMarginBottom: number;
  avatarSize: number;
  avatarMarginRight: number;
  nameFontSize: number;
  nameMarginBottom: number;
  subtitleText: string;
  subtitleFontSize: number;
  subtitleColor: string;
  descriptionText: string;
  descriptionColor: string;
  descriptionFontSize: number;
  descriptionMaxWidth: number;
  descriptionLineHeight: number;
  techTags: readonly string[];
  tagsMarginTop: number;
  tagsGap: number;
  tagBackgroundColor: string;
  tagPadding: string;
  tagBorderRadius: number;
  tagFontSize: number;
  footerBottom: number;
  footerRight: number;
  footerColor: string;
  footerFontSize: number;
}

function buildSharedSiteOgNode(options: SharedSiteOgOptions): { node: SatoriNode; text: string } {
  const text = [
    PROFILE.name,
    options.subtitleText,
    options.descriptionText,
    ...options.techTags,
    PROFILE.siteDomain,
  ].join("");

  const node: SatoriNode = {
    type: "div",
    props: {
      style: {
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: options.backgroundColor,
        fontFamily: "Noto Sans JP",
        fontWeight: 700,
        position: "relative",
      },
      children: [
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: options.headerMarginBottom,
            },
            children: [
              buildAvatarNode(options.avatarSrc, options.avatarSize, options.avatarMarginRight),
              {
                type: "div",
                props: {
                  style: {
                    color: "#ffffff",
                    display: "flex",
                    flexDirection: "column",
                  },
                  children: [
                    {
                      type: "div",
                      props: {
                        style: {
                          fontSize: options.nameFontSize,
                          marginBottom: options.nameMarginBottom,
                        },
                        children: PROFILE.name,
                      },
                    },
                    {
                      type: "div",
                      props: {
                        style: {
                          fontSize: options.subtitleFontSize,
                          color: options.subtitleColor,
                          fontWeight: 400,
                        },
                        children: options.subtitleText,
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              color: options.descriptionColor,
              fontSize: options.descriptionFontSize,
              fontWeight: 400,
              textAlign: "center",
              maxWidth: options.descriptionMaxWidth,
              lineHeight: options.descriptionLineHeight,
            },
            children: options.descriptionText,
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              marginTop: options.tagsMarginTop,
              gap: options.tagsGap,
            },
            children: options.techTags.map((tech) => ({
              type: "div",
              props: {
                style: {
                  display: "flex",
                  backgroundColor: options.tagBackgroundColor,
                  color: "#ffffff",
                  padding: options.tagPadding,
                  borderRadius: options.tagBorderRadius,
                  fontSize: options.tagFontSize,
                  fontWeight: 700,
                },
                children: tech,
              },
            })),
          },
        },
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              position: "absolute",
              bottom: options.footerBottom,
              right: options.footerRight,
              color: options.footerColor,
              fontSize: options.footerFontSize,
              fontWeight: 400,
            },
            children: PROFILE.siteDomain,
          },
        },
      ],
    },
  };

  return { node, text };
}

export async function renderDefaultOgImage(): Promise<Uint8Array> {
  const avatarSize = 120;
  const avatarSrc = await getAvatarDataUri(getAvatarInnerSize(avatarSize).innerSize);
  const { node, text } = buildSharedSiteOgNode({
    avatarSrc,
    backgroundColor: "#1f2937",
    headerMarginBottom: 40,
    avatarSize,
    avatarMarginRight: 30,
    nameFontSize: 48,
    nameMarginBottom: 10,
    subtitleText: PROFILE.role,
    subtitleFontSize: 24,
    subtitleColor: "#3b82f6",
    descriptionText: PROFILE.ogDescription,
    descriptionColor: "#9ca3af",
    descriptionFontSize: 20,
    descriptionMaxWidth: 800,
    descriptionLineHeight: 1.4,
    techTags: PROFILE.techTags,
    tagsMarginTop: 30,
    tagsGap: 20,
    tagBackgroundColor: "#3b82f6",
    tagPadding: "8px 16px",
    tagBorderRadius: 8,
    tagFontSize: 16,
    footerBottom: 30,
    footerRight: 30,
    footerColor: "#6b7280",
    footerFontSize: 18,
  });
  return renderNodeToPng(node, text);
}

export async function renderTwitterOgImage(): Promise<Uint8Array> {
  const avatarSize = 100;
  const avatarSrc = await getAvatarDataUri(getAvatarInnerSize(avatarSize).innerSize);
  const { node, text } = buildSharedSiteOgNode({
    avatarSrc,
    backgroundColor: "#0f172a",
    headerMarginBottom: 30,
    avatarSize,
    avatarMarginRight: 25,
    nameFontSize: 42,
    nameMarginBottom: 8,
    subtitleText: PROFILE.twitterHandle,
    subtitleFontSize: 22,
    subtitleColor: "#60a5fa",
    descriptionText: PROFILE.ogDescription,
    descriptionColor: "#cbd5e1",
    descriptionFontSize: 18,
    descriptionMaxWidth: 700,
    descriptionLineHeight: 1.3,
    techTags: PROFILE.techTags,
    tagsMarginTop: 25,
    tagsGap: 15,
    tagBackgroundColor: "#1e40af",
    tagPadding: "6px 12px",
    tagBorderRadius: 6,
    tagFontSize: 14,
    footerBottom: 25,
    footerRight: 25,
    footerColor: "#64748b",
    footerFontSize: 16,
  });
  return renderNodeToPng(node, text);
}

export interface DetailOgImageOptions {
  category: string;
  title: string;
  description: string;
  tags: string[];
  meta?: string;
}

export async function renderDetailOgImage({
  category,
  title,
  description,
  tags,
  meta,
}: DetailOgImageOptions): Promise<Uint8Array> {
  const avatarSize = 48;
  const avatarSrc = await getAvatarDataUri(getAvatarInnerSize(avatarSize).innerSize);
  const displayTitle = truncateText(title, 48);
  const displayDesc = truncateText(description, 96);
  const displayTags = tags.slice(0, 6);
  const metaText = meta ?? "";

  const allText = [
    category,
    displayTitle,
    displayDesc,
    metaText,
    ...displayTags,
    PROFILE.name,
    PROFILE.siteDomain,
  ].join("");

  const titleFontSize = toGraphemes(displayTitle).length > 26 ? 44 : 54;

  const headerChildren: SatoriNode[] = [
    {
      type: "div",
      props: {
        style: {
          display: "flex",
          backgroundColor: "#2563eb",
          color: "#ffffff",
          padding: "8px 20px",
          borderRadius: 999,
          fontSize: 20,
          fontWeight: 700,
          letterSpacing: "0.05em",
        },
        children: category,
      },
    },
  ];

  if (metaText) {
    headerChildren.push({
      type: "div",
      props: {
        style: {
          display: "flex",
          color: "#94a3b8",
          fontSize: 22,
          fontWeight: 400,
        },
        children: metaText,
      },
    });
  }

  const bodyChildren: SatoriNode[] = [
    {
      type: "div",
      props: {
        style: {
          display: "flex",
          fontSize: titleFontSize,
          fontWeight: 700,
          lineHeight: 1.25,
          color: "#f8fafc",
        },
        children: displayTitle,
      },
    },
  ];

  if (displayDesc) {
    bodyChildren.push({
      type: "div",
      props: {
        style: {
          display: "flex",
          fontSize: 24,
          fontWeight: 400,
          lineHeight: 1.5,
          color: "#cbd5e1",
        },
        children: displayDesc,
      },
    });
  }

  if (displayTags.length > 0) {
    bodyChildren.push({
      type: "div",
      props: {
        style: {
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          marginTop: 8,
        },
        children: displayTags.map((tag) => ({
          type: "div",
          props: {
            style: {
              display: "flex",
              backgroundColor: "rgba(59, 130, 246, 0.22)",
              border: "1px solid rgba(96, 165, 250, 0.45)",
              color: "#bfdbfe",
              padding: "6px 16px",
              borderRadius: 8,
              fontSize: 18,
              fontWeight: 700,
            },
            children: tag,
          },
        })),
      },
    });
  }

  const node: SatoriNode = {
    type: "div",
    props: {
      style: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundImage: "linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #172554 100%)",
        color: "#ffffff",
        fontFamily: "Noto Sans JP",
      },
      children: {
        type: "div",
        props: {
          style: {
            width: OG_WIDTH - 128,
            height: OG_HEIGHT - 112,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          },
          children: [
            // Top header bar: category badge + date/meta
            {
              type: "div",
              props: {
                style: {
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                },
                children: headerChildren,
              },
            },
            // Main content: title + description + tags
            {
              type: "div",
              props: {
                style: {
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  gap: 20,
                },
                children: bodyChildren,
              },
            },
            // Footer bar: profile + site domain
            {
              type: "div",
              props: {
                style: {
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderTop: "1px solid rgba(148, 163, 184, 0.25)",
                  paddingTop: 24,
                },
                children: [
                  {
                    type: "div",
                    props: {
                      style: {
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                      },
                      children: [
                        buildAvatarNode(avatarSrc, 48),
                        {
                          type: "div",
                          props: {
                            style: {
                              display: "flex",
                              fontSize: 24,
                              fontWeight: 700,
                              color: "#f1f5f9",
                            },
                            children: PROFILE.name,
                          },
                        },
                      ],
                    },
                  },
                  {
                    type: "div",
                    props: {
                      style: {
                        display: "flex",
                        fontSize: 20,
                        fontWeight: 400,
                        color: "#94a3b8",
                      },
                      children: PROFILE.siteDomain,
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    },
  };

  return renderNodeToPng(node, allText);
}

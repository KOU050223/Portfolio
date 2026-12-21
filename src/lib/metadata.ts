import { PROFILE } from "./profile";
import type { Career, Project } from "@/types";

export const DEFAULT_KEYWORDS = [
  "ウオミー",
  "魚住紘平",
  "うおずみこうへい",
  "フルスタック開発者",
  "ポートフォリオ",
  "React",
  "Astro",
  "Node.js",
  "TypeScript",
  "JavaScript",
  "福岡工業大学",
  "情報工学科",
  "Webエンジニア",
  "プログラマー",
] as const;

export interface CreatePageMetadataOptions {
  path: string;
  title?: string;
  description?: string;
  keywords?: readonly string[];
  type?: "website" | "article";
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
}

export interface PageMetadata {
  title: string;
  description: string;
  keywords: readonly string[];
  canonical: string;
  canonicalUrl: string;
  openGraph: {
    type: "website" | "article";
    url: string;
    absoluteUrl: string;
    title: string;
    description: string;
    siteName: string;
    locale: string;
    image: {
      path: string;
      url: string;
      width: number;
      height: number;
      type: string;
      alt: string;
    };
  };
  twitter: {
    card: "summary_large_image";
    title: string;
    description: string;
    creator: string;
    site: string;
    imageUrl: string;
  };
}

function toAbsoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${PROFILE.siteUrl}${normalized}`;
}

export function createPageMetadata({
  path,
  title,
  description = PROFILE.description,
  keywords = DEFAULT_KEYWORDS,
  type = "website",
  ogTitle,
  ogDescription,
  ogImage = "/og/default.png",
  ogImageAlt,
  twitterTitle,
  twitterDescription,
  twitterImage,
}: CreatePageMetadataOptions): PageMetadata {
  const fullTitle = title ? `${title} | ${PROFILE.name}` : PROFILE.siteTitle;
  const resolvedOgTitle = ogTitle ?? fullTitle;
  const resolvedOgDescription = ogDescription ?? description;
  const resolvedTwitterTitle = twitterTitle ?? resolvedOgTitle;
  const resolvedTwitterDescription = twitterDescription ?? description;
  const resolvedTwitterImage =
    twitterImage ?? (ogImage === "/og/default.png" ? "/og/twitter.png" : ogImage);

  return {
    title: fullTitle,
    description,
    keywords,
    canonical: path,
    canonicalUrl: toAbsoluteUrl(path),
    openGraph: {
      type,
      url: path,
      absoluteUrl: toAbsoluteUrl(path),
      title: resolvedOgTitle,
      description: resolvedOgDescription,
      siteName: PROFILE.siteName,
      locale: "ja_JP",
      image: {
        path: ogImage,
        url: toAbsoluteUrl(ogImage),
        width: 1200,
        height: 630,
        type: "image/png",
        alt: ogImageAlt ?? resolvedOgTitle,
      },
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedTwitterTitle,
      description: resolvedTwitterDescription,
      creator: PROFILE.twitterHandle,
      site: PROFILE.twitterHandle,
      imageUrl: toAbsoluteUrl(resolvedTwitterImage),
    },
  };
}

export function createProjectMetadata(project: Pick<Project, "id" | "title" | "description">) {
  const ogPath = `/og/production/${project.id}.png`;
  return createPageMetadata({
    path: `/production/${project.id}`,
    title: `${project.title} | ポートフォリオ`,
    description: project.description,
    type: "article",
    ogTitle: `${project.title} | ポートフォリオ`,
    ogImage: ogPath,
    ogImageAlt: project.title,
    twitterImage: ogPath,
  });
}

export function createCareerMetadata(career: Pick<Career, "id" | "title" | "description">) {
  const ogPath = `/og/career/${career.id}.png`;
  return createPageMetadata({
    path: `/career/${career.id}`,
    title: `${career.title} | キャリア`,
    description: career.description,
    type: "article",
    ogTitle: `${career.title} | キャリア`,
    ogImage: ogPath,
    ogImageAlt: career.title,
    twitterImage: ogPath,
  });
}

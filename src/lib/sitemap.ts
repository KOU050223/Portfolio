import { config } from "./config";
import { getCareer, getProjects } from "./notion";
import { PROFILE } from "./profile";
import type { Career, Project } from "@/types";

export type ChangeFrequency =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never";

export interface SitemapEntry {
  url: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}

const STATIC_PAGES = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/production", changeFrequency: "monthly", priority: 0.8 },
  { path: "/career", changeFrequency: "monthly", priority: 0.8 },
  { path: "/articles", changeFrequency: "weekly", priority: 0.8 },
  { path: "/skill", changeFrequency: "monthly", priority: 0.7 },
  { path: "/skill/github", changeFrequency: "monthly", priority: 0.6 },
  { path: "/hobby", changeFrequency: "yearly", priority: 0.5 },
] as const satisfies ReadonlyArray<{
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}>;

export function buildSitemapEntries(
  projects: Pick<Project, "id">[],
  careers: Pick<Career, "id">[],
): SitemapEntry[] {
  return [
    ...STATIC_PAGES.map((page) => ({
      url: `${PROFILE.siteUrl}${page.path}`,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...projects.map((project) => ({
      url: `${PROFILE.siteUrl}/production/${project.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...careers.map((career) => ({
      url: `${PROFILE.siteUrl}/career/${career.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

export async function generateSitemapEntries(): Promise<SitemapEntry[]> {
  let projects: Project[] = [];
  let careers: Career[] = [];
  try {
    [projects, careers] = await Promise.all([getProjects(), getCareer()]);
  } catch (err) {
    if (config.requireNotion) throw err;
    // Notion 取得に失敗しても静的ページだけの sitemap を返す
  }
  return buildSitemapEntries(projects, careers);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.url)}</loc>\n    <changefreq>${entry.changeFrequency}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

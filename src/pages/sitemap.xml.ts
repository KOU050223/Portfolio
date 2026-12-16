import type { APIRoute } from "astro";
import { generateSitemapEntries, renderSitemapXml } from "@/lib/sitemap";

export const GET: APIRoute = async () => {
  const entries = await generateSitemapEntries();
  const xml = renderSitemapXml(entries);
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};

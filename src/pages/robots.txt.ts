import type { APIRoute } from "astro";
import { PROFILE } from "@/lib/profile";

export const GET: APIRoute = () => {
  const body = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${PROFILE.siteUrl}/sitemap.xml\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};

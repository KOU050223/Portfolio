import type { APIRoute } from "astro";
import { renderTwitterOgImage } from "@/lib/ogImage";

export const GET: APIRoute = async () => {
  const png = await renderTwitterOgImage();
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
    },
  });
};

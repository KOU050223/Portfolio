import type { APIRoute } from "astro";
import { getCareer } from "@/lib/notion";
import { renderDetailOgImage } from "@/lib/ogImage";
import { splitTags } from "@/lib/utils";
import type { Career } from "@/types";

export async function getStaticPaths() {
  const career = await getCareer();
  return career.map((careerItem) => ({
    params: { id: careerItem.id },
    props: { careerItem },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { careerItem } = props as { careerItem: Career };
  const dateRange = careerItem.endDate
    ? `${careerItem.date} 〜 ${careerItem.endDate}`
    : careerItem.date;
  const tags = [...splitTags(careerItem.type), ...careerItem.skills];

  const png = await renderDetailOgImage({
    category: "CAREER",
    title: careerItem.title,
    description: careerItem.description,
    tags,
    meta: dateRange,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
    },
  });
};

import type { APIRoute } from "astro";
import { getProjects } from "@/lib/notion";
import { renderDetailOgImage } from "@/lib/ogImage";
import type { Project } from "@/types";

export async function getStaticPaths() {
  const projects = await getProjects();
  return projects.map((project) => ({
    params: { id: project.id },
    props: { project },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { project } = props as { project: Project };
  const png = await renderDetailOgImage({
    category: "PRODUCTION",
    title: project.title,
    description: project.description,
    tags: project.skills,
    meta: project.date,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
    },
  });
};

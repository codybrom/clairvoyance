import type { APIRoute } from "astro";
import { SKILL_CHOOSER, markdownResponse, skillCatalog } from "../utils/markdown";
import { SITE_URL } from "../utils/site";

// /skills as Markdown, served by the edge Worker for `Accept: text/markdown`.
export const GET: APIRoute = () =>
  markdownResponse(
    {
      title: "All Skills",
      description:
        "Clairvoyance software design skills for AI coding agents, organized by pillar.",
      canonical: `${SITE_URL}/skills`,
    },
    [
      "# All Skills",
      "",
      "Clairvoyance software design skills for AI coding agents, organized by pillar.",
      "",
      ...skillCatalog(2),
      ...SKILL_CHOOSER,
      "",
      `Every skill in one file: ${SITE_URL}/llms-full.txt`,
      "",
    ],
  );

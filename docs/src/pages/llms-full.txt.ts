import type { APIRoute } from "astro";
import { getAllSkills } from "../utils/skills";
import { INTRO, SKILL_CHOOSER, skillMarkdown } from "../utils/markdown";
import { AUTHOR, REPO_URL, SITE_URL, TAGLINE } from "../utils/site";

export const GET: APIRoute = () => {
  const skills = getAllSkills();

  const sections = [
    "# Clairvoyance",
    "",
    `> ${TAGLINE}`,
    "",
    ...INTRO,
    "",
    `Created by ${AUTHOR.name}. Inspired by *A Philosophy of Software Design* by John K. Ousterhout. Licensed under the MIT License (${REPO_URL}/blob/main/LICENSE).`,
    "",
    ...SKILL_CHOOSER,
  ];

  for (const skill of skills) {
    sections.push(
      "",
      "═".repeat(60),
      `SKILL: ${skill.title}`,
      `${SITE_URL}/skills/${skill.slug}`,
      skill.description,
      "═".repeat(60),
      "",
      skillMarkdown(skill),
      "",
    );
  }

  return new Response(sections.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

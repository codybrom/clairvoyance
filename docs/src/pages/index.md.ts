import type { APIRoute } from "astro";
import { installCommands } from "../utils/install";
import { CREDIT, INTRO, SKILL_CHOOSER, markdownResponse, skillCatalog } from "../utils/markdown";
import { REPO_URL, SITE_URL, TAGLINE } from "../utils/site";
import { SOFTWARE_APPLICATION } from "../utils/structured-data";

// The homepage as Markdown, served by the edge Worker to clients that send
// `Accept: text/markdown` for `/`.
export const GET: APIRoute = () =>
  markdownResponse(
    {
      title: "Clairvoyance",
      description: SOFTWARE_APPLICATION.description,
      canonical: `${SITE_URL}/`,
    },
    [
      "# Clairvoyance",
      "",
      `> ${TAGLINE}`,
      "",
      ...INTRO,
      "",
      "## Install",
      "",
      "Claude Code:",
      "",
      "```",
      installCommands("claude-code"),
      "```",
      "",
      "Other agents (via [skills.sh](https://skills.sh/codybrom/clairvoyance)):",
      "",
      "```bash",
      installCommands("skillssh"),
      "```",
      "",
      `Any LLM: load [llms-full.txt](${SITE_URL}/llms-full.txt), every skill in one file.`,
      "",
      `Instructions for Codex, Cursor, OpenCode, Antigravity and more: ${SITE_URL}/install`,
      "",
      "## Skills",
      "",
      ...skillCatalog(3),
      ...SKILL_CHOOSER,
      "",
      "## Links",
      "",
      `- [GitHub](${REPO_URL})`,
      `- [Install](${SITE_URL}/install)`,
      `- [All skills](${SITE_URL}/skills)`,
      `- [MCP server](${SITE_URL}/mcp)`,
      `- [About](${SITE_URL}/about)`,
      `- [Read the book](${SITE_URL}/aposd)`,
      `- [Contact](${SITE_URL}/contact)`,
      `- [Privacy](${SITE_URL}/privacy)`,
      `- [llms.txt](${SITE_URL}/llms.txt)`,
      "",
      CREDIT,
      "",
    ],
  );

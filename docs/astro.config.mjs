import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { lastCommitDate } from "./src/utils/git.ts";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

/** The files behind a page, for the sitemap's <lastmod>. */
function sourceOf(pathname) {
  const skill = pathname.match(/^\/skills\/([^/]+)$/);
  if (skill) return [`skills/${skill[1]}/SKILL.md`];
  if (pathname === "/install") return ["README.md", "skills", "docs/src/pages/install.astro"];
  const info = `docs/src/content/info${pathname}.md`;
  if (existsSync(REPO_ROOT + info)) return [info];
  // The homepage and /skills list every skill, so they change when any does.
  return ["skills", "docs/src"];
}

export default defineConfig({
  site: "https://clairvoyance.fyi",
  // Pages live at /about, not /about/: the edge Worker serves that form and
  // redirects the other, and the sitemap must list the same URLs.
  trailingSlash: "never",
  integrations: [
    sitemap({
      serialize(item) {
        item.lastmod = lastCommitDate(REPO_ROOT, ...sourceOf(new URL(item.url).pathname)) ?? undefined;
        return item;
      },
    }),
  ],
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Instrument Serif",
      cssVariable: "--font-serif",
      weights: [400],
      styles: ["normal", "italic"],
    },
    {
      provider: fontProviders.google(),
      name: "IBM Plex Mono",
      cssVariable: "--font-mono",
      weights: [300, 400, 500],
    },
    {
      provider: fontProviders.google(),
      name: "Outfit",
      cssVariable: "--font-sans",
      weights: [200, 300, 400, 500],
    },
  ],
});

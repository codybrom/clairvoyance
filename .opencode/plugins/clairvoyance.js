/**
 * Clairvoyance plugin for OpenCode.
 *
 * Registers this repo's skills/ directory, so the skills load without
 * symlinks or any `skills` config. Works in OpenCode 1 and 2, which read
 * different parts of the default export: 1 calls `server()` and 2 calls
 * `setup()`.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const skillsDir = fileURLToPath(new URL("../../skills", import.meta.url));

/** Reads a `name: value` line from a SKILL.md's frontmatter. */
function field(frontmatter, name) {
  const value = frontmatter.match(new RegExp(`^${name}:[ \\t]*(.+)$`, "m"))?.[1].trim();
  return value?.startsWith('"') ? JSON.parse(value) : value;
}

function readSkills() {
  return fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(skillsDir, entry.name, "SKILL.md"))
    .filter((file) => fs.existsSync(file))
    .map((file) => {
      const [, frontmatter, content] = fs
        .readFileSync(file, "utf-8")
        .match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
      const name = field(frontmatter, "name");
      return {
        id: name,
        name,
        description: field(frontmatter, "description"),
        path: file,
        content: content.trim(),
      };
    });
}

export default {
  id: "clairvoyance",

  // OpenCode 2 takes each skill already read.
  async setup(ctx) {
    const skills = readSkills();
    await ctx.skill.transform((editor) => {
      for (const skill of skills) editor.add(skill);
    });
  },

  // OpenCode 1 takes the directory and reads the skills itself.
  async server() {
    return {
      config: async (config) => {
        config.skills ??= {};
        config.skills.paths ??= [];
        if (!config.skills.paths.includes(skillsDir)) config.skills.paths.push(skillsDir);
      },
    };
  },
};

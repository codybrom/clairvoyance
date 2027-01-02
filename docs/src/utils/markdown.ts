// What the site says in Markdown: the sections that llms.txt, llms-full.txt and
// the Markdown twins share (the edge Worker serves those, see edge/worker.ts),
// and the skills themselves.
import { AUTHOR, REPO_URL, SITE_URL } from "./site";
import { QUESTIONS, type Answer } from "./skillChooser";
import { getSkill, getSkillsByPillar, type Skill } from "./skills";

export const INTRO = [
  "Good software isn't written. It's designed. Clairvoyance is a collection of software design skills for AI coding agents. Each skill is a lens grounded in decades of engineering experience to help your agent see through complexity and write code with intent.",
  "",
  "Clairvoyance works with Claude Code, Codex, Cursor, OpenCode, Antigravity, and any agent platform that supports the Agent Skills open standard.",
];

/** Who made it and its license, for the end of a Markdown page. */
export const CREDIT = `Created by [${AUTHOR.name}](${AUTHOR.url}). Inspired by *A Philosophy of Software Design* by John K. Ousterhout. Licensed under the [MIT License](${REPO_URL}/blob/main/LICENSE).`;

// For llms.txt: the jobs Clairvoyance is right for, how an agent loads a
// skill, and what it isn't for. Skill names map each job to where to start.
export const WHEN_TO_USE = [
  "## When to use Clairvoyance",
  "",
  "Reach for a Clairvoyance skill when the job is judging or improving the design of code, not just whether it works:",
  "",
  "- Reviewing a file, module or pull request for design quality before it ships (design-review, red-flags, code-evolution)",
  "- Working out why code feels hard to change or understand (complexity-recognition, diagnose)",
  "- Checking whether an interface is deep enough, too specialized, or leaking its internals (deep-modules, general-vs-special, information-hiding)",
  "- Deciding whether a layer, wrapper or abstraction earns its place (abstraction-quality)",
  "- Choosing between designs, or writing a design doc or RFC (design-it-twice)",
  "- Deciding where module boundaries, configuration and error handling belong (module-boundaries, pull-complexity-down, error-design)",
  "- Making names and comments carry the design (naming-obviousness, comments-docs)",
  "- Judging whether code was designed to last or rushed out to work for now (strategic-mindset)",
  "",
  "How to load one: with the plugin installed, skills load on their own when their description matches, or run one directly as /clairvoyance:<skill>. Over the MCP server, call the tool named after the skill. Without either, read the skill's Markdown from the links below.",
  "",
  "Not for: fixing a specific bug or failing test, style and lint rules, performance tuning, or choosing libraries and frameworks.",
];

const skillLink = (slug: string) => `[/${slug}](${SITE_URL}/skills/${getSkill(slug).slug})`;

/** The quiz's typography is for people reading the page. */
const plain = (label: string) => label.replaceAll("’", "'");

/** An answer to one of the skill chooser's questions, with everything it leads to nested below. */
function chooserLines(answer: Answer, depth: number): string[] {
  const line = `${"  ".repeat(depth)}${depth ? "↳" : "-"} ${plain(answer.label)}`;
  if ("result" in answer) {
    const also = answer.also ? ` (+ ${skillLink(answer.also)})` : "";
    return [`${line} → ${skillLink(answer.result)}${also}`];
  }
  const listedLater = QUESTIONS.start.options.find((o) => "next" in o && o.next === answer.next);
  if (depth > 0 && listedLater) return [`${line} → see "${plain(listedLater.label)}" below`];
  return [line, ...QUESTIONS[answer.next].options.flatMap((next) => chooserLines(next, depth + 1))];
}

export const SKILL_CHOOSER = [
  "## Which Skill Do I Need?",
  "",
  "Start with what bothers you:",
  "",
  ...QUESTIONS.start.options.flatMap((answer) => chooserLines(answer, 0)),
];

/** Every skill, linked to its page and grouped under a heading per pillar. */
export function skillCatalog(headingLevel: number): string[] {
  const hashes = "#".repeat(headingLevel);
  return getSkillsByPillar().flatMap((pillar) => [
    `${hashes} ${pillar.name}`,
    "",
    ...pillar.skills.map(
      (s) => `- [${s.title}](${SITE_URL}/skills/${s.slug}): ${s.description}`,
    ),
    "",
  ]);
}

export interface MarkdownMeta {
  title: string;
  description: string;
  canonical: string;
  lastUpdated?: string | null;
}

/**
 * A Markdown twin: a frontmatter block (so agents get the page's metadata
 * without scraping) followed by `lines`. Values are written as JSON strings,
 * which YAML reads as double-quoted scalars.
 */
export function markdownResponse(
  meta: MarkdownMeta,
  lines: string[],
): Response {
  const fields: [string, string | null | undefined][] = [
    ["title", meta.title],
    ["description", meta.description],
    ["canonical", meta.canonical],
    ["last_updated", meta.lastUpdated],
  ];
  const frontmatter = fields
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return new Response(["---", ...frontmatter, "---", "", ...lines].join("\n"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}

/**
 * Skills say "When invoked with $ARGUMENTS, …", which Claude Code fills in on the
 * user's machine. Anywhere else, name the kind of argument instead ("When invoked
 * with a file or module path, …") and let the agent match it to its request.
 */
export const fillArguments = (skill: Skill) =>
  skill.content.trim().replaceAll("$ARGUMENTS", `a ${skill.argumentHint ?? "target"}`);

/** A skill to read away from its folder, where the files it links wouldn't be found. */
export const skillMarkdown = (skill: Skill) =>
  fillArguments(skill).replaceAll("](references/", `](${SITE_URL}/skills/${skill.slug}/references/`);

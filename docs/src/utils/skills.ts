import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { lastCommitDate } from "./git";

export interface Skill {
  slug: string;
  name: string;
  title: string;
  description: string;
  /** One-line question for listings. */
  question: string;
  pillar: string;
  pillarIcon: string;
  pillarHue: number;
  content: string;
  lastUpdated: string | null;
  /** File names in the skill's references/ folder. */
  references: string[];
  /** What the skill's argument is, from `argument-hint`, without brackets. */
  argumentHint: string | null;
}

/** A subagent definition from agents/, which skills dispatch by name. */
export interface Agent {
  name: string;
  description: string;
  /** The agent's instructions: its Markdown body, without frontmatter. */
  brief: string;
  /** Tools the agent may use, from `tools:`, e.g. "Read, Grep, Glob". */
  tools: string | null;
  /** The model it's meant to run on, from `model:`. */
  model: string | null;
}

/** The question each skill asks, for listings on the site. */
const SKILL_QUESTIONS: Record<string, string> = {
  "deep-modules": "Does this interface eliminate complexity or add to it?",
  "module-boundaries": "Are these modules properly separated, or does something link them incorrectly?",
  "information-hiding": "Is a design decision leaking out of the module that should own it?",
  "pull-complexity-down": "Is every caller doing setup the module could just do itself?",
  "general-vs-special": "Does this interface have parameters that only exist for one caller?",
  "error-design": "Is error handling pushing work onto callers that the module could handle itself?",
  "abstraction-quality": "Does this layer add anything, or just repeat the one below it?",
  "naming-obviousness": "Can this method be understood without reading another one in a different file?",
  "comments-docs": "Do these comments say something the code can't?",
  "strategic-mindset": "How much time went into design? Aim for 10 to 20 percent.",
  "design-it-twice": "Did you try a second design?",
  "code-evolution": "Does this diff fit the design you already have?",
  "complexity-recognition": "Where's the complexity coming from? Change amplification, cognitive load or unknown unknowns?",
  "red-flags": "Which design smells does this code have?",
  "design-review": "Runs the other skills in order, from a quick complexity check through a full red flags scan.",
  diagnose: "Is this file a mess? It'll pick the skill to run.",
};

/**
 * Every skill has to be in one of these, in the order they're listed on the site.
 * A new one also needs a question above, a drawing in skillIcons.ts and an answer
 * that leads to it in skillChooser.ts, a job in WHEN_TO_USE in markdown.ts and a
 * row in the README. The build and the tests check.
 */
export const PILLARS = [
  {
    icon: "Star",
    name: "Structure",
    hue: 75, // amber
    blurb: "How your code is split into modules and what each one keeps to itself.",
    skills: [
      "deep-modules",
      "module-boundaries",
      "information-hiding",
      "pull-complexity-down",
    ],
  },
  {
    icon: "Plus",
    name: "Abstraction",
    hue: 155, // green
    blurb: "Interfaces, error handling and the layers in between.",
    skills: ["general-vs-special", "error-design", "abstraction-quality"],
  },
  {
    icon: "Circle",
    name: "Clarity",
    hue: 235, // blue
    blurb: "Your names and your comments.",
    skills: ["naming-obviousness", "comments-docs"],
  },
  {
    icon: "Diamond",
    name: "Process",
    hue: 305, // violet
    blurb: "Planning a design, and reviewing changes to it later on.",
    skills: [
      "strategic-mindset",
      "design-it-twice",
      "code-evolution",
      "complexity-recognition",
    ],
  },
  {
    icon: "Waves",
    name: "Diagnostic",
    hue: 25, // red
    blurb: "Scanning for problems, or working out which skill to run.",
    skills: ["red-flags", "design-review", "diagnose"],
  },
];

// Astro bundles this module to a different depth in dev vs. build, so a fixed
// ../.. count breaks one of the two. Walk up until skills/ turns up instead.
function findSkillsDir(dir: string): string {
  while (
    !fs.existsSync(path.join(dir, "skills")) &&
    path.dirname(dir) !== dir
  ) {
    dir = path.dirname(dir);
  }
  return path.join(dir, "skills");
}

const SKILLS_DIR = findSkillsDir(import.meta.dirname);
export const REPO_ROOT = path.dirname(SKILLS_DIR);

function findPillar(slug: string) {
  const pillar = PILLARS.find((p) => p.skills.includes(slug));
  if (!pillar) throw new Error(`${slug} isn't in any pillar. Add it to PILLARS in docs/src/utils/skills.ts`);
  return pillar;
}

function questionFor(slug: string): string {
  const question = SKILL_QUESTIONS[slug];
  if (!question) throw new Error(`${slug} has no question. Add it to SKILL_QUESTIONS in docs/src/utils/skills.ts`);
  return question;
}

function extractTitle(content: string): string {
  const match = content.match(/^#\s+(.+)$/m);
  if (!match) return "";
  return match[1].trim().replace(/\s+Review Lens$/, "");
}

let _cache: Skill[] | null = null;

export function getAllSkills(): Skill[] {
  if (_cache) return _cache;

  const dirs = fs.readdirSync(SKILLS_DIR, { withFileTypes: true });
  const skills: Skill[] = [];

  for (const dir of dirs) {
    if (!dir.isDirectory()) continue;
    const skillPath = path.join(SKILLS_DIR, dir.name, "SKILL.md");
    if (!fs.existsSync(skillPath)) continue;

    const raw = fs.readFileSync(skillPath, "utf-8");
    const { data, content } = matter(raw);
    const pillar = findPillar(dir.name);
    const title = extractTitle(content);

    skills.push({
      slug: dir.name,
      name: data.name || dir.name,
      title,
      description: data.description || "",
      question: questionFor(dir.name),
      pillar: pillar.name,
      pillarIcon: pillar.icon,
      pillarHue: pillar.hue,
      content,
      lastUpdated: lastCommitDate(REPO_ROOT, skillPath),
      references: listReferences(path.join(SKILLS_DIR, dir.name, "references")),
      argumentHint: data["argument-hint"]?.replace(/^\[|\]$/g, "") ?? null,
    });
  }

  // Sort by pillar order, then by order within pillar
  const pillarOrder = PILLARS.flatMap((p) => p.skills);
  skills.sort(
    (a, b) => pillarOrder.indexOf(a.slug) - pillarOrder.indexOf(b.slug),
  );

  _cache = skills;
  return skills;
}

function listReferences(dir: string): string[] {
  return fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".md"))
        .sort()
    : [];
}

export function getAgents(): Agent[] {
  const dir = path.join(REPO_ROOT, "agents");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, content } = matter(
        fs.readFileSync(path.join(dir, f), "utf-8"),
      );
      return {
        name: data.name,
        description: data.description,
        brief: content.trim(),
        tools: data.tools ?? null,
        model: data.model ?? null,
      };
    });
}

/**
 * A skill description's first part, before its "Use when…" trigger clause,
 * for one-line listings. Descriptions without that clause are kept whole.
 */
export function summaryOf(description: string): string {
  const summary = description.split(/\.\s*Use when/i)[0].trim();
  return summary.endsWith(".") ? summary : `${summary}.`;
}

/** Throws if there's no such skill, so a wrong name fails the build instead of leaving a gap. */
export function getSkill(slug: string): Skill {
  const skill = getAllSkills().find((s) => s.slug === slug);
  if (!skill) throw new Error(`There's no skill called ${slug}`);
  return skill;
}

export function getSkillsByPillar(): {
  name: string;
  icon: string;
  hue: number;
  blurb: string;
  skills: Skill[];
}[] {
  return PILLARS.map((p) => ({ ...p, skills: p.skills.map(getSkill) }));
}

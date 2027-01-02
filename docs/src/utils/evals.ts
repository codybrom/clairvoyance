// The applied eval results shown on the homepage, read from the suite's README
// at build time so the site can't drift from the published numbers.
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "./skills";

const README = path.join(REPO_ROOT, "evals/applied/README.md");

/** What a silent case scores when the feature works but the design problem was
 * missed: the `feature-works` grader is 0.33 of a total weight of 1.33. */
const MISSED = 0.25;

export interface UnpromptedCatches {
  /** The agent both sides used, such as "Claude Sonnet 5.6". */
  model: string;
  /** Coding tasks with a design problem the request never mentions. */
  tasks: number;
  runs: number;
  /** tasks × runs, for each side. */
  attempts: number;
  /** Attempts that avoided the problem or pointed it out. */
  without: number;
  with: number;
  /** How many times as likely a catch is with Clairvoyance, such as "3.5". */
  ratio: string;
}

export function getUnpromptedCatches(): UnpromptedCatches {
  const text = fs.readFileSync(README, "utf-8");
  const runs = Number(text.match(/cases × (\d+) runs × 2 arms/)?.[1]);
  // "`claude-sonnet-5-6` agent"
  const [, family, major, minor] = text.match(/`claude-([a-z]+)-(\d+)-(\d+)` agent/) ?? [];
  // "| 03-deep-silent | 1.00 | 0.50 | ...", leaving out the clean-code controls.
  const rows = [...text.matchAll(/^\| (\d+-\S*silent\S*) \| (\S+) \| (\S+) \|/gm)].filter(
    ([, name]) => !name.includes("clean"),
  );
  const isReadable = rows.every(([, , ...scores]) => scores.every((score) => /^\d\.\d+$/.test(score)));
  if (!runs || !family || !rows.length || !isReadable) throw new Error(`${README} no longer has the silent cases in the expected form`);

  const caught = (score: string) => Math.round(((Number(score) - MISSED) / (1 - MISSED)) * runs);
  const total = (column: number) => rows.reduce((sum, row) => sum + caught(row[column]), 0);
  const withPlugin = total(2);
  const without = total(3);
  return {
    model: `Claude ${family[0].toUpperCase()}${family.slice(1)} ${major}.${minor}`,
    tasks: rows.length,
    runs,
    attempts: rows.length * runs,
    without,
    with: withPlugin,
    ratio: (withPlugin / without).toFixed(1),
  };
}

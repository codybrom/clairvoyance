// When things were last changed, from git. Needs the full history: deploy.yml
// checks it out with fetch-depth: 0.
import { execFileSync } from "node:child_process";

/** The date of the last commit to touch any of `paths`, or null if they've never been committed. */
export function lastCommitDate(repo: string, ...paths: string[]): string | null {
  const options = { cwd: repo, encoding: "utf-8" } as const;
  return execFileSync("git", ["log", "-1", "--format=%aI", "--", ...paths], options).trim() || null;
}

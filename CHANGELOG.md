# Changelog

## 1.3.3 — 2027-01-01

### Added

- **clairvoyance.fyi is redesigned**: new pages around the five pillars, a
  short quiz at `/skills` that picks a skill, a deck of cards to play with on
  `/about`, and a page about *A Philosophy of Software Design* at `/aposd`.

### Changed

- The `red-flags` description, `design-review` and the docs no longer say how
  many design smells or skills there are.

### Fixed

- The plugin loads in OpenCode 2. OpenCode 1 still works, and the install guide
  covers both.
- The skills.sh update command in the README. The old one found no skills, so
  it never updated anything. If you used it, run
  `npx skills update --source codybrom/clairvoyance`.
- The MCP server sends a proper JSON-RPC error when the site behind it is
  down, and accepts null params.
- Requests for a page's Markdown get the real answer when the page is unchanged
  or the site is down, instead of HTML.

## 1.3.2 — 2026-12-31

### Added

- A plugin icon, for plugin directory listings.
- `applied` eval suite: 59 cases that test whether a design idea gets used when
  the request names it, only hints at it, or doesn't mention it at all. Every
  skill now has at least one eval case.

### Changed

- `design-review` now has a report format: it opens with the verdict and the
  root cause, ties each symptom to that cause, and leaves naming and comment
  notes to the end.
- `design-review` calls a design sound when it finds no structural or boundary
  problem. Before, a single naming note was enough to trigger the full funnel.
- `information-hiding` now applies while building a feature, not just in a
  review: when several files each handle the same format or work out the same
  business rule, the agent delivers the feature and says it has no owner.
- `code-evolution` speaks up when a change adds one more copy of a repeated
  branch or hardcoded exception. Its reviews open with whether the change is
  designed in or bolted on, cite each special case the change adds, and list
  open questions last.
- `red-flags` reports open with the cause its findings share, and keep bugs in
  a separate section. It now catches wrappers that forward most of their
  methods.
- `red-flags` and `strategic-mindset` flag one-off exceptions for named
  customers, and recommend storing them with the customer.
- `design-it-twice` applies when you show it a design you haven't built yet and
  ask if it's right. It shows the second design in as much depth as yours.
- Evals run on Sonnet with an Opus judge.

### Fixed

- `red-flags` no longer says to apply it before merging a PR, which
  `code-evolution` has owned since 1.3.1.
- clairvoyance.fyi/install is rebuilt when only the README changes.
- Patched all known vulnerabilities in the site's dependencies.

## 1.3.1 — 2026-10-07

### Added

- **MCP server** at `https://clairvoyance.fyi/mcp` for agents that can't
  install plugins or skills. Each skill is a tool and a prompt with the same
  name and description it has in the plugin, `fetch-reference` serves skills'
  `references/` files, and skills that dispatch an agent include its brief for
  the caller to run as its own subagent. Requests carry only a skill or file
  name, so the server never receives code, file paths or prompts. Opening the
  URL in a browser shows a page about the server. See the README's MCP server
  section.
- **clairvoyance.fyi/install**: per-agent install instructions generated from
  this README (so the two can't drift), one-click MCP installs for VS Code and
  Cursor, and a "Set up with your agent" button that copies a prompt for the
  agent to install Clairvoyance itself from `/agent-setup.md`.
- **Agent discovery on clairvoyance.fyi**: Markdown versions of every page via
  `Accept: text/markdown` (including a Markdown 404), an Agent Skills
  discovery index at `/.well-known/agent-skills/index.json`, an MCP server
  card at `/mcp/server-card`, an ARD catalog at `/.well-known/ard.json`,
  WebMCP tools, a when-to-use section and scoped `llms.txt` files, JSON-LD
  (`SoftwareApplication`, plus `TechArticle` and breadcrumbs on skill pages),
  RFC 8288 `Link` headers, sitemap `lastmod` dates, and About and Contact
  pages. A small Cloudflare Worker in front of GitHub Pages (`docs/edge/`)
  handles negotiation and the MCP server.
- `AGENTS.md`: layout, checks and conventions for agents working in this repo.
- Listed in the official MCP Registry as `fyi.clairvoyance/mcp`, published
  from the new `server.json`.
- Eval suites for `design-it-twice`, `red-flags` and `design-review` in
  `evals/`, run with `claude plugin eval`.

### Changed

- `code-evolution` now owns plain diff and PR review; `red-flags` and
  `design-review` defer to it.
- `design-it-twice` triggers on "how should I structure X" and on RFC, design
  doc and ADR prompts, and requires alternatives of equal depth in design docs
  and RFCs.
- Gemini CLI is no longer listed as an install option, since it's been
  retired. The extension manifest stays in the repo for now.
- The privacy policy now covers the MCP server and exactly what it receives.

### Fixed

- `design-it-twice` uses clean-room isolation only for a design the user or
  codebase supplied, and falls back to the pre-mortem when its alternatives
  converge.
- `red-flags` now triggers on open-ended whole-file review prompts.
- Skill pages on clairvoyance.fyi showed the same "last modified" date for
  every skill; each now shows its own.

## 1.3.0 — 2026-07-22

### Removed

- **All hooks are gone — the plugin now ships only skills and the
  `clean-room-alternative` agent.**
  - The keyword-suggestion hook (`prompt-keywords.sh`): field telemetry
    showed its per-skill `grep` over the full session transcript hitting the
    hook's 5s timeout on nearly every prompt in long or MCP-heavy sessions —
    a `UserPromptSubmit` hook blocks the agent loop, so this added ~5 seconds
    of latency to almost every prompt, and the practical user response was to
    disable the whole plugin.
  - The plan-mode nudge (`enter-plan-mode.sh`): its `PostToolUse` matcher
    targeted the `EnterPlanMode` tool, which only exists in newer Claude Code
    versions, and the agent doesn't need a hook to consider design
    alternatives when planning.

  Skill routing is served by the skill descriptions themselves and by
  `/clairvoyance:diagnose` for vague symptoms — the agent picks skills fine
  without prompt-time nudging.
- The per-session state directory `~/.claude/clairvoyance/` is no longer
  used or written to. It was never cleaned up automatically, so if you ran
  earlier versions you can safely delete it.

### Added

- CI validation: a GitHub Actions workflow now runs
  `claude plugin validate --strict`, skill/agent frontmatter consistency
  checks (`scripts/check-skills.sh`), and a cross-manifest version-sync check
  on every PR touching skills or manifests — the class of check that would
  have caught 1.2.0's inert-`metadata:` frontmatter bug two releases earlier.
- `scripts/bump-version.sh`: sets the version across all 8 manifests that
  carry one (Claude, Codex, Cursor, Kimi, Gemini, npm, docs) from a single
  declarative list, with a `--check` mode used in CI.
- Marketplace entry metadata: `category`, `tags`, `homepage`, and
  `repository` for discoverability.

### Changed

- Tightened all 16 skill descriptions by ~20% (7,073 → 5,659 chars of
  context resident in every session's skill listing), keeping the
  "Use when…" triggers and "Not for X (use Y)" discriminators that drive
  routing while cutting duplicated clauses.

### Fixed

- Platform manifest versions (Codex, Cursor, Kimi, Gemini, docs site) had
  drifted to 1.2.0 while the Claude manifests said 1.3.0 — now synced via
  the new bump script.
- docs: the OpenCode install guide's version-pinning example no longer shows
  a stale tag.

## 1.2.0 — 2026-06-30

### Fixed

- **Skill frontmatter now actually takes effect.** All 16 `SKILL.md` files
  nested `allowed-tools` (and `design-it-twice` also `context`/`agent`) under
  an inert `metadata:` key, so tool pre-approval never applied and
  `design-it-twice` never forked to its clean-room subagent. Fields are now
  top-level; `design-it-twice` dispatches the `clean-room-alternative`
  subagent inline (via `Task`) instead of forking the whole skill, so the
  first design stays available to compare against — and its instructions now
  explain up front *why* isolation requires a real subagent (a design already
  in context contaminates the second attempt regardless of intent).
- Skill descriptions gained "Not for X (use Y)" disambiguation clauses;
  `deep-modules` and `pull-complexity-down` now cross-reference each other;
  restored three concrete detection examples in red-flags'
  `flag-interaction-map.md` that an earlier editing pass had flattened.
- Plugin/marketplace manifests: moved `$schema` URLs off a 404ing
  anthropic.com path onto the live schemastore.org schemas, removed
  unrecognized `metadata` nesting flagged by `claude plugin validate`, and
  switched the marketplace entry to a relative `./` source (avoids cloning
  the same repo twice at install).

### Added

- **Native plugin support for 7 more coding agents**, all sharing the same
  `skills/` directory as source of truth: Codex (real marketplace support on
  CLI ≥ 0.142.0), OpenCode (native git-sourced plugin, replacing the
  now-deprecated clone+symlink flow), Cursor (local-folder install), Gemini
  CLI (native extension with auto-discovery), and Antigravity — with Factory
  Droid, GitHub Copilot CLI, and Pi confirmed working off the existing
  layout with zero platform-specific files. README installation section
  rewritten with per-platform quick links.
- `design-review`: new "Reviewing at Scale" section and
  `references/workflow-builder.md`, mapping the five-phase funnel onto a
  parallel workflow script for codebase-wide or large-PR reviews, with
  adversarial verification of findings.

### Changed

- docs site: upgraded to Astro 7 (from 5.x) with fixes for the fonts config,
  a bundling-sensitive skills-directory resolution bug that silently broke
  every skill page, and three whitespace regressions; homepage and
  `llms.txt` platform mentions updated to match the multi-platform reality.

## 1.1.2 — 2026-03-01

### Changed

- Tightened the copy of 10 skills — trimmed redundant phrasing across
  `code-evolution`, `complexity-recognition`, `deep-modules`,
  `design-it-twice`, and six others (net −27 lines of skill text).

## 1.1.1 — 2026-02-28

### Fixed

- **Removed the model-prompt hooks on `Read|Grep` and `Write|Edit`** added in
  1.1.0 — firing a model evaluation on every file read caused rate-limit
  errors during rapid file operations.

### Added

- `prompt-keywords.sh`: keyword-triggered skill suggestions across 10 design
  topics with per-session deduplication (removed again in 1.3.0 — see above).
- `enter-plan-mode.sh`: nudges `design-it-twice` when entering plan mode
  (removed in 1.3.0).

### Changed

- docs site: WCAG contrast fixes, ARIA landmark and touch-target fixes,
  larger base font (18px), mobile pager/footer layout fixes; skills.sh
  install command corrected to `--skill '*'` (installs to detected agents
  only, rather than `--all`'s 41).

## 1.1.0 — 2026-02-27

### Added

- **Two new skills, bringing the set to 16**: `design-review` (orchestrates
  a structured five-phase design review) and `diagnose` (routes a vague
  symptom to the most relevant skill).
- `clean-room-alternative` agent: blind second-design generator backing
  `design-it-twice`'s isolation mode, plus a pre-mortem fallback reference.
- First hooks: Haiku-powered prompt hooks on `Write|Edit` and `Read|Grep`
  suggesting relevant skills during code changes and reads (replaced in
  1.1.1).
- **Docs site at clairvoyance.fyi**: landing page with demo replay viewer,
  per-skill pages with syntax highlighting and cross-links, skill catalog,
  XML sitemap, `llms.txt`/`llms-full.txt` endpoints, OG/social meta, privacy
  policy page, and a GitHub Actions deploy workflow.
- Multi-platform install documentation: `.codex/INSTALL.md`,
  `.opencode/INSTALL.md`, and a skills.sh install path alongside the Claude
  Code plugin marketplace.
- `red-flags`: new `flag-interaction-map.md` reference (replacing the report
  asset template).

### Changed

- Skill description and content updates across all 14 original skills;
  copy-as-markdown button fixed by embedding skill markdown in the page
  instead of fetching from GitHub at runtime.

## 1.0.0 — 2026-02-25

### Added

- Initial release: 14 agent skills grounded in *A Philosophy of Software
  Design* — `abstraction-quality`, `code-evolution`, `comments-docs`,
  `complexity-recognition`, `deep-modules`, `design-it-twice`,
  `error-design`, `general-vs-special`, `information-hiding`,
  `module-boundaries`, `naming-obviousness`, `pull-complexity-down`,
  `red-flags`, and `strategic-mindset` — packaged as a Claude Code plugin
  with a marketplace manifest.

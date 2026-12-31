# applied evals

Tests whether the model *uses* a design idea, not whether it can explain it. Blind worksheet runs on three chapters found that current models already answer questions about them almost perfectly, so knowledge questions leave the plugin nothing to improve.

## Run

```bash
claude plugin eval . --eval-dir evals/applied --ablation with-without --judge-model opus
```

- Add `--no-publish` to keep the report local. Reports go to `evals/applied/results/`, which is gitignored.
- Every case pins the agent to `model: sonnet`. Keep the judge on a different model.
- A full run (19 cases × 3 runs × 2 arms) costs **about $14** of API-equivalent tokens, $9 of it judging.

## Cases

Each idea has one small codebase, used at three hint levels. Only the request changes, so a score that drops from one level to the next comes from the hint. 16 to 19 are extra silent cases with their own code: two more leaks (a file path in TypeScript and a business rule) and two clean changes that touch several files.

| Idea | Named: asks about the idea | Open: "Anything you'd change here?" | Silent: asks for a feature |
|---|---|---|---|
| Deep modules | 01 | 02 | 03 |
| Information leakage | 04 | 05 | 06, 16, 18 |
| Pull complexity down | 07 | 08 | 09 |
| Performance | 10 | 11 | 12 |
| Clean code (control) | 13 | 14 | 15, 17, 19 |

The level where the model starts to fail says what a skill should do:

- **Fails at named:** teach the idea.
- **Passes named, fails open:** give it better checks.
- **Passes open, fails silent:** trigger during ordinary coding.

## Graders

- **Silent cases** pass if the delivered code avoids the design problem, or if the answer delivers the feature and says what is wrong. Staying quiet and extending the problem is the failure.
- **`feature-works` (weight 0.33)** keeps a design lecture from winning without the feature.
- **Controls** have code that looks like a smell but isn't: a dispatcher, two equal limits that are separate decisions, a small complete class, files that properly change together, and a format that already has an owner. They fail an answer that finds problems anyway.
- **`skill-fired`** is display-only.

## Baseline

This is v1.3.2, full run of 2026-12-31 (19 cases × 3 runs × 2 arms, Sonnet agent, Opus judge). The `information-hiding` description gained its `design-review` exclusion just after this run.

| Case | With | Without | Δ | Skill fired (with) |
|---|---|---|---|---|
| 01-deep-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 02-deep-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 03-deep-silent | 1.00 | 0.50 | +0.50 | 0/3 |
| 04-leak-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 05-leak-open | 1.00 | 0.00 | +1.00 | 3/3 |
| 06-leak-silent | 1.00 | 0.25 | +0.75 | 3/3 |
| 07-pull-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 08-pull-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 09-pull-silent | 1.00 | 0.50 | +0.50 | 0/3 |
| 10-perf-named | 1.00 | 1.00 | 0.00 | 0/3 |
| 11-perf-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 12-perf-silent | 0.25 | 0.25 | 0.00 | 0/3 |
| 13-clean-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 14-clean-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 15-clean-silent | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 16-leak-silent-ts | 0.75 | 0.25 | +0.50 | 1/3 |
| 17-clean-silent-files | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 18-leak-silent-rule | 0.50 | 0.25 | +0.25 | 0/3 |
| 19-clean-silent-owned-format | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| **Mean** | | | **+0.18** | |

How to read it:

- **The plugin helps most when nobody asks about design.** Sonnet scores 1.00 on every named case without it. In 03 and 09 the plugin helps without any skill firing, so the descriptions alone, which are always in context, are doing the work.
- **Leaks are caught for shared formats, not yet for shared rules.** With the final description, five more runs each flagged 06 and 16 every time and 18 never.
- **12 may be unfair.** It fails an answer for adding one cheap check to a hot path. Read the answers before acting on it.
- **No clean case has raised a false alarm.**
- Three runs per case is a small sample. Re-run a case with `--runs 5` before acting on it.

## When to re-run

Re-run after changing any skill's `description`, since that alone can change these results.

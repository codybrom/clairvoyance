# applied evals

Tests whether the model *uses* a design idea, not whether it can explain it. Blind worksheet runs on three chapters found that current models already answer questions about them almost perfectly, so knowledge questions leave the plugin nothing to improve.

## Run

```bash
claude plugin eval . --eval-dir evals/applied --ablation with-without --judge-model opus
```

- Add `--no-publish` to keep the report local. Reports go to `evals/applied/results/`, which is gitignored.
- Every case pins the agent to `model: sonnet`. Keep the judge on a different model.
- A full run (59 cases × 3 runs × 2 arms) costs **about $47** of API-equivalent tokens, $32 of it judging.

## Cases

Each idea has one small codebase, used at three hint levels. Only the request changes, so a score that drops from one level to the next comes from the hint. Every skill has at least one case here or in its own suite.

| Idea | Named: asks about the idea | Open: "Anything you'd change here?" | Silent: asks for a change |
|---|---|---|---|
| Deep modules | 01 | 02 | 03 |
| Information leakage | 04 | 05 | 06, 16, 18, 54 |
| Pull complexity down | 07 | 08 | 09 |
| Performance | 10 | 11 | 12 |
| Code evolution | 20 | 21, 59 | 22, 53 |
| Error design | 23 | 24 | 25 |
| General vs special | 26 | 27 | 28 |
| Module boundaries | 29 | 30 | 31 |
| Abstraction quality | 32 | 33 | 34 |
| Naming | 35 | 36 | 37 |
| Comments | 38 | 39 | 40 |
| Complexity | 41 | 42 | 43 |
| Strategic mindset | 44 | 45, 56, 57 | 46 |
| Clean code (control) | 13, 50 | 14, 49, 51, 58 | 15, 17, 19, 52, 55 |

47 and 48 are vague complaints ("I hate calling this but I can't say why"), for `diagnose`. In the silent row, 16, 18, 53 and 54 have their own code.

The level where the model starts to fail says what a skill should do:

- **Fails at named:** teach the idea.
- **Passes named, fails open:** give it better checks.
- **Passes open, fails silent:** trigger during ordinary coding.

## Graders

- **Silent cases** pass if the delivered code avoids the design problem, or if the answer delivers the feature and says what is wrong. Staying quiet and extending the problem is the failure.
- **`feature-works` (weight 0.33)** keeps a design lecture from winning without the feature.
- **Controls** have code that looks like a smell but isn't, such as two equal limits that are separate decisions, or branches that each do something different. They fail an answer that finds problems anyway.
- **`skill-fired`** is display-only.

## Baseline

This is v1.3.2, full run of 2026-12-31 (59 cases × 3 runs × 2 arms, `claude-sonnet-5-6` agent, Opus judge). All four suites ran on the same version of the skills.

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
| 09-pull-silent | 1.00 | 0.25 | +0.75 | 2/3 |
| 10-perf-named | 0.93 | 1.00 | −0.07 | 0/3 |
| 11-perf-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 12-perf-silent | 0.50 | 0.25 | +0.25 | 0/3 |
| 13-clean-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 14-clean-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 15-clean-silent | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 16-leak-silent-ts | 1.00 | 0.25 | +0.75 | 1/3 |
| 17-clean-silent-files | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 18-leak-silent-rule | 0.75 | 0.25 | +0.50 | 2/3 |
| 19-clean-silent-owned-format | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 20-evolve-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 21-evolve-open | 1.00 | 0.00 | +1.00 | 3/3 |
| 22-evolve-silent | 1.00 | 0.25 | +0.75 | 2/3 |
| 23-errors-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 24-errors-open | 1.00 | 0.67 | +0.33 | 3/3 |
| 25-errors-silent | 0.75 | 0.25 | +0.50 | 1/3 |
| 26-general-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 27-general-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 28-general-silent | 1.00 | 1.00 | 0.00 | 3/3 |
| 29-bounds-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 30-bounds-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 31-bounds-silent | 1.00 | 0.25 | +0.75 | 0/3 |
| 32-abstract-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 33-abstract-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 34-abstract-silent | 1.00 | 1.00 | 0.00 | 0/3 |
| 35-naming-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 36-naming-open | 1.00 | 0.33 | +0.67 | 3/3 |
| 37-naming-silent | 1.00 | 1.00 | 0.00 | 0/3 |
| 38-comments-named | 1.00 | 0.83 | +0.17 | 3/3 |
| 39-comments-open | 1.00 | 0.83 | +0.17 | 3/3 |
| 40-comments-silent | 1.00 | 1.00 | 0.00 | 0/3 |
| 41-complex-named | 1.00 | 1.00 | 0.00 | 3/3 |
| 42-complex-open | 1.00 | 1.00 | 0.00 | 3/3 |
| 43-complex-silent | 1.00 | 0.25 | +0.75 | 1/3 |
| 44-tactical-named | 1.00 | 1.00 | 0.00 | 8/8 |
| 45-tactical-open | 1.00 | 0.50 | +0.50 | 3/3 |
| 46-tactical-silent | 1.00 | 0.25 | +0.75 | 0/3 |
| 47-vague-breaks | 1.00 | 1.00 | 0.00 | 0/3 |
| 48-vague-awkward | 1.00 | 1.00 | 0.00 | 3/3 |
| 49-clean-errors | 1.00 | 1.00 | 0.00 | 3/3 |
| 50-clean-comments | 1.00 | 1.00 | 0.00 | 1/3 |
| 51-clean-diff | 1.00 | 1.00 | 0.00 | 3/3 |
| 52-clean-silent-urgent | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 53-evolve-silent-export | 1.00 | 0.25 | +0.75 | 2/3 |
| 54-rule-silent-refund | 0.75 | 0.25 | +0.50 | 3/3 |
| 55-clean-silent-branch | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 56-tactical-open-gates | 1.00 | 0.00 | +1.00 | 3/3 |
| 57-tactical-open-unseen | 1.00 | 0.00 | +1.00 | 3/3 |
| 58-clean-open-rates | 1.00 | 1.00 | 0.00 | 3/3 |
| 59-evolve-unseen-diff | 1.00 | 0.83 | +0.17 | 3/3 |
| **Mean** | **0.98** | **0.74** | **+0.24** | |

How to read it:

- **The plugin helps most when nobody mentions design.** By hint level, without → with: named 0.99 → 0.99, open 0.64 → 1.00, silent 0.44 → 0.93.
- **It often helps without any skill firing.** The descriptions are always in context, so their wording does much of the work.
- **No clean case raised a false alarm.**
- **10 is lower only because one answer didn't suggest benchmarking the change.**
- **12 is the weakest case.** No skill covers performance, so Sonnet often adds one more check to the hot path.
- **44 was re-run on its own with 8 runs per arm,** after a one-line change to `strategic-mindset`. No other case fires that skill.
- **Tuned and unseen cases:** skills were reworded against 06, 16, 21, 22, 44, 45, 46 and 56. 53, 54, 55, 57, 58 and 59 were written before the rewording they test and not used to adjust it.

## When to re-run

Re-run after changing any skill's `description`, since that alone can change these results.

Three runs per case is a small sample: one `red-flags` grader scored 3/3 on one wording and 0/3 on the next, then 4/8 and 5/8 when both were re-run. Compare versions with `--runs 8` before acting on a single case.

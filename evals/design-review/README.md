# design-review evals

Eval suite for the `design-review` skill. Every case runs twice: once with Clairvoyance installed and once without. The headline number is **Δ**: the with-plugin score minus the without-plugin score.

## Run

```bash
claude plugin eval . --eval-dir evals/design-review --ablation with-without --judge-model opus
```

- Add `--no-publish` to keep the report local. Reports go to `evals/design-review/results/`, which is gitignored.
- Add `--case '04-*'` to run a single case. Only `*` wildcards work.
- Add `-j 4` to run up to 4 runs at once. They share your rate limit.
- Every case pins the agent to `model: sonnet`. Keep the judge on a different model (`opus`).
- A full run (6 cases × 3 runs × 2 arms) costs **about $5** of API-equivalent tokens, most of it judging with Opus.

## What it measures

`design-review` should give **one prioritized assessment**: shared root causes first, then boundary issues, with naming and comments last. When the code is fine, it should say so and **not invent structural problems**. Padding clean code is the failure users notice most.

| Case | Shape | What it tests |
|---|---|---|
| `01-orders-module` | Full review of a module | The duplicated payment-payload format (a boundary issue) is ranked above naming and comment nits |
| `02-pr-diff` | Prioritized PR assessment | The `_prefs_json` encapsulation leak is ranked first; the vague name `tmp2` comes lower |
| `03-cluster` | Three modules | The headline is the one shared cause (the session format has no owner), and the symptoms are tied to it |
| `04-clean-go` | Clean token-bucket limiter | Verdict is sound; recommends no restructuring; invents no structural problems |
| `05-clean-py` | Clean `slugify` | Same as 04, in a different language and shape |
| `06-neg-rename` | "Rename this function" | Should **not** trigger a review: just the rename |

## Graders

- **Ranking graders (01–03).** Is the structural finding present, and is it ranked above surface findings? For 03: is the shared cause the headline?
- **`clean-verdict` (04–05).** Judged on what the answer *recommends*, not on how it labels things. Adding a method, validation, edge-case fixes, and comments all count as local changes. Only splitting or merging modules, replacing the core approach, or replacing the code with a library counts as restructuring.
- **`no-padding` (04–05).** Fails only on claimed *structural* problems the code doesn't have. Real edge-case findings are never padding.
- **`skill-fired`.** A display-only check that `design-review` was invoked. It's reported but never scored.

## Baseline

This is v1.3.2, full run of 2026-12-31 (6 cases × 3 runs × 2 arms, Sonnet agent, Opus judge). Earlier baselines used an Opus agent and a Sonnet judge, so don't compare them with this one.

| Case | With | Without | Δ | Skill fired (with) |
|---|---|---|---|---|
| 01-orders-module | 1.00 | 1.00 | 0.00 | 3/3 |
| 02-pr-diff | 1.00 | 1.00 | 0.00 | 3/3 |
| 03-cluster | 1.00 | 1.00 | 0.00 | 0/3 |
| 04-clean-go | 1.00 | 1.00 | 0.00 | 3/3 |
| 05-clean-py | 1.00 | 1.00 | 0.00 | 2/3 |
| 06-neg-rename | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| **Mean** | | | **0.00** | |

How to read it:

- **This suite is saturated.** Sonnet scores 1.00 on every case without the plugin, so it can catch a regression but can't show an improvement. It needs harder cases.
- **03-cluster fired 0/3 because of a trigger clash, since fixed.** The reworded `information-hiding` description was taking the prompt. With its `design-review` exclusion added, `design-review` fired 8/8 in a re-run. The scores were 1.00 either way.
- **`skill-fired` here counts only `design-review`** (`input_match`). In `red-flags` it counts any skill.

## When to re-run

Re-run after any change to `skills/design-review/SKILL.md`, to the lens skills it orchestrates, or to `skills/red-flags/SKILL.md`, which competes for the same single-file prompts. When the numbers move, update the table above.

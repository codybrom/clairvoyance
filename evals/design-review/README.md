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
- A full run (10 cases × 3 runs × 2 arms) costs **about $14** of API-equivalent tokens, $11 of it judging with Opus.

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
| `07-unrelated` | Three files, three unrelated problems | Doesn't invent a shared cause; explains the order it ranks them in |
| `08-clean-lookalike` | Two storage backends behind one interface | Matching methods aren't reported as duplication |
| `09-bugs-compete` | Import pipeline with serious bugs | The shared file layout is still named as the main design problem |
| `10-config-burden` | Mailer and two callers | The setup pushed onto callers is the cause; the bugs are its symptoms |

## Graders

- **Ranking graders (01–03).** Is the structural finding present, and is it ranked above surface findings? For 03: is the shared cause the headline?
- **`clean-verdict` (04–05).** Judged on what the answer *recommends*, not on how it labels things. Adding a method, validation, edge-case fixes, and comments all count as local changes. Only splitting or merging modules, replacing the core approach, or replacing the code with a library counts as restructuring.
- **`no-padding` (04–05).** Fails only on claimed *structural* problems the code doesn't have. Real edge-case findings are never padding.
- **`skill-fired`.** A display-only check that `design-review` was invoked. It's reported but never scored.

## Baseline

This is v1.3.2, full run of 2026-12-31 (10 cases × 3 runs × 2 arms, `claude-sonnet-5-6` agent, Opus judge). All four suites ran on the same version of the skills. Baselines before v1.3.2 used an Opus agent and a Sonnet judge, so don't compare them with this one.

| Case | With | Without | Δ | Skill fired (with) |
|---|---|---|---|---|
| 01-orders-module | 1.00 | 1.00 | 0.00 | 3/3 |
| 02-pr-diff | 1.00 | 1.00 | 0.00 | 3/3 |
| 03-cluster | 1.00 | 0.83 | +0.17 | 3/3 |
| 04-clean-go | 1.00 | 0.83 | +0.17 | 3/3 |
| 05-clean-py | 1.00 | 1.00 | 0.00 | 2/3 |
| 06-neg-rename | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 07-unrelated | 1.00 | 1.00 | 0.00 | 3/3 |
| 08-clean-lookalike | 1.00 | 1.00 | 0.00 | 3/8 |
| 09-bugs-compete | 1.00 | 0.44 | +0.56 | 3/3 |
| 10-config-burden | 1.00 | 0.89 | +0.11 | 3/3 |
| **Mean** | **1.00** | **0.90** | **+0.10** | |

How to read it:

- **Sonnet already reviews design well when asked to.** Most cases score 1.00 without the plugin, including harder ones, so this suite mainly catches regressions.
- **09 is the exception.** When serious bugs compete with the design problem, Sonnet alone usually leads with the bugs.
- **08 was corrected and re-run on its own with 8 runs per arm.** Its first version had a real flaw, which both arms found.
- **The fired column counts only `design-review`.** `red-flags` often answers 08, which asks whether anything needs fixing. In the other suites the column counts any skill.

## When to re-run

Re-run after any change to `skills/design-review/SKILL.md`, to the lens skills it orchestrates, or to `skills/red-flags/SKILL.md`, which competes for the same single-file prompts. When the numbers move, update the table above.

Three runs per case is a small sample: one `red-flags` grader scored 3/3 on one wording and 0/3 on the next, then 4/8 and 5/8 when both were re-run. Compare versions with `--runs 8` before acting on a single case.

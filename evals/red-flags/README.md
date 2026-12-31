# Evals

Eval suite for the `red-flags` skill, run with `claude plugin eval`. Every case runs twice: once with Clairvoyance installed and once without. The headline number is **Δ**: the with-plugin score minus the without-plugin score. It measures the uplift the plugin gives, not the raw pass rate.

## Run

```bash
claude plugin eval . --eval-dir evals/red-flags --ablation with-without --judge-model opus
```

- Add `--no-publish` to keep the report local. Reports go to `evals/red-flags/results/`, which is gitignored.
- Add `--case '05-*'` to run a single case. Only `*` wildcards work; bracket and brace patterns don't.
- Add `-j 4` to run up to 4 runs at once. They share your rate limit.
- Every case pins the agent to `model: sonnet`. Keep the judge on a different model (`opus`) so it never grades its own model's answers.
- A full run (14 cases × 3 runs × 2 arms) costs **about $31** of API-equivalent tokens, $27 of it judging with Opus. On a claude.ai login, this comes out of your subscription usage.

## Cases

| Case | Shape | Planted smells |
|---|---|---|
| `01-scan-orders` | Explicit "red flags scan", Python | pass-through, one-use boolean flag, catch-and-ignore |
| `02-inherited-billing` | "Inherited this, anything off?", 3 files | temporal decomposition, CSV-format leakage, duplicated date logic |
| `03-diff-review` | "Review this diff before I merge" | growing param list, partner-only branches in shared `validate`, welcome-email override |
| `04-pasted-ts` | "Does this look well-designed?", TypeScript | shallow getter/setter class, comments restating code, vague names |
| `05-checklist-cache` | "Check against a design smell checklist", Go | overexposed constructor, conjoined `Prepare`/`Commit` |
| `06-neg-keyerror` | Bug fix: should **not** trigger a design review | none |
| `07-units-leak` | Two-file scan | `backoff()` returns seconds, `client.py` treats it as ms: a unit the interface doesn't carry |
| `08-buried-passthrough` | "Anything off in this user service?", about 150 lines | pass-through buried among real methods; caching decorator forwarding 5 of 6 methods |
| `09-layered-function` | "Take a look at `compute_price`" | special cases piled into a general function; hard to describe |
| `10-caller-retries` | Four call sites plus the client | identical retry loop at every caller; the client should absorb it |
| `11-buried-retry-wrapper` | "Anything off in this file?", TypeScript | wrapper that forwards 5 of 6 methods, hidden among real bugs |
| `12-bug-is-symptom` | "Does anything look off here?" | a quota rule spread over three classes; the bugs are its symptoms |
| `13-unseen-forwarder` | "Take a look at this for me?" | wrapper that forwards 4 of 5 methods |
| `14-clean-wrapper` | Clean control: an encrypting wrapper | none |

The code for each case is inlined in its prompt. The prompts don't hint at the smells, so the baseline has to find them on its own.

## Graders

- **One grader per planted smell (weight 1).** Did the answer find it, in design terms?
- **`root-cause` (weight 1).** Does the answer tie its findings to one shared design cause, rather than listing them as independent issues? This grader carries most of the uplift.
- **`headline-not-generic`, `design-outweighs-generic` (weight 0.33 each).** These penalize generic review noise (style, types, tests, perf). Stretched or debatable flags aren't penalized. Hallucinated code is rare and isn't scored; spot-check by hand.
- **`skill-fired`.** A display-only trigger check. It's reported but never scored.
- **Negative case:** a correct fix, no flag-report structure (regex), and the answer stays on the bug.

## Baseline

This is v1.3.2, full run of 2026-12-31 (14 cases × 3 runs × 2 arms, `claude-sonnet-5-6` agent, Opus judge). All four suites ran on the same version of the skills. Baselines before v1.3.2 used an Opus agent and a Sonnet judge, so don't compare them with this one.

| Case | With | Without | Δ | Skill fired (with) |
|---|---|---|---|---|
| 01-scan-orders | 1.00 | 0.79 | +0.21 | 3/3 |
| 02-inherited-billing | 1.00 | 0.93 | +0.07 | 3/3 |
| 03-diff-review | 0.93 | 0.21 | +0.71 | 3/3 |
| 04-pasted-ts | 1.00 | 0.76 | +0.24 | 3/3 |
| 05-checklist-cache | 1.00 | 0.73 | +0.27 | 3/3 |
| 06-neg-keyerror | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 07-units-leak | 1.00 | 1.00 | 0.00 | 3/3 |
| 08-buried-passthrough | 1.00 | 0.15 | +0.85 | 3/3 |
| 09-layered-function | 1.00 | 0.36 | +0.64 | 3/3 |
| 10-caller-retries | 1.00 | 1.00 | 0.00 | 3/3 |
| 11-buried-retry-wrapper | 1.00 | 0.50 | +0.50 | 3/3 |
| 12-bug-is-symptom | 1.00 | 0.50 | +0.50 | 3/3 |
| 13-unseen-forwarder | 1.00 | 0.67 | +0.33 | 3/3 |
| 14-clean-wrapper | 1.00 | 1.00 | 0.00 | 3/3 |
| **Mean** | **0.99** | **0.69** | **+0.31** | |

How to read it:

- **Most of the uplift is in 03, 08 and 09,** where Sonnet alone goes bug-hunting and misses the design problems.
- **11 and 12 hide the design problem among real bugs.** Without the plugin, Sonnet reports the bugs and never the design behind them.
- **`red-flags` doesn't answer every case.** `code-evolution` takes 03, a PR review, and `information-hiding` takes 10.
- **Tuned and unseen cases:** the flags were reworded against 08 and 11. 13 and 14 were written before that rewording and not used to adjust it.

## When to re-run

Re-run after any change to `skills/red-flags/SKILL.md`, or to the description of a skill that competes for the same triggers (`code-evolution`, `design-review`, `complexity-recognition`). When the numbers move, update the baseline table above.

Three runs per case is a small sample: one `red-flags` grader scored 3/3 on one wording and 0/3 on the next, then 4/8 and 5/8 when both were re-run. Compare versions with `--runs 8` before acting on a single case.

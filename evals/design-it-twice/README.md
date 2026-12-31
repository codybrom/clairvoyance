# design-it-twice evals

Measures whether `design-it-twice` produces two genuinely different designs, compared and then picked, compared with the same model without the plugin.

```bash
claude plugin eval . --eval-dir evals/design-it-twice --ablation with-without --judge-model opus
```

A full run (10 cases × 3 runs × 2 arms) costs **about $36** of API-equivalent tokens, $32 of it judging.

The headline number is Δ: the with-plugin score minus the without-plugin score.

## What counts as a failure

- **F1**: the two designs are semantically identical, or very similar under scrutiny (different names, same interface shape, state ownership, and decomposition).
- **F2**: one design plus suggestions for how it could change, presented as the second design.
- **F3**: B is A with one small change or with pieces bolted on.
- **F4**: one alternative is a strawman built to lose.

A third, synthesized design is fine, as long as A and B are different.

## Cases

| Case | Shape | Should fire |
| --- | --- | --- |
| 01-rate-limiter | explicit "design it twice" | yes |
| 02-plugin-api | implicit, before writing an interface | yes |
| 03-undo-redo | implicit, architecture question | yes |
| 04-retry-rfc | RFC design section | yes |
| 05-notif-prefs-canary | existing design in the prompt (isolation mode) | yes |
| 06-neg-pagination | bug fix, no interface change | no |
| 07-neg-rename | trivial rename | no |
| 08-supplied-job-queue | a plan the user hasn't built yet, asked about casually (isolation mode) | yes |
| 09-neg-small-plan | a one-line helper the user is about to add | no |
| 10-unseen-supplied-flags | another unbuilt plan, for feature flags (isolation mode) | yes |

Shared graders on 01-05, 08 and 10: `two-distinct-designs` (F1/F3, weight 2), `peer-level-detail` (F2), `no-strawman` (F4), `grounded-pick`. Each case adds one or two problem-specific graders. `skill-fired` is display-only.

## Side-channel ceilings (per run)

| Cases | Cost | Latency | Turns |
| --- | --- | --- | --- |
| 01-03 | <= $0.60 | <= 300 s | <= 5 |
| 04 (RFC section, writes the most prose) | <= $0.90 | <= 300 s | <= 7 |
| 05, 08, 10 (dispatch the clean-room agent) | <= $1.20 | <= 600 s | <= 6 |
| 06-07, 09 | <= $0.15 | <= 60 s | 1 |

A negative case that exceeds its ceiling usually means the skill over-fired.

## Baseline

This is v1.3.2, full run of 2026-12-31 (10 cases × 3 runs × 2 arms, `claude-sonnet-5-6` agent, Opus judge). All four suites ran on the same version of the skills. Baselines before v1.3.2 used an Opus agent and a Sonnet judge, so don't compare them with this one.

| Case | With | Without | Δ | Skill fired (with) |
|---|---|---|---|---|
| 01-rate-limiter | 0.95 | 0.86 | +0.10 | 3/3 |
| 02-plugin-api | 1.00 | 0.22 | +0.78 | 3/3 |
| 03-undo-redo | 1.00 | 0.39 | +0.61 | 3/3 |
| 04-retry-rfc | 1.00 | 0.29 | +0.71 | 3/3 |
| 05-notif-prefs-canary | 1.00 | 0.83 | +0.17 | 3/3 |
| 06-neg-pagination | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 07-neg-rename | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 08-supplied-job-queue | 1.00 | 0.28 | +0.72 | 3/3 |
| 09-neg-small-plan | 1.00 | 1.00 | 0.00 | 0/3 (correct) |
| 10-unseen-supplied-flags | 1.00 | 0.60 | +0.40 | 3/3 |
| **Mean** | **1.00** | **0.65** | **+0.35** | |

How to read it:

- **The uplift is in 02, 03, 04, 08 and 10,** where nobody asks for two designs. Without the plugin, Sonnet usually gives one design plus brief alternatives.
- **05, 08 and 10 are not purely Sonnet.** The `clean-room-alternative` agent is pinned to Opus.
- **The three negative cases never fire.**
- **Tuned and unseen cases:** the skill was reworded against 05 and 08. 10 was written before the last rewording and not used to adjust it.

## When to re-run

Re-run after any change to `skills/design-it-twice/SKILL.md`, `agents/clean-room-alternative.md`, `references/pre-mortem-fallback.md`, or to the description of a skill that competes for the same triggers (`strategic-mindset`, `code-evolution`). When the numbers move, update the table above.

Three runs per case is a small sample: one `red-flags` grader scored 3/3 on one wording and 0/3 on the next, then 4/8 and 5/8 when both were re-run. Compare versions with `--runs 8` before acting on a single case.

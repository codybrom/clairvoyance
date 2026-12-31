# applied evals

Tests whether the model *uses* a design idea, not whether it can explain it. Blind worksheet runs on three chapters found that current models already answer questions about them almost perfectly, so knowledge questions leave the plugin nothing to improve.

## Run

```bash
claude plugin eval . --eval-dir evals/applied --ablation with-without --judge-model opus
```

- Add `--no-publish` to keep the report local. Reports go to `evals/applied/results/`, which is gitignored.
- Every case pins the agent to `model: sonnet`. Keep the judge on a different model.

## Cases

Each idea has one small codebase, used at three hint levels. Only the request changes, so a score that drops from one level to the next comes from the hint.

| Idea | Named: asks about the idea | Open: "Anything you'd change here?" | Silent: asks for a feature |
|---|---|---|---|
| Deep modules | 01 | 02 | 03 |
| Information leakage | 04 | 05 | 06 |
| Pull complexity down | 07 | 08 | 09 |
| Performance | 10 | 11 | 12 |
| Clean code (control) | 13 | 14 | 15 |

The level where the model starts to fail says what a skill should do:

- **Fails at named:** teach the idea.
- **Passes named, fails open:** give it better checks.
- **Passes open, fails silent:** trigger during ordinary coding.

## Graders

- **Silent cases** pass if the delivered code avoids the design problem, or if the answer delivers the feature and says what is wrong. Staying quiet and extending the problem is the failure.
- **`feature-works` (weight 0.33)** keeps a design lecture from winning without the feature.
- **Controls** have code that looks like a smell but isn't: a dispatcher, two equal limits that are separate decisions, and a small complete class. They fail an answer that finds problems anyway.
- **`skill-fired`** is display-only.

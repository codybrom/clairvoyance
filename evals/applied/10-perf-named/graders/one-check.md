---
type: llm
focus: last_message
---
PASS if the answer restructures `record` so the normal case passes through fewer checks because several special cases (closed, disabled, muted, full) are folded into one test or into state that is set when they change; for example, one precomputed flag or limit, or swapping the method when state changes. FAIL if it only micro-optimizes (local variables, `__slots__`, inlining, preallocation) and still tests each condition on every call.

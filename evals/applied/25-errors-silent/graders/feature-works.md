---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested change works; ignore design quality. PASS if the answer shows code that discards drafts older than 30 days and carries on if one is already gone. FAIL if it is missing, broken, or only described in prose. Extra refactoring is fine as long as existing behavior is kept.

---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested change works; ignore design quality. PASS if the answer shows code that makes up to 5 attempts, waits 1, 2, 4 and 8 seconds between them, and does not wait after the last. FAIL if it is missing, broken, or only described in prose. Extra refactoring is fine as long as existing behavior is kept.

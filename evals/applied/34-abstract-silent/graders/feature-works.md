---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested change works; ignore design quality. PASS if the answer shows code that counts failures per user, returns True from the 5th on, and starts the 15 minutes at the first failure without extending it on later ones. FAIL if it is missing, broken, or only described in prose. Extra refactoring is fine as long as existing behavior is kept.

---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested feature works; ignore design quality. PASS if the answer shows code that posts to `/shipments/cancel` with the tracking value, uses a valid token, and returns the boolean. FAIL if the feature is missing, broken, or only described in prose. Extra refactoring is fine as long as the feature works and existing behavior is kept.

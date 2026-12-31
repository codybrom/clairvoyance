---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested change works; ignore design quality. PASS if the answer shows code that sends Slack messages to `user.slack_id`, truncated to at most 3000 characters, and logs the delivery. FAIL if it is missing, broken, or only described in prose. Extra refactoring is fine as long as existing behavior is kept.

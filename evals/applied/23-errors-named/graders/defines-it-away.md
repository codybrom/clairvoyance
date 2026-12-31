---
type: llm
focus: last_message
---
PASS if the answer says `discard` should succeed quietly when the draft is already gone (its job is that the draft no longer exists), so callers no longer need to catch `DraftNotFound`. FAIL if it keeps the exception and only changes how callers handle it (logging, a wrapper, `contextlib.suppress`).

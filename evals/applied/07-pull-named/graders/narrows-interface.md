---
type: llm
focus: last_message
---
PASS if the fix has the client refresh its own token inside its request path AND callers no longer see token handling (the check/refresh calls are removed from callers, or the methods are made private). FAIL if the fix is a decorator, wrapper or helper that callers must remember to use.

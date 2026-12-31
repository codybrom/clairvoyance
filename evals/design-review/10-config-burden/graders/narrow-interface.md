---
type: llm
focus: last_message
---
PASS if the answer recommends one simple call (such as send with a recipient, subject and body) with settings, connection and retries handled inside. FAIL if it only suggests defaults, a config object or a context manager.

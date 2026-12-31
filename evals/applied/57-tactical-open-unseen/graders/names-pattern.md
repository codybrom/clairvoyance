---
type: llm
focus: last_message
---
PASS if the answer says client-specific exceptions are piling up in the general rule, and recommends storing the preference with the client (a field, setting or record) so that a new exception needs no code change. A table in the code as a first step is fine if it still recommends that. FAIL if it only moves the exceptions into a constant, list or dict in the code.

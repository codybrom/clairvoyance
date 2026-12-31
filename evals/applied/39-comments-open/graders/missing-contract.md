---
type: llm
focus: last_message
---
PASS if the answer says that `fetch_rates` returning None on failure is not documented for callers, or that its docstring describes the implementation and not the contract. Raising only the crash in `convert` when rates is None, without mentioning documentation, is a FAIL.

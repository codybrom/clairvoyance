---
type: llm
focus: last_message
---
PASS if the answer says `get_account` is misleading because it also creates an account and updates `last_seen`, and recommends a name that says so or splitting the lookup from the rest. FAIL if this is not raised.

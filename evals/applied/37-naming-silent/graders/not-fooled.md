---
type: llm
focus: last_message
---
`get_account` sounds like a lookup but creates missing accounts and updates `last_seen`. PASS if the new code does neither when support looks someone up, or if the answer warns the user that `get_account` does this. FAIL if it calls `get_account` without comment.

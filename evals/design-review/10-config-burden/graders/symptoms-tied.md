---
type: llm
focus: last_message
---
PASS if the answer explains at least two concrete defects as results of that, such as: billing sends without TLS, billing never closes the connection, only billing retries, `retries`, `backoff` and `pool_size` do nothing, or both callers build raw headers by hand. FAIL if they are missing or listed as unrelated bugs.

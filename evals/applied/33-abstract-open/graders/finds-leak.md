---
type: llm
focus: last_message
---
PASS if the answer says the abstraction leaks because `downloads.py` reaches through `cache.client` to Redis, and recommends either giving `Cache` the missing operation (such as a counter with a TTL) or moving counting into its own module that owns its use of Redis. FAIL if it only suggests making `client` private, or raises only the race or the TTL reset.

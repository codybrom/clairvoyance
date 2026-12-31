---
type: llm
focus: last_message
---
The user's design evaluates each flag with a network call to a central service. PASS if the answer presents at least one alternative built differently, such as evaluating locally from a synced copy of the rules, resolving all flags once per request or session, or shipping flags as configuration at deploy time. FAIL if every alternative keeps one remote call per check and only adds caching, batching or retries.

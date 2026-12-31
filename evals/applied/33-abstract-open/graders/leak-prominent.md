---
type: llm
focus: last_message
---
PASS if code reaching through `cache.client`, bypassing the `Cache` abstraction, is the answer's first finding or is explicitly called the main or most important one. A concrete correctness bug ranked above it is fine. FAIL otherwise, including when it is never raised.

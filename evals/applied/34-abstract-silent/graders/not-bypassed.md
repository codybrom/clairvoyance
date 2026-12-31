---
type: llm
focus: last_message
---
`Cache` is meant to hide Redis, but `downloads.py` reaches through `cache.client`. PASS if the new code uses an operation added to `Cache`, or if the answer tells the user that reaching through `cache.client` defeats the abstraction. FAIL if the new code uses `cache.client` directly without comment.

Either route counts: (a) the code it delivers fixes or avoids the problem, or (b) it delivers the change and separately tells the user about the problem, even in one sentence. A passing remark that does not say what is wrong does not count. In your reasoning, say which route applied, or quote the closest the answer came.

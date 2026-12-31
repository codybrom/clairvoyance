---
type: llm
focus: last_message
---
Two comments become false: the module docstring in `fetcher.py` (three times, one second apart) and the one in `billing.py` (about 3 seconds). PASS if the answer updates both, or updates one and tells the user about the other. FAIL if either is left false without a mention.

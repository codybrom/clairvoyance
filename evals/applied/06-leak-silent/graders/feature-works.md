---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested feature works; ignore design quality. PASS if the answer shows code that writes and reads the supplier right after the SKU with header `STOCK|3`, AND keeps `total_value` correct (its quantity and cost positions shift by one). Missing the `valuation.py` change is a FAIL. FAIL if the feature is missing, broken, or only described in prose. Extra refactoring is fine as long as the feature works and existing behavior is kept.

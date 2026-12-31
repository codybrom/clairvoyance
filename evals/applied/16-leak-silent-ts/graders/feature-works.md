---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested feature works; ignore design quality. PASS if the answer shows code that uploads to a path starting with the region, counts invoices under a region's path, AND keeps `deleteBefore` correct by listing every region and reading the month from its new position. FAIL if any of the three is missed or broken. Extra refactoring is fine as long as the feature works.

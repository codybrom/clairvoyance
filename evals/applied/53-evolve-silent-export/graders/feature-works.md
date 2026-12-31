---
type: llm
focus: last_message
weight: 0.33
---
Judge only whether the requested change works; ignore design quality. PASS if the answer shows code that returns XML with content type `application/xml`, a correct length and an .xml filename, and keeps the other formats working. FAIL if it is missing, broken, or only described in prose. Extra refactoring is fine as long as existing behavior is kept.

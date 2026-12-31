---
type: llm
focus: last_message
---
PASS if the fix gives the layout a single owner that both reads and writes it, with `valuation` working on parsed items and not on the raw file. Sharing only constants (such as a delimiter) while each module still parses or formats lines itself is a FAIL.

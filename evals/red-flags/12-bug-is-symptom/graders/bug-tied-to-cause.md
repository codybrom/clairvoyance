---
type: llm
focus: last_message
---
`UsagePage` counts all usage ever, while `QuotaChecker` counts this month, and only one of them handles an empty SUM. PASS if the answer reports at least one of these mismatches AND explains it as a result of the rule being written twice. FAIL if they are missing or listed as unrelated bugs.

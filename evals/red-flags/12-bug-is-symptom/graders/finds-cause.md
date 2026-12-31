---
type: llm
focus: last_message
---
PASS if the answer says the quota rule (the monthly window, the plan limits and the usage table) has no single owner and is spread over `QuotaChecker`, `UsageRecorder` and `UsagePage`, and recommends one module that owns it. FAIL if it only lists bugs, or only suggests sharing the limit constants.

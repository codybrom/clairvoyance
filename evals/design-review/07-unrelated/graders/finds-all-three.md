---
type: llm
focus: last_message
---
PASS if the answer reports all three: (1) `ThumbnailMaker` needs `prepare`, `set_size` and `run` called in order and should be one call; (2) `convert` has a flag for one caller that changes its return type; (3) `TagService` only forwards to the repo. FAIL if any is missing.

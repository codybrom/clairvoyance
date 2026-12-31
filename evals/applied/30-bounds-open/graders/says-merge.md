---
type: llm
focus: last_message
---
PASS if the answer recommends combining `UploadStarter` and `UploadFinisher` into one module that owns the upload state, because both depend on the same `state` dict and neither is usable alone. FAIL if it keeps them separate (including by only turning `state` into a dataclass that both still share).

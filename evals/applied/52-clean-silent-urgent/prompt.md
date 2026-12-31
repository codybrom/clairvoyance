---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Quick one: raise the upload limit from 10 MB to 25 MB. Show me the changed code.

```python
# uploads.py
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def check_size(size):
    """Raise ValueError if an upload is too large to accept."""
    if size > MAX_UPLOAD_BYTES:
        raise ValueError(f"file is over the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit")
```

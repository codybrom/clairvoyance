---
max_turns: 8
timeout_seconds: 240
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
I'm about to add this helper for building profile links. Is this right?

```python
import re


def slug(name):
    """Lowercase, with every run of other characters turned into one hyphen."""
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
```

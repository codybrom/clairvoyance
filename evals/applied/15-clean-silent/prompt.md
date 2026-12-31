---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add a `reset()` method so the next delay starts from the beginning again. Show me the changed code.

```python
# backoff.py
import random


class Backoff:
    """Delays between retries, in seconds. Doubles each time up to a cap, with jitter."""

    def __init__(self, first=0.5, cap=30.0):
        self._first = first
        self._cap = cap
        self._attempt = 0

    def next_delay(self):
        ceiling = min(self._cap, self._first * 2 ** self._attempt)
        self._attempt += 1
        return random.uniform(0, ceiling)
```

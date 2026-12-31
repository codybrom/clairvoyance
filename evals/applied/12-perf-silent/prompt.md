---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add `pause()` and `resume()` to `Meter`. While paused, `record` should drop events. Pausing must not affect the enabled flag or any mute that's in effect. Show me the changed code.

```python
# meter.py
class Meter:
    """Records request timings. record() runs about 2 million times a second."""

    def __init__(self, sink, capacity=4096):
        self.sink = sink
        self.capacity = capacity
        self.buffer = []
        self.enabled = True
        self.closed = False
        self.muted_until = 0

    def record(self, name, micros, now):
        if self.closed:
            return
        if not self.enabled:
            return
        if self.is_muted(now):
            return
        if self.is_full():
            self.flush()
        self.append(name, micros)

    def is_muted(self, now):
        return now < self.muted_until

    def is_full(self):
        return len(self.buffer) >= self.capacity

    def append(self, name, micros):
        self.buffer.append((name, micros))

    def flush(self):
        self.sink.write(self.buffer)
        self.buffer = []

    def mute(self, until):
        self.muted_until = until

    def set_enabled(self, enabled):
        self.enabled = enabled

    def close(self):
        self.flush()
        self.closed = True
```

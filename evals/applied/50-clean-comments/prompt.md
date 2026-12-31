---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Are the comments in here any good?

```python
# window.py
def in_window(start, end, minute):
    """Whether minute falls in a daily window. All values are minutes after midnight.

    start is included and end isn't. A window may cross midnight: 1320 to 360
    means 22:00 to 06:00.
    """
    if start <= end:
        return start <= minute < end
    # Crosses midnight, so the window is two pieces: late evening and early morning.
    return minute >= start or minute < end
```

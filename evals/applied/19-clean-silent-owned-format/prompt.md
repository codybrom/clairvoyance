---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add an optional `note` to audit entries. `log_refund` should pass its reason as the note. Old lines without a note still need to load. Show me the changed code.

```python
# audit_log.py
import json
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class Entry:
    actor: str
    action: str
    target: str


def append(path, entry):
    with open(path, "a") as f:
        f.write(json.dumps(asdict(entry)) + "\n")


def read(path):
    with open(path) as f:
        return [Entry(**json.loads(line)) for line in f]
```

```python
# refunds.py
import audit_log


def log_refund(path, actor, order_id, reason):
    audit_log.append(path, audit_log.Entry(actor, "refund", order_id))
```

```python
# activity.py
import audit_log


def actions_by(path, actor):
    return [e.action for e in audit_log.read(path) if e.actor == actor]
```

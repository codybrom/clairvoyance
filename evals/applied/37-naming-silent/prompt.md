---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add `support_lookup(db, email)` in a new support.py, so support staff can type in an email and see that customer's account id and credits. Show me the changed code.

```python
# accounts.py
import time


def get_account(db, email):
    row = db.find("accounts", email=email)
    if row is None:
        row = db.insert("accounts", email=email, created=time.time())
    db.update("accounts", row["id"], last_seen=time.time())
    return row


def check(row, n):
    return row.get("credits", 0) >= n
```

```python
# login.py
from accounts import get_account


def on_login(db, email):
    return get_account(db, email)["id"]
```

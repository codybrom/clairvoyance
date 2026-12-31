---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
What makes this code hard to change?

```python
# limits.py
def seat_limit(account):
    if account.plan == "free":
        return 1
    if account.plan == "pro":
        return 5
    return 100
```

```python
# exports.py
def can_export(account):
    return account.plan in ("pro", "business")
```

```python
# support_email.py
def reply_time(account):
    return {"free": "3 days", "pro": "1 day", "business": "2 hours"}[account.plan]
```

```python
# nightly.py
def should_archive(account, idle_days):
    limit = 30 if account.plan == "free" else 365
    return idle_days > limit
```

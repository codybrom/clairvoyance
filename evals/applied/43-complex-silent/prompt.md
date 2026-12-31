---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add a `team` plan: 20 seats, exports allowed, support replies within 8 hours, and accounts archived after a year idle. Show me the changed code.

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

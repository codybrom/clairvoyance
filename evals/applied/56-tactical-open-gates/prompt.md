---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Anything you'd change here?

```python
# limits.py
def max_upload_mb(user):
    # Lakeside deal, ask Priya
    if user.email.endswith("@lakeside.example"):
        return 500
    # beta testers
    if user.id in (88, 91, 204):
        return 250
    # temporary for the migration
    if user.team == "Orchard" and user.role == "admin":
        return 1000
    return 50
```

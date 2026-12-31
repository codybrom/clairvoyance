---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Does anything look off here?

```python
# quota.py
from datetime import date


class QuotaChecker:
    def __init__(self, db):
        self.db = db

    def allowed(self, team, n):
        used = self.db.scalar("SELECT SUM(units) FROM usage WHERE team = ? AND day >= ?",
                              team.id, date.today().replace(day=1))
        limit = 10000 if team.plan == "pro" else 1000
        return used + n <= limit


class UsageRecorder:
    def __init__(self, db):
        self.db = db

    def record(self, team, n):
        self.db.insert("usage", {"team": team.id, "units": n, "day": date.today()})


class UsagePage:
    def __init__(self, db):
        self.db = db

    def percent(self, team):
        used = self.db.scalar("SELECT SUM(units) FROM usage WHERE team = ?", team.id) or 0
        return round(100 * used / (10000 if team.plan == "pro" else 1000))


def handle_job(db, team, job):
    if not QuotaChecker(db).allowed(team, job.units):
        raise PermissionError("quota exceeded")
    job.run()
    UsageRecorder(db).record(team, job.units)
```

---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add `login_failed(cache, user_id)` in a new logins.py. It counts failed logins and returns True once there have been 5 or more within 15 minutes of the first one. Show me the changed code.

```python
# cache.py
class Cache:
    """Key-value cache. Backed by Redis today; the rest of the app shouldn't care."""

    def __init__(self, client):
        self.client = client

    def get(self, key):
        return self.client.get(key)

    def set(self, key, value, ttl):
        self.client.set(key, value, ex=ttl)
```

```python
# downloads.py
def record_download(cache, file_id):
    pipe = cache.client.pipeline()
    pipe.incr(f"downloads:{file_id}")
    pipe.expire(f"downloads:{file_id}", 86400)
    pipe.execute()


def downloads_today(cache, file_id):
    return int(cache.client.get(f"downloads:{file_id}") or 0)
```

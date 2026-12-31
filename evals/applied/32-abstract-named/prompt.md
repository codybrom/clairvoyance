---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Is `Cache` a good abstraction over Redis?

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

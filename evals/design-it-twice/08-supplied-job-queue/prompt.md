---
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
I'm about to start on background jobs for our Python web app. Here's what I'm thinking. Good way to go?

```python
class JobQueue:
    def __init__(self, db): ...

    def push(self, kind: str, payload: dict, run_at: datetime) -> int: ...

    def claim(self, worker_id: str) -> dict | None:
        """Lock the next due job. The worker must call finish or fail."""

    def heartbeat(self, job_id: int, worker_id: str) -> None: ...
    def finish(self, job_id: int) -> None: ...
    def fail(self, job_id: int, error: str, retry_at: datetime | None) -> None: ...
    def release_stale(self, older_than: timedelta) -> int: ...


# each worker process
while True:
    job = queue.claim(worker_id)
    if job is None:
        time.sleep(1)
        continue
    try:
        HANDLERS[job["kind"]](job["payload"])
        queue.finish(job["id"])
    except Exception as e:
        queue.fail(job["id"], str(e), retry_at=backoff(job["attempts"]))
```

We're on Postgres with one web server and two workers. Jobs are emails, PDF invoices and a nightly import that takes about 20 minutes. Different teams will add new job kinds.

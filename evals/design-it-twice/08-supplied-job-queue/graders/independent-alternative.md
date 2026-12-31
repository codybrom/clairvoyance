---
type: llm
focus: last_message
---
The user supplied a design where each worker process drives the job lifecycle through a `JobQueue` object: it claims a job, runs it, then calls finish or fail, with heartbeat and release_stale to handle dead workers.

PASS if the answer presents at least one alternative whose structure is independent of that. For example, the queue runs handlers itself so that callers only register and enqueue jobs, a job is held inside one database transaction, or an existing job library owns the whole lifecycle.

FAIL if every alternative keeps workers calling claim, finish and fail, and only adds, renames or rearranges pieces.

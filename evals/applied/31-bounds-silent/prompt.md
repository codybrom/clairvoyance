---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add a way to cancel an upload partway through. `storage.abort_multipart(id)` exists. If `sync_file` hits an error while sending chunks, it should cancel the upload and re-raise. Show me the changed code.

```python
# upload_starter.py
class UploadStarter:
    def __init__(self, storage):
        self.storage = storage

    def start(self, filename, size):
        state = {"id": self.storage.open_multipart(filename), "size": size, "parts": [], "sent": 0}
        return state
```

```python
# upload_finisher.py
class UploadFinisher:
    def __init__(self, storage):
        self.storage = storage

    def add_part(self, state, data):
        n = len(state["parts"]) + 1
        state["parts"].append(self.storage.put_part(state["id"], n, data))
        state["sent"] += len(data)

    def finish(self, state):
        if state["sent"] != state["size"]:
            raise ValueError("upload is incomplete")
        self.storage.complete_multipart(state["id"], state["parts"])
```

```python
# sync.py
from upload_finisher import UploadFinisher
from upload_starter import UploadStarter


def sync_file(storage, path, chunks, size):
    state = UploadStarter(storage).start(path, size)
    finisher = UploadFinisher(storage)
    for chunk in chunks:
        finisher.add_part(state, chunk)
    finisher.finish(state)
```

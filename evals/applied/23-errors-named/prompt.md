---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Is the error handling here well designed?

```python
# drafts.py
class DraftNotFound(Exception):
    pass


class DraftStore:
    def __init__(self, db):
        self.db = db

    def discard(self, draft_id):
        """Delete a draft. Raises DraftNotFound if it doesn't exist."""
        if self.db.delete("drafts", draft_id) == 0:
            raise DraftNotFound(draft_id)
```

```python
# editor.py
from drafts import DraftNotFound


def publish(store, posts, draft):
    posts.create(draft.title, draft.body)
    try:
        store.discard(draft.id)
    except DraftNotFound:
        pass


def close_without_saving(store, draft):
    try:
        store.discard(draft.id)
    except DraftNotFound:
        pass
```

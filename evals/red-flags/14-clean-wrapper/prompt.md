---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Anything off here?

```python
# sealed.py
class SealedStore:
    """A blob store that encrypts at rest. The wrapped store only ever sees ciphertext."""

    def __init__(self, store, box):
        self._store = store
        self._box = box

    def put(self, key: str, data: bytes) -> None:
        """Encrypt data and store it under key, replacing any earlier value."""
        self._store.put(key, self._box.encrypt(data, context=key))

    def get(self, key: str) -> bytes | None:
        """Return the decrypted value, or None if there is nothing under key."""
        sealed = self._store.get(key)
        return None if sealed is None else self._box.decrypt(sealed, context=key)

    def delete(self, key: str) -> None:
        """Remove key. Deleting a missing key does nothing."""
        self._store.delete(key)
```

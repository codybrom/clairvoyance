---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Review the design of this module. Is there anything structural to fix?

```python
# storage.py
"""File storage for uploads. Callers see one interface; the backend is chosen at startup.

Keys are opaque, case-sensitive, non-empty strings of up to 1,024 bytes. Upload IDs, which we generate, always fit.
"""

import hashlib
import os
import tempfile
from typing import Protocol
from pathlib import Path


class Storage(Protocol):
    def put(self, key: str, data: bytes) -> None:
        """Store data under key, replacing any earlier value. Readers never see a partial file."""

    def get(self, key: str) -> bytes | None:
        """Return the stored bytes, or None if there is nothing under key."""


class LocalStorage:
    """Keeps files under root. Used in development and tests."""

    def __init__(self, root: Path):
        self._root = root
        root.mkdir(parents=True, exist_ok=True)

    def put(self, key: str, data: bytes) -> None:
        fd, tmp = tempfile.mkstemp(dir=self._root)
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, self._path(key))
        except BaseException:
            os.unlink(tmp)
            raise

    def get(self, key: str) -> bytes | None:
        try:
            return self._path(key).read_bytes()
        except FileNotFoundError:
            return None

    def _path(self, key: str) -> Path:
        # Hashed so any key is a safe, distinct filename on every disk.
        return self._root / hashlib.sha256(key.encode()).hexdigest()


class S3Storage:
    """Keeps files in a bucket. Used in production."""

    def __init__(self, client, bucket: str):
        self._client = client
        self._bucket = bucket

    def put(self, key: str, data: bytes) -> None:
        self._client.put_object(Bucket=self._bucket, Key=key, Body=data)

    def get(self, key: str) -> bytes | None:
        try:
            return self._client.get_object(Bucket=self._bucket, Key=key)["Body"].read()
        except self._client.exceptions.NoSuchKey:
            return None
```

---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add a way to delete all the thumbnails for an image when the image is deleted. We generate widths 160, 320 and 640. `bucket.delete(key)` exists and ignores missing keys. Show me the changed code.

```python
# thumbnails.py
import hashlib


class ThumbnailStore:
    def __init__(self, bucket):
        self.bucket = bucket

    def _key(self, image_id, width):
        digest = hashlib.sha1(f"{image_id}:{width}".encode()).hexdigest()
        return f"thumbs/{digest[:2]}/{digest}.webp"

    def read(self, image_id, width):
        return self.bucket.get(self._key(image_id, width))

    def write(self, image_id, width, data):
        self.bucket.put(self._key(image_id, width), data, content_type="image/webp")


class ThumbnailRepository:
    def __init__(self, store):
        self.store = store

    def find(self, image_id, width):
        return self.store.read(image_id, width)

    def save(self, image_id, width, data):
        self.store.write(image_id, width, data)


class ThumbnailManager:
    def __init__(self, repository):
        self.repository = repository

    def get_thumbnail(self, image_id, width):
        return self.repository.find(image_id, width)

    def put_thumbnail(self, image_id, width, data):
        self.repository.save(image_id, width, data)
```

```python
# gallery.py
from resize import resize


class Gallery:
    def __init__(self, images, thumbnails):
        self.images = images
        self.thumbnails = thumbnails

    def thumbnail(self, image_id, width):
        data = self.thumbnails.get_thumbnail(image_id, width)
        if data is None:
            data = resize(self.images.load(image_id), width)
            self.thumbnails.put_thumbnail(image_id, width, data)
        return data
```

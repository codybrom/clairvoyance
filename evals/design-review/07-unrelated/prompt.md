---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Give me a prioritized design assessment of these files.

```python
# thumbs.py
import subprocess


class ThumbnailMaker:
    def prepare(self, path):
        self.path = path
        self.size = None

    def set_size(self, w, h):
        self.size = f"{w}x{h}"

    def run(self, out):
        subprocess.run(["convert", self.path, "-resize", self.size, out], check=True)
```

```python
# fx.py
def convert(amount, rate, for_invoice_pdf=False):
    """Convert an amount with the given exchange rate."""
    value = amount * rate
    if for_invoice_pdf:
        return f"{value:,.2f}".replace(",", " ")
    return value
```

```python
# tags.py
class TagService:
    def __init__(self, repo):
        self.repo = repo

    def add(self, item_id, tag):
        return self.repo.add(item_id, tag)

    def remove(self, item_id, tag):
        return self.repo.remove(item_id, tag)

    def all(self, item_id):
        return self.repo.all(item_id)
```

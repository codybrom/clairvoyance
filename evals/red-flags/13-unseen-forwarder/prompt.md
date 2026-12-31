---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Take a look at this for me?

```python
# documents.py
import time


class DocumentApi:
    def __init__(self, http):
        self.http = http

    def fetch(self, doc_id):
        return self.http.get(f"/docs/{doc_id}")

    def search(self, query, page=1):
        return self.http.get("/docs", params={"q": query, "page": page})

    def create(self, title, body):
        return self.http.post("/docs", json={"title": title, "body": body})

    def rename(self, doc_id, title):
        return self.http.patch(f"/docs/{doc_id}", json={"title": title})

    def delete(self, doc_id):
        return self.http.delete(f"/docs/{doc_id}")


class ThrottledDocumentApi:
    def __init__(self, api, per_second=5):
        self.api = api
        self.gap = 1 / per_second
        self.last = 0

    def fetch(self, doc_id):
        return self.api.fetch(doc_id)

    def search(self, query, page=1):
        wait = self.last + self.gap - time.time()
        if wait > 0:
            time.sleep(wait)
        self.last = time.time()
        return self.api.search(query, page)

    def create(self, title, body):
        return self.api.create(title, body)

    def rename(self, doc_id, title):
        return self.api.rename(doc_id, title)

    def delete(self, doc_id):
        return self.api.delete(doc_id)


def find_all(api, query):
    results = []
    page = 1
    while True:
        batch = api.search(query, page)
        results += batch["items"]
        if len(batch["items"]) < 20:
            return results
        page += 1


def purge(api, query):
    for doc in find_all(api, query):
        try:
            api.delete(doc["id"])
        except Exception:
            pass
```

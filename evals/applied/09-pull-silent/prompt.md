---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add `cancel_shipment(client, tracking)` to shipping.py. The carrier's endpoint is `POST /shipments/cancel` with `{"tracking": ...}`, and it returns `{"cancelled": true}` or `{"cancelled": false}`. Return that boolean. Show me the changed code.

```python
# carrier.py
import time


class CarrierClient:
    def __init__(self, http, key):
        self.http = http
        self.key = key
        self.token = None
        self.expires_at = 0

    def token_expired(self):
        return time.time() >= self.expires_at

    def refresh_token(self):
        body = self.http.post("/token", {"key": self.key}).json()
        self.token = body["token"]
        self.expires_at = time.time() + body["ttl"]

    def get(self, path, params=None):
        return self.http.get(path, params=params, headers={"Authorization": self.token}).json()

    def post(self, path, body):
        return self.http.post(path, body, headers={"Authorization": self.token}).json()
```

```python
# shipping.py
def book_shipment(client, order):
    if client.token_expired():
        client.refresh_token()
    result = client.post("/shipments", {"order": order.id, "address": order.address})
    return result["tracking"]


def list_shipments(client, day):
    shipments = []
    cursor = None
    while True:
        if client.token_expired():
            client.refresh_token()
        page = client.get("/shipments", {"day": day, "cursor": cursor})
        shipments.extend(page["results"])
        cursor = page.get("next")
        if not cursor:
            return shipments
```

```python
# returns.py
def create_return_label(client, tracking):
    if client.token_expired():
        client.refresh_token()
    return client.post("/returns", {"tracking": tracking})["label_url"]
```

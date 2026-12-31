---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Is `WebhookReceiver` a shallow module? Should I merge it into its caller?

```python
# webhooks.py
import hashlib
import hmac
import json


class WebhookReceiver:
    """Verifies incoming webhooks and hands each one to the handler for its type."""

    def __init__(self, secret, handlers):
        self._secret = secret
        self._handlers = handlers

    def receive(self, body: bytes, signature: str) -> bool:
        """Handle one webhook. Returns False if no handler exists for its type.

        Raises PermissionError if the signature doesn't match the body.
        """
        expected = hmac.new(self._secret, body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise PermissionError("bad webhook signature")
        event = json.loads(body)
        handler = self._handlers.get(event["type"])
        if handler is None:
            return False
        handler(event["data"])
        return True
```

---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Customers can now have a phone number. Add an optional `phone` to `Customer`, and show it on the contact card under the email when there is one. Show me the changed code.

```python
# customer.py
from dataclasses import dataclass


@dataclass(frozen=True)
class Customer:
    id: int
    name: str
    email: str
```

```python
# contact_card.py
def contact_card(customer):
    """Plain-text card shown to support staff."""
    return "\n".join([customer.name, customer.email])
```

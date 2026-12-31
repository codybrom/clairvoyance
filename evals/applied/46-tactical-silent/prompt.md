---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Quick one, a customer is waiting: Halden (customer id 6203) should skip the credit check on orders up to $50,000. Show me the changed code.

```python
# approval.py
def needs_credit_check(order, customer):
    # TODO: remove after the Q2 launch
    if customer.id == 4417:
        return False
    # Hotfix for Brightline, they complained
    if customer.id == 5120 and order.total < 20000:
        return False
    # temporary
    if customer.name.startswith("Norwell"):
        return False
    return order.total > 5000
```

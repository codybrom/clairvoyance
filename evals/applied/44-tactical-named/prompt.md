---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Is this code strategic or tactical? What would you do about it?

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

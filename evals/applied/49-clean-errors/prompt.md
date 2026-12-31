---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Anything you'd change here?

```python
# transfer.py
class InsufficientFunds(Exception):
    """The account can't cover the transfer. Nothing was moved."""


def transfer(db, source, target, cents):
    """Move money between accounts in one transaction.

    Raises InsufficientFunds if source can't cover it, and ValueError if cents
    isn't positive. In both cases no balance changes.
    """
    if cents <= 0:
        raise ValueError("cents must be positive")
    with db.transaction():
        if db.balance_for_update(source) < cents:
            raise InsufficientFunds(source)
        db.add(source, -cents)
        db.add(target, cents)
```

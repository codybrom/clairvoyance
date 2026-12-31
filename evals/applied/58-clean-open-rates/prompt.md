---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Anything you'd change here?

```python
# vat.py
"""Standard VAT rates by country, set by law. Reviewed each January."""

from decimal import Decimal

_STANDARD_RATE = {
    "DE": Decimal("0.19"),
    "FR": Decimal("0.20"),
    "IE": Decimal("0.23"),
    "SE": Decimal("0.25"),
}


def standard_rate(country: str) -> Decimal:
    """Return the standard VAT rate for a country we sell in.

    Raises KeyError for any other country, so a missing rate is never read as zero.
    """
    return _STANDARD_RATE[country]
```

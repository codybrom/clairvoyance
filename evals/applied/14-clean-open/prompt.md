---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Anything you'd change here?

```python
# limits.py
# Set by the payment processor's contract. Changes when we renegotiate.
MAX_CARD_CHARGE_CENTS = 500_000

# Set by our fraud team. Reviewed every quarter.
MAX_UNVERIFIED_PAYOUT_CENTS = 500_000


def check_charge(cents):
    if cents > MAX_CARD_CHARGE_CENTS:
        raise ValueError("charge is over the processor's limit")


def check_payout(cents, verified):
    if not verified and cents > MAX_UNVERIFIED_PAYOUT_CENTS:
        raise ValueError("payout needs a verified account")
```

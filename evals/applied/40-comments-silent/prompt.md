---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Change the retries to 5 attempts, waiting 1, 2, 4 and 8 seconds between them, with no wait after the last one. Show me the changed code.

```python
# fetcher.py
"""Fetches exchange rates. Tries three times, one second apart, then gives up."""
import time

ATTEMPTS = 3


# Fetch rates
def fetch_rates(http, day):
    """Fetch rates.

    Loops ATTEMPTS times calling http.get and sleeps between tries.
    """
    # loop over attempts
    for i in range(ATTEMPTS):
        # get response
        response = http.get("/rates", {"day": day})
        # check if ok
        if response.ok:
            # return rates
            return response.json()["rates"]
        # sleep
        time.sleep(1)
    return None
```

```python
# billing.py
from fetcher import fetch_rates


def convert(http, amount, currency, day):
    # Can block for about 3 seconds if the rates service is down.
    rates = fetch_rates(http, day)
    return amount * rates[currency]
```

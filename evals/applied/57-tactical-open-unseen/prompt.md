---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Would you change anything in here?

```python
# dispatch.py
def pick_carrier(shipment, client):
    # Halvorsen asked for this in March
    if client.code == "HALV":
        return "northline"
    # Tessaro: never use dhl, bad experience
    if client.code == "TESS" and shipment.weight_kg <= 30:
        return "ups"
    # TODO tidy up
    if client.code in ("MERI", "OSLO2"):
        return "ups" if shipment.express else "northline"
    if shipment.weight_kg > 30:
        return "freightco"
    return "dhl" if shipment.express else "postal"
```

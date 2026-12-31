---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Is there information leakage between these modules? What would you do about it?

```python
# export_stock.py
def export_stock(items, path):
    with open(path, "w") as f:
        f.write("STOCK|2\n")
        for item in items:
            f.write(f"{item.sku}|{item.qty}|{int(item.unit_cost * 100)}|{item.bin}\n")
```

```python
# import_stock.py
from models import StockItem


def import_stock(path):
    items = []
    with open(path) as f:
        header = f.readline().strip()
        if header != "STOCK|2":
            raise ValueError(f"unexpected header: {header}")
        for line in f:
            sku, qty, cents, bin_ = line.rstrip("\n").split("|")
            items.append(StockItem(sku, int(qty), int(cents) / 100, bin_))
    return items
```

```python
# valuation.py
def total_value(path):
    total = 0
    with open(path) as f:
        next(f)
        for line in f:
            parts = line.split("|")
            total += int(parts[1]) * int(parts[2])
    return total / 100
```

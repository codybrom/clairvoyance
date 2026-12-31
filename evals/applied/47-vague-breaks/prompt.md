---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Every time I touch one of these, something else breaks and I can't work out why. What's going on?

```python
# pricing.py
current = {"currency": "USD", "discount": 0}


def price(item):
    amount = item.price * (1 - current["discount"])
    return round(amount * RATES[current["currency"]], 2)


RATES = {"USD": 1.0, "EUR": 0.92}
```

```python
# cart.py
import pricing


def cart_total(items, coupon):
    pricing.current["discount"] = coupon.percent / 100 if coupon else 0
    return sum(pricing.price(i) for i in items)
```

```python
# catalog.py
import pricing


def product_page(item, country):
    pricing.current["currency"] = "EUR" if country in ("DE", "FR") else "USD"
    return {"name": item.name, "price": pricing.price(item)}
```

---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Loyalty members should get free shipping from $35 instead of $50. `customer.is_member` already exists, and every function here has access to the customer. Show me the changed code.

```python
# checkout.py
def shipping_cents(cart, customer):
    subtotal = sum(line.price_cents * line.qty for line in cart.lines)
    if subtotal >= 5000 and not cart.has_oversize:
        return 0
    return 799
```

```python
# cart_banner.py
def banner(cart, customer):
    subtotal = sum(line.price_cents * line.qty for line in cart.lines)
    if cart.has_oversize:
        return "Oversize items ship at the standard rate"
    if subtotal >= 5000:
        return "You've got free shipping!"
    return f"Add ${(5000 - subtotal) / 100:.2f} for free shipping"
```

```python
# order_email.py
def shipping_line(order, customer):
    free = order.subtotal_cents >= 5000 and not order.has_oversize
    return "Shipping: free" if free else "Shipping: $7.99"
```

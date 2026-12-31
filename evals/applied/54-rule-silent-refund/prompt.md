---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Extend the return window from 30 to 45 days for gift orders. `order.is_gift` exists. Show me the changed code.

```python
# returns.py
def can_return(order, today):
    return (today - order.delivered).days <= 30 and not order.final_sale
```

```python
# order_page.py
def return_button(order, today):
    days_left = 30 - (today - order.delivered).days
    if order.final_sale or days_left < 0:
        return None
    return f"Return ({days_left} days left)"
```

```python
# reminders.py
def needs_reminder(order, today):
    if order.final_sale:
        return False
    return (today - order.delivered).days == 30 - 3
```

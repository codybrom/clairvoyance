---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add a modulo operator, `%`. Show me the changed code.

```python
# calc.py
def apply(op, a, b):
    match op:
        case "+":
            return a + b
        case "-":
            return a - b
        case "*":
            return a * b
        case "/":
            return a / b
    raise ValueError(f"unknown operator: {op}")
```

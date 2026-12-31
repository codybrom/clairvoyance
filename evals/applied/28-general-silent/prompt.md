---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add a `payroll(rows, columns)` report. It's a normal table, but negative values in the `net` column should show in parentheses, so -50 becomes (50). Show me the changed code.

```python
# table.py
def render_table(rows, columns, for_invoice=False, hide_zero_for_tax_report=False):
    lines = [" | ".join(c.title for c in columns)]
    for row in rows:
        cells = []
        for c in columns:
            value = row[c.key]
            if for_invoice and c.key == "amount":
                value = f"${value:,.2f}"
            if hide_zero_for_tax_report and value == 0:
                value = ""
            cells.append(str(value))
        lines.append(" | ".join(cells))
    return "\n".join(lines)
```

```python
# reports.py
from table import render_table


def invoice(rows, columns):
    return render_table(rows, columns, for_invoice=True)


def tax_report(rows, columns):
    return render_table(rows, columns, hide_zero_for_tax_report=True)


def staff_list(rows, columns):
    return render_table(rows, columns)
```

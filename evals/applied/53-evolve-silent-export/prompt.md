---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add XML as an export format, using `to_xml(rows)`, which returns a string. The content type is `application/xml`. Show me the changed code.

```python
# export.py
def export_response(rows, fmt, name):
    if fmt == "csv":
        body = to_csv(rows).encode("utf-8")
        return Response(body, headers={"Content-Type": "text/csv", "Content-Length": str(len(body)), "Content-Disposition": f'attachment; filename="{name}.csv"'})
    if fmt == "json":
        body = to_json(rows).encode("utf-8")
        return Response(body, headers={"Content-Type": "application/json", "Content-Length": str(len(body)), "Content-Disposition": f'attachment; filename="{name}.json"'})
    if fmt == "tsv":
        body = to_tsv(rows).encode("utf-8")
        return Response(body, headers={"Content-Type": "text/tab-separated-values", "Content-Length": str(len(body)), "Content-Disposition": f'attachment; filename="{name}.tsv"'})
    raise ValueError(f"unknown format: {fmt}")
```

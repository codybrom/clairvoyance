---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Can you review this diff before I merge it?

```diff
--- a/formats.py
+++ b/formats.py
@@ -1,9 +1,11 @@
 import csv
 import json
+import tomllib

 LOADERS = {
     ".json": json.loads,
     ".csv": lambda text: list(csv.DictReader(text.splitlines())),
+    ".toml": tomllib.loads,
 }
```

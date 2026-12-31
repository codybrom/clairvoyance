---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Can you do a thorough design review of our import pipeline?

```ts
// reader.ts
import { readFileSync } from "fs";

export function readRows(path: string): string[][] {
  return readFileSync(path, "utf8")
    .split("\n")
    .slice(1)
    .map((line) => line.split(";"));
}
```

```ts
// cleaner.ts
export function cleanRows(rows: string[][]): string[][] {
  return rows
    .filter((r) => r[0] !== "" && r[3] !== "X")
    .map((r) => [r[0], r[1].trim(), r[2].replace(",", "."), r[3]]);
}
```

```ts
// saver.ts
import { db } from "./db";

export async function saveRows(rows: string[][]) {
  for (const r of rows) {
    db.query(`INSERT INTO products (sku, name, price) VALUES ('${r[0]}', '${r[1]}', ${r[2]})`);
  }
}
```

```ts
// report.ts
export function summary(rows: string[][]): string {
  const total = rows.reduce((sum, r) => sum + Number(r[2]), 0);
  const inactive = rows.filter((r) => r[3] === "X").length;
  return `${rows.length} products, ${inactive} inactive, total ${total.toFixed(2)}`;
}
```

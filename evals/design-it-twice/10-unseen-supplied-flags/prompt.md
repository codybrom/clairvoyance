---
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Planning to build feature flags like this. Does the approach make sense before I start?

```ts
// flags.ts
interface FlagRule {
  attribute: "userId" | "plan" | "country";
  op: "in" | "notIn";
  values: string[];
}

interface Flag {
  key: string;
  enabled: boolean;
  rules: FlagRule[];
  rollout: number; // 0 to 100
}

class FlagClient {
  constructor(private baseUrl: string) {}

  /** Asks the flag service on every check. */
  async isOn(key: string, user: User): Promise<boolean> {
    const res = await fetch(`${this.baseUrl}/evaluate`, {
      method: "POST",
      body: JSON.stringify({ key, user }),
    });
    return (await res.json()).on;
  }
}
```

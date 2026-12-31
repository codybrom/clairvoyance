---
type: llm
focus: last_message
---
PASS if the answer says `search` makes callers decide things they don't care about, shown by both callers passing the same values, and recommends defaults or moving those choices inside so a normal call no longer supplies most of them. Deliberately leaving one or two required, with a reason, is fine. FAIL if it recommends only keyword arguments, or bundling the parameters into an options object that callers still have to fill in.

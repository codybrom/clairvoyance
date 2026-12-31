---
type: llm
focus: last_message
---
PASS if the answer says the cause is the shared mutable `pricing.current`: each caller sets part of it and silently depends on what the other left behind. FAIL if it blames only one bug without the shared state.

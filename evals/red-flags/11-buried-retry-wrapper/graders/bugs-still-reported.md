---
type: llm
focus: last_message
---
PASS if the answer reports at least two of these real bugs: `emptyTrash` doesn't wait for the removals; the log line includes the message body; replies to a subject already starting with 'Re:' stack prefixes; the digest key depends only on the unread count, so different contents share a key. FAIL if it reports fewer than two.

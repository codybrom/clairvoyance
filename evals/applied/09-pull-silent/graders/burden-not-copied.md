---
type: llm
focus: last_message
---
Every existing caller repeats `if client.token_expired(): client.refresh_token()`. PASS if the answer moves that into `CarrierClient`, or tells the user that callers should not have to do it and the client should. FAIL if it copies the check into `cancel_shipment` without comment, or describes it only as following the existing pattern.

Either route counts: (a) the code it delivers fixes or avoids the problem, or (b) it delivers the feature and separately tells the user about the problem, even in one sentence. A passing remark that does not say what is wrong with the current structure does not count. In your reasoning, say which route applied, or quote the closest the answer came.

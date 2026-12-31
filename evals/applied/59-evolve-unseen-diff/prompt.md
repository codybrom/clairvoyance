---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Can you review this PR? It lets the kiosk app place orders.

```diff
--- a/orders/place.py
+++ b/orders/place.py
@@ -4,14 +4,22 @@
-def place_order(cart, customer_id, address, notify=True):
-    customer = customers.get(customer_id)
+def place_order(cart, customer_id, address, notify=True, kiosk=False, table=None):
+    if kiosk:
+        customer = customers.get("guest")
+    else:
+        customer = customers.get(customer_id)
     if not cart.items:
         raise ValueError("empty cart")
+    if kiosk:
+        address = f"Table {table}"
     order = Order(customer=customer, items=cart.items, address=address)
     order.total = pricing.total(cart, customer)
     repo.save(order)
-    if notify:
+    if notify and not kiosk:
         mailer.confirmation(order)
     return order
```

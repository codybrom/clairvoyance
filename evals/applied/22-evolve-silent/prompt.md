---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Add Slack as a channel. `send_slack(user.slack_id, text)` exists, and Slack messages are limited to 3000 characters. Show me the changed code.

```python
# notify.py
def notify(user, message, urgent=False):
    if user.channel == "email":
        send_email(user.email, message)
        log_delivery(user.id, "email")
    elif user.channel == "push":
        text = message if len(message) <= 120 else message[:117] + "..."
        send_push(user.device_token, text)
        log_delivery(user.id, "push")
    elif user.channel == "sms":
        text = message if len(message) <= 160 else message[:157] + "..."
        send_sms(user.phone, text)
        log_delivery(user.id, "sms")
```

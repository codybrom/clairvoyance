---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Do a design review of our mail module and how it's used.

```python
# mail.py
import smtplib


class Mailer:
    def __init__(self, host, port, use_tls, timeout, retries, backoff, pool_size, charset, debug=False):
        self.__dict__.update(locals())
        self.conn = None

    def connect(self):
        self.conn = smtplib.SMTP(self.host, self.port, timeout=self.timeout)
        if self.use_tls:
            self.conn.starttls()

    def send(self, sender, to, message):
        self.conn.sendmail(sender, to, message.encode(self.charset))

    def close(self):
        self.conn.quit()
```

```python
# signup.py
def welcome(cfg, user):
    m = Mailer(cfg.host, 587, True, 10, 3, 2, 5, "utf-8")
    m.connect()
    m.send("hello@shop.example", user.email, f"Subject: Welcome {user.name}\n\nThanks for joining.")
    m.close()
```

```python
# billing.py
import smtplib
import time


def receipt(cfg, user, total):
    m = Mailer(cfg.host, 587, False, 10, 3, 2, 5, "utf-8")
    for attempt in range(3):
        try:
            m.connect()
            m.send("billing@shop.example", user.email, f"Subject: Receipt\n\nTotal: {total}")
            break
        except smtplib.SMTPException:
            time.sleep(2 ** attempt)
```

---
max_turns: 12
timeout_seconds: 300
allowed_tools: [Read, Grep, Skill]
model: sonnet
runs: 3
---
Anything off in this file?

```ts
// mailbox.ts
import { createHash } from "crypto";

export interface Mailbox {
  list(folder: string): Promise<Message[]>;
  fetch(id: string): Promise<Message>;
  move(id: string, folder: string): Promise<void>;
  remove(id: string): Promise<void>;
  flag(id: string, on: boolean): Promise<void>;
  send(draft: Draft): Promise<string>;
}

export class LoggedMailbox implements Mailbox {
  constructor(private inner: Mailbox, private log: Logger) {}

  list(folder: string) { return this.inner.list(folder); }
  fetch(id: string) { return this.inner.fetch(id); }
  move(id: string, folder: string) { return this.inner.move(id, folder); }
  remove(id: string) { return this.inner.remove(id); }
  flag(id: string, on: boolean) { return this.inner.flag(id, on); }

  async send(draft: Draft) {
    const id = await this.inner.send(draft);
    this.log.info(`sent ${id} to ${draft.to} body=${draft.body}`);
    return id;
  }
}

export class InboxService {
  constructor(private box: Mailbox, private users: Users) {}

  async archive(id: string) {
    await this.box.move(id, "archive");
  }

  async trash(id: string) {
    await this.box.move(id, "trash");
  }

  async emptyTrash() {
    const items = await this.box.list("trash");
    items.forEach(async (m) => await this.box.remove(m.id));
  }

  async reply(id: string, body: string) {
    const original = await this.box.fetch(id);
    return this.box.send({ to: original.from, subject: "Re: " + original.subject, body });
  }

  async digest(userId: string) {
    const user = await this.users.get(userId);
    const items = await this.box.list("inbox");
    const unread = items.filter((m) => !m.read);
    const key = createHash("md5").update(user.email + unread.length).digest("hex");
    return { key, unread: unread.length, subjects: unread.map((m) => m.subject) };
  }
}
```

import { randomUUID } from "node:crypto";
import { body, email, limit, route, text } from "@/server/http";
import { store } from "@/server/store";
export const POST = route(async (req) => {
  limit(req, "contact", 5, 60);
  const b = await body(req);
  const message = { id: randomUUID(), name: text(b.name, "Name", { max: 100 }), email: email(b.email), topic: text(b.topic, "Topic", { max: 60 }), body: text(b.body, "Message", { min: 10, max: 4000 }), createdAt: new Date().toISOString() };
  await store.transact(["messages"], ({ messages }) => { messages.push(message); });
});

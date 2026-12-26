"use client";
import { useState } from "react";
import { api } from "@/lib/api";
export function ContactForm() {
  const [state, setState] = useState<"" | "busy" | "sent">(""), [error, setError] = useState("");
  if (state === "sent") return <p className="title-3" role="status">Thank you. Your message is with us.</p>;
  return (
    <form className="grid gap-5" onSubmit={async (e) => { e.preventDefault(); setState("busy"); setError(""); try { await api("/api/contact", { body: Object.fromEntries(new FormData(e.currentTarget)) }); setState("sent"); } catch (x) { setError((x as Error).message); setState(""); } }}>
      <label className="field">Name<input name="name" required autoComplete="name" maxLength={100} /></label>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
      <label className="field">Topic<select name="topic">{["Sizing", "An order", "A return", "Something else"].map((t) => <option key={t}>{t}</option>)}</select></label>
      <label className="field">Message<textarea name="body" rows={6} required minLength={10} maxLength={4000} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="cta" disabled={state === "busy"}>{state === "busy" ? "Sending" : "Send message"}</button>
    </form>
  );
}

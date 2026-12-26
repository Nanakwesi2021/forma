"use client";
import { create } from "zustand";
import { Dialog } from "../Dialog";
interface Ask { text: string; yes: string; done: (ok: boolean) => void }
const useAsk = create<{ ask: Ask | null }>()(() => ({ ask: null }));
/** Asks before anything that cannot be undone. Resolves to true only when the person agrees. */
export const confirmAction = (text: string, yes: string) => new Promise<boolean>((done) => useAsk.setState({ ask: { text, yes, done } }));
export function ConfirmHost() {
  const ask = useAsk((s) => s.ask);
  const end = (ok: boolean) => { ask?.done(ok); useAsk.setState({ ask: null }); };
  return <Dialog variant="confirm" open={!!ask} onClose={() => { if (ask) end(false); }} title={ask?.text ?? "Confirm"}>
    <p className="text-lg leading-snug tracking-[-.02em]">{ask?.text}</p>
    <div className="flex gap-2 mt-7"><button className="cta cta-line min-h-12!" onClick={() => end(false)}>Go back</button><button className="cta min-h-12!" onClick={() => end(true)}>{ask?.yes}</button></div>
  </Dialog>;
}

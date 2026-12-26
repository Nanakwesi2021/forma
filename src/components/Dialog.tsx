"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

/** Native modal: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, children, foot, variant = "drawer" }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; foot?: ReactNode; variant?: "drawer" | "fullscreen" | "confirm" | "wide";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={variant === "wide" ? "drawer drawer-wide" : variant} aria-label={title} onClose={(e) => {
        // only a close the browser made itself counts: not ours, not a nested dialog's, and not a late event after reopening
        if (e.target === e.currentTarget && open && !e.currentTarget.open) onClose();
      }} onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current && variant !== "fullscreen") onClose(); }}>
      {variant === "drawer" || variant === "wide" ? <>
        <div className="drawer-head"><h2 className="title-3">{title}</h2><button className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></div>
        <div className="drawer-body">{children}</div>
        {foot && <div className="drawer-foot">{foot}</div>}
      </> : children}
    </dialog>
  );
}

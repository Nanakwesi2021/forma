"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import gsap from "gsap";
import { clamp, mod, nearestTarget, snapTarget } from "@/lib/orbit";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Options {
  count: number;
  /** pixels of drag that equal one item */
  pixelsPerItem: () => number;
  /** writes transforms for a continuous position; runs every animated frame, so it must not set React state */
  render: (pos: number) => void;
  duration?: number;
  onUserMove?: () => void;
}

/** One continuous position drives everything: arrows, drag, swipe, keys and autoplay all move the same number. */
export function useCarousel({ count, pixelsPerItem, render, duration = 0.95, onUserMove }: Options) {
  const state = useRef({ pos: 0, target: 0 });
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const renderRef = useRef(render);
  const movedAt = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; pos: number; lastX: number; lastT: number; v: number; live: boolean } | null>(null);

  const draw = useCallback(() => renderRef.current(state.current.pos), []);
  const settle = useCallback((target: number, immediate = false) => {
    const s = state.current;
    s.target = target;
    setActive(mod(Math.round(target), count));
    gsap.killTweensOf(s);
    if (immediate || reducedMotion()) { s.pos = target; draw(); return; }
    gsap.to(s, { pos: target, duration, ease: "power3.out", onUpdate: draw });
  }, [count, draw, duration]);

  const step = useCallback((d: number) => settle(Math.round(state.current.target) + d), [settle]);
  const goTo = useCallback((i: number, immediate = false) => settle(nearestTarget(i, Math.round(state.current.target), count), immediate), [count, settle]);

  useIsoLayout(() => {
    renderRef.current = render;
    draw();
    const redraw = () => draw();
    window.addEventListener("resize", redraw);
    return () => { window.removeEventListener("resize", redraw); };
  });
  useEffect(() => { const s = state.current; return () => { gsap.killTweensOf(s); }; }, []);

  const onPointerDown = (e: RPointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pos: state.current.pos, lastX: e.clientX, lastT: e.timeStamp, v: 0, live: false };
  };
  const onPointerMove = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.live) {
      if (Math.abs(dx) < 7) return;
      if (Math.abs(e.clientY - d.y) > Math.abs(dx) * 1.2) { drag.current = null; return; }
      d.live = true; d.x = e.clientX; d.pos = state.current.pos;
      gsap.killTweensOf(state.current);
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true); onUserMove?.();
      return;
    }
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = d.v * 0.6 + (-(e.clientX - d.lastX) / pixelsPerItem() / dt) * 1000 * 0.4;
    d.lastX = e.clientX; d.lastT = e.timeStamp;
    state.current.pos = d.pos - dx / pixelsPerItem();
    draw();
  };
  const onPointerUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.live) return;
    movedAt.current = performance.now();
    setDragging(false);
    const idle = e.timeStamp - d.lastT > 90;
    const moved = state.current.pos - d.pos;
    let target = snapTarget(state.current.pos, idle ? 0 : d.v);
    // a short, deliberate flick should still advance one item
    if (target === Math.round(d.pos) && Math.abs(moved) > 0.16) target += Math.sign(moved);
    // one swipe on a phone moves one place, however fast it is
    if (e.pointerType === "touch") target = clamp(target, Math.round(d.pos) - 1, Math.round(d.pos) + 1);
    settle(target);
  };
  /** true right after a drag, so the click that follows is ignored */
  const wasDragged = () => performance.now() - movedAt.current < 250;

  return { active, dragging, step, goTo, draw, wasDragged, position: state, bind: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } };
}

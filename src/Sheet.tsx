import { useEffect, useRef, useState, type ReactNode } from "react";

export type Snap = "closed" | "peek" | "half" | "full";
const ORDER: Snap[] = ["closed", "peek", "half", "full"];
const CLOSED_H = 58;

/** Pixel height of each resting position, for the current window. */
export function snapHeights(): Record<Snap, number> {
  const vh = window.innerHeight;
  const top = (document.querySelector(".top") as HTMLElement | null)?.offsetHeight ?? 100;
  return { closed: CLOSED_H, peek: Math.round(vh * 0.28), half: Math.round(vh * 0.52), full: vh - top - 6 };
}
export const isPhoneLayout = () => window.matchMedia("(max-width: 899px)").matches;

/**
 * Bottom sheet you can drag between four resting heights: closed (map full screen), peek, half and full.
 * Drag the handle bar, or swipe the list itself: down from the top of the list shrinks it,
 * up while it isn't full grows it. On wide screens CSS turns it into a sidebar and dragging is off.
 */
export function Sheet(props: { snap: Snap; setSnap: (s: Snap) => void; title: string; label: string; children: ReactNode }) {
  const { snap, setSnap } = props;
  const sheet = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState(snapHeights);
  const drag = useRef<{ y0: number; h0: number; last: { y: number; t: number }[]; moved: boolean } | null>(null);
  const latest = useRef({ snap, setSnap, heights });
  latest.current = { snap, setSnap, heights };

  useEffect(() => {
    const on = () => setHeights(snapHeights());
    on(); // header height is known after first paint
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  function begin(y: number) {
    const el = sheet.current!;
    drag.current = { y0: y, h0: el.getBoundingClientRect().height, last: [{ y, t: performance.now() }], moved: false };
    el.classList.add("dragging");
  }
  function move(y: number) {
    const d = drag.current; if (!d) return;
    if (Math.abs(y - d.y0) > 5) d.moved = true;
    const { heights: H } = latest.current;
    const h = Math.max(CLOSED_H - 20, Math.min(H.full, d.h0 - (y - d.y0)));
    sheet.current!.style.height = `${h}px`;
    d.last.push({ y, t: performance.now() }); if (d.last.length > 5) d.last.shift();
  }
  function end() {
    const d = drag.current; if (!d) return;
    drag.current = null;
    const el = sheet.current!;
    el.classList.remove("dragging");
    const { heights: H, setSnap: set } = latest.current;
    const h = el.getBoundingClientRect().height;
    el.style.height = ""; // hand control back to React
    if (!d.moved) return;
    const a = d.last[0], b = d.last[d.last.length - 1];
    const v = (b.y - a.y) / Math.max(1, b.t - a.t); // px per ms, + is downward
    let next: Snap;
    if (Math.abs(v) > 0.45) {
      // a flick moves one step from wherever the finger let go
      const above = ORDER.filter((s) => H[s] > h + 8), below = ORDER.filter((s) => H[s] < h - 8);
      next = v > 0 ? (below[below.length - 1] ?? "closed") : (above[0] ?? "full");
      if (v > 1.6) next = "closed";
    } else {
      next = ORDER.reduce((best, s) => (Math.abs(H[s] - h) < Math.abs(H[best] - h) ? s : best), "closed" as Snap);
    }
    set(next);
  }

  // Handle bar: pointer events, so it works with touch and mouse.
  const handleProps = {
    onPointerDown: (e: React.PointerEvent) => {
      if (!isPhoneLayout() || (e.target as HTMLElement).closest("button.sheet-toggle")) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      begin(e.clientY);
    },
    onPointerMove: (e: React.PointerEvent) => move(e.clientY),
    onPointerUp: () => {
      const d = drag.current; end();
      if (d && !d.moved) { const s = latest.current.snap; setSnap(s === "closed" || s === "peek" ? "half" : s === "half" ? "full" : "half"); }
    },
    onPointerCancel: end,
  };

  // List body: decide once per gesture whether the finger scrolls the list or moves the sheet.
  useEffect(() => {
    const el = body.current!;
    let y0 = 0, mode: "?" | "scroll" | "sheet" = "?";
    const ts = (e: TouchEvent) => { y0 = e.touches[0].clientY; mode = "?"; };
    const tm = (e: TouchEvent) => {
      if (!isPhoneLayout()) return;
      const y = e.touches[0].clientY, dy = y - y0;
      if (mode === "?") {
        if (Math.abs(dy) < 8) return;
        const atTop = el.scrollTop <= 0;
        mode = (dy > 0 && atTop) || (dy < 0 && latest.current.snap !== "full") ? "sheet" : "scroll";
        if (mode === "sheet") begin(y0);
      }
      if (mode === "sheet") { e.preventDefault(); move(y); }
    };
    const te = () => { if (mode === "sheet") end(); mode = "?"; };
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: false });
    el.addEventListener("touchend", te);
    el.addEventListener("touchcancel", te);
    return () => { el.removeEventListener("touchstart", ts); el.removeEventListener("touchmove", tm); el.removeEventListener("touchend", te); el.removeEventListener("touchcancel", te); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closed = snap === "closed";
  return (
    <section ref={sheet} className={`sheet snap-${snap}`} aria-label={props.label} style={{ ["--sheet-h" as any]: `${heights[snap]}px` }}>
      <div className="sheet-bar" {...handleProps}>
        <span className="grab-line" aria-hidden="true" />
        <div className="sheet-head">
          <b>{props.title}</b>
          <button className="sheet-toggle" onClick={() => setSnap(closed ? "half" : "closed")} aria-expanded={!closed}>
            {closed ? "Show list" : "Full map"}
          </button>
        </div>
      </div>
      <div ref={body} className="sheet-body" aria-hidden={closed} {...((closed ? { inert: "" } : {}) as any)}>{props.children}</div>
    </section>
  );
}

import { useEffect, useRef, useState } from "react";

export interface Photo { url: string; by?: string; byUrl?: string }

/** Swipeable photo strip. Tap a photo to open it full screen; swipe there too. Hides photos that fail to load. */
export function Gallery({ photos, name, big }: { photos: Photo[]; name: string; big?: boolean }) {
  const [bad, setBad] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const [at, setAt] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const list = photos.filter((p) => !bad.has(p.url));
  if (!list.length) return null;
  const onScroll = () => { const el = strip.current; if (el) setAt(Math.round(el.scrollLeft / el.clientWidth)); };
  return (
    <div className={`gallery${big ? " big" : ""}`} onClick={(e) => e.stopPropagation()}>
      <div className="g-strip" ref={strip} onScroll={onScroll}>
        {list.map((p, i) => (
          <button key={p.url} className="g-item" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${list.length} of ${name}`}>
            <img src={p.url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad((b) => new Set(b).add(p.url))} />
          </button>
        ))}
      </div>
      {list.length > 1 ? <div className="g-dots" aria-hidden="true">{list.map((p, i) => <i key={p.url} className={i === at ? "on" : ""} />)}</div> : null}
      {list[at]?.by ? <small className="g-credit">Photo: {list[at].by} · Google</small> : null}
      {open != null ? <Lightbox photos={list} start={open} name={name} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function Lightbox({ photos, start, name, onClose }: { photos: Photo[]; start: number; name: string; onClose: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  useEffect(() => {
    el.current?.scrollTo({ left: start * el.current.clientWidth });
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") el.current?.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * el.current.clientWidth, behavior: "smooth" });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const p = photos[at];
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${name} photos`}>
      <div className="lb-strip" ref={el} onScroll={() => { const s = el.current!; setAt(Math.round(s.scrollLeft / s.clientWidth)); }}>
        {photos.map((x) => <div key={x.url} className="lb-item"><img src={x.url} alt={name} referrerPolicy="no-referrer" /></div>)}
      </div>
      <div className="lb-bar">
        <span><b>{name}</b> · {at + 1}/{photos.length}{p?.by ? <> · Photo: {p.byUrl ? <a href={p.byUrl} target="_blank" rel="noopener">{p.by}</a> : p.by}</> : null}</span>
        <button onClick={onClose} aria-label="Close photos">×</button>
      </div>
    </div>
  );
}

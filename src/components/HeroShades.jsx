import { useEffect, useRef, useState } from 'react';

// The homepage hero: the page holds still while you scroll, and three shades travel the full height of one window,
// the roller, the zebra and the roman. Scroll position drives a single CSS variable (--p, 0 to 1 inside each act), so
// nothing re-renders while scrolling; React only re-renders when the act changes. No images are loaded.
export const ACTS = [
  { id: 'roller', name: 'Roller shades', text: 'Clean, quiet and simple. Light-filtering to full blackout, on a chain, a zero-gravity bottom rail or a motor.' },
  { id: 'zebra', name: 'Zebra shades', text: 'Alternating bands slide over each other, so you pick anything from private to bright with one pull.' },
  { id: 'roman', name: 'Roman shades', text: 'Soft fabric that folds into pleats as it rises. Warm, tailored and made to your exact size.' },
];
const clamp = (x) => Math.min(1, Math.max(0, x));

export default function HeroShades({ onStart, onMeasure }) {
  const box = useRef(null);       // the tall section
  const stage = useRef(null);     // the pinned part, where --p lives
  const [act, setAct] = useState(0);
  const actRef = useRef(0);

  useEffect(() => {
    const el = box.current, st = stage.current;
    if (!el || !st) return undefined;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const t = clamp(-r.top / span) * ACTS.length;            // 0 to 3
      const i = Math.min(ACTS.length - 1, Math.floor(t));
      const local = t - i;                                      // 0 to 1 inside the act
      // down for the first 55%, hold, then back up a little so the next act starts from open
      const p = still ? 0.78 : local < 0.55 ? local / 0.55 : local < 0.8 ? 1 : 1 - (local - 0.8) / 0.2;
      st.style.setProperty('--p', p.toFixed(4));
      if (i !== actRef.current) { actRef.current = i; setAct(i); }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  const a = ACTS[act];
  return (
    <section ref={box} className="hs" aria-label="Our shades">
      <div ref={stage} className="hs-stage" style={{ '--p': 0.78 }}>
        <div className="hs-copy">
          <p className="s2-eyebrow">Custom made to measure</p>
          <h1>So many ways to dress a window.</h1>
          <p className="hs-text">Pick a style, choose your color and size, and see your price as you build. Send us your order and we confirm the details within 48 hours.</p>
          <div className="s2-btn-row">
            <a className="s2-btn s2-btn-brass" href="#products" onClick={onStart}>Start shopping</a>
            <a className="s2-btn s2-btn-line" href="/measure" onClick={onMeasure}>How to measure</a>
          </div>
        </div>
        <div className="hs-scene" aria-hidden="true">
          <div className="hs-window">
            <div className="hs-view" />
            <div className={`hs-shade hs-${a.id}`} key={a.id}>
              <div className="hs-fabric" />
              <div className="hs-bar" />
            </div>
            <div className="hs-mullion" />
          </div>
          <div className="hs-sill" />
        </div>
        <div className="hs-caption" role="status" aria-live="polite">
          <div className="hs-dots" aria-hidden="true">{ACTS.map((x, n) => <span key={x.id} className={n === act ? 'on' : ''} />)}</div>
          <strong>{a.name}</strong>
          <span>{a.text}</span>
        </div>
      </div>
    </section>
  );
}

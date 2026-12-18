// Shared building blocks of the redesigned product pages (Stage 2): numbered steps, choice cards, the color step,
// the size step, mount pictures, the estimate card and the sticky price bar.
import { createContext, useContext, useId, useMemo, useState } from 'react';
import { entriesFor, fabricsFor, tileSrc, tileFallbacks } from '../data/swatchData.js';
import { ExplainerImg, hasExplainer } from './ExplainerImg.jsx';
import { optionIcon } from './optionIcons.jsx';
import { SwatchImg, SwatchTile, SwatchDialog, makePick, labelOf } from './SwatchPicker.jsx';
import { useCatalogStatus } from '../lib/useCatalog.js';
import { DREAM_STYLE_INFO } from '../data/optionInfo.js';
import { blinds } from '../lib/itemView.js';
import { MAX_QTY, clampQty } from '../lib/limits.js';
import { useSwatchPrices, TIER_NAMES, TIER_NOTES } from '../lib/swatchPrices.js';

// Hovering an option with a mouse previews it in the builder's picture (LineShell provides this; elsewhere it is null and nothing happens).
// peek(group, id, text) while (id may be a function, read only when the preview is shown) the pointer is over an option, peek(group, null) when it leaves.
export const PeekContext = createContext(null);
export const peekProps = (peek, group, id, text, chosen = false) => (peek ? {
  onPointerEnter: (e) => { if (e.pointerType === 'mouse') { if (chosen) peek(group, null); else peek(group, id, text); } },
  onPointerLeave: (e) => { if (e.pointerType === 'mouse') peek(group, null); },
} : {});

// ---- Steps -------------------------------------------------------------------------------------------------------

export function Step({ n, title, hint, children }) {
  const id = `s2-step${useId().replace(/:/g, '')}`;      // (the builder's stages each number their steps from 1)
  return (
    <section className={`s2-step${n == null ? ' s2-step-sub' : ''}`} aria-labelledby={id}>
      <h2 id={id} className="s2-step-title">{n != null && <span className="s2-step-num">{String(n).padStart(2, '0')}</span>}<span className="s2-step-name">{title}</span></h2>
      {hint && <p className="s2-step-hint">{hint}</p>}
      {children}
    </section>
  );
}

// Cards for a simple choice: name, one-line explanation, and a picture when one exists.
// An option can carry a quiet `badge` ("Best value") and can be `plain` (no picture emphasis: used for Chain).
export function Cards({ label, options, value, onChange, min = 200, disabledIds = [], stack = false }) {
  const peek = useContext(PeekContext);
  // the builder's own drawings, used only when every card of the group has one (so a group never mixes cards with and without)
  const icons = options.map((o) => optionIcon(label, o.id));
  const useIcons = icons.every(Boolean);
  return (
    <div className="s2-cards" role="group" aria-label={label} style={{ "--min": `${min}px` }}>
      {options.map((o, i) => {
        const on = value === o.id;
        const pic = !o.plain && (o.picture || (o.img && hasExplainer(o.img) ? <ExplainerImg name={o.img} alt="" /> : null) || (useIcons ? icons[i] : null));
        const off = disabledIds.includes(o.id);
        return (
          <button key={o.id} type="button" className={`s2-card${on ? " on" : ""}${pic ? " with-pic" : ""}${stack && pic ? " stack" : ""}${o.plain ? " plain" : ""}`} aria-pressed={on}
            disabled={off} onClick={() => { peek?.(label, null, null, true); onChange(o.id); }} {...(off ? {} : peekProps(peek, label, o.id, o.label, on))}>
            {pic && <span className="s2-card-pic">{pic}</span>}
            <span className="s2-card-text">
              <span className="s2-card-name">{o.label}</span>
              {o.price && <span className="s2-card-price">{o.price}</span>}
              {o.badge && [].concat(o.badge).length > 0 && <span className="s2-badges">{[].concat(o.badge).map((b) => <span key={b} className="s2-badge">{b}</span>)}</span>}
              {o.desc && <span className="s2-card-desc">{o.desc}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// A row of small round color dots (chain color, cord loop color, bottom bar color, metal finish): the name is always written next to the dot.
export function ColorDots({ label, options, value, onChange }) {
  const peek = useContext(PeekContext);
  return (
    <div className="s2-cdots" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" className={`s2-cdot${value === o.id ? " on" : ""}`} aria-pressed={value === o.id} onClick={() => { peek?.(label, null, null, true); onChange(o.id); }} {...peekProps(peek, label, o.id, o.label, value === o.id)}>
          <span className="s2-cdot-chip" style={{ background: o.hex }} aria-hidden="true" />
          <span className="s2-cdot-name">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// "More options": the small choices with sensible defaults, folded away until asked for. `summary` says what is chosen now.
export function MoreOptions({ summary, title = 'More options', open = false, children }) {
  return (
    <details className="s2-more" open={open || undefined}>
      <summary><span className="s2-more-title">{title}</span><span className="s2-more-sum">{summary}</span></summary>
      <div className="s2-more-body">{children}</div>
    </details>
  );
}

// A small side-on drawing for the roll direction: the glass on the left, the room on the right, the roller, and where the fabric hangs.
export function RollDiagram({ dir }) {
  const front = dir === "reverse";
  return (
    <svg className="s2-roll" width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="3" height="48" fill="#CFE0EA" />
      <circle cx="34" cy="13" r="8" fill="#E9E1D3" stroke="#5E554B" strokeWidth="1.6" />
      <path d={front ? "M42 13 V48" : "M26 13 V48"} stroke="#7A5C2E" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 52 H66" stroke="#CDBFA6" strokeWidth="1.5" />
      <text x="8" y="3" fontSize="0">glass</text>
    </svg>
  );
}

// Inside and outside mount drawings from the approved mockup.
export const MOUNT_PICTURES = {
  inside: (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="8" y="6" width="48" height="52" stroke="#5E554B" strokeWidth="3" /><rect x="13" y="11" width="38" height="26" fill="#CDBFA6" /><rect x="13" y="11" width="38" height="4" fill="#7A5C2E" /></svg>
  ),
  outside: (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="12" y="12" width="40" height="46" stroke="#5E554B" strokeWidth="3" /><rect x="4" y="4" width="56" height="34" fill="#CDBFA6" /><rect x="4" y="4" width="56" height="4" fill="#7A5C2E" /></svg>
  ),
};

// Top cover choices, for Roller and Zebra ("No fabric wrap" is the supplier's deduction, applied to cost before the markup).
// Small drawings for the top cover and bottom rail cards: the top (or bottom) of a shade, its rail wrapped in the fabric or left plain.
function RailPic({ at, wrapped }) {
  const top = at === "top";
  const rail = top ? { y: 6, h: 14 } : { y: 40, h: 9 };
  return (
    <svg className="s2-railpic" width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
      <defs><pattern id={`s2w-${at}`} width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#D9CCB6" /><path d="M0 4L4 0" stroke="#C3B497" strokeWidth=".8" /></pattern></defs>
      <rect x="10" y={top ? 18 : 4} width="52" height={top ? 34 : 38} fill="url(#s2w-top)" opacity=".9" />
      <rect x="8" y={rail.y} width="56" height={rail.h} rx={top ? 3 : 2} fill={wrapped ? `url(#s2w-${at})` : "#F4F1EA"} stroke="#8C8173" strokeWidth="1.2" />
      {top && !wrapped && <path d="M11 10h50" stroke="#fff" strokeWidth="1.5" opacity=".9" />}
    </svg>
  );
}
export const COVERS = [
  { id: "wrapped", label: "Fabric-wrapped cassette", desc: "A neat cover over the roll, wrapped in your fabric.", picture: <RailPic at="top" wrapped /> },
  { id: "none", label: "No fabric wrap", desc: "The cassette stays plain instead of being wrapped in your fabric.", picture: <RailPic at="top" /> },
];
export const coverName = (id) => COVERS.find((c) => c.id === id)?.label || null;
export const railPicture = (id) => <RailPic at="bottom" wrapped={id === 'wrapped'} />;

export function TopCoverStep({ value, onChange }) {
  return <Cards label="Top cover" min={220} value={value} onChange={onChange} options={COVERS} />;
}

// ---- Color step ----------------------------------------------------------------------------------------------------

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");

// The color picker's filter chips, mapped from the catalog's finer color families
const FILTERS = [
  { id: "White", members: ["White", "Cream/Ivory"] },
  { id: "Beige", members: ["Beige/Tan"] },
  { id: "Grey", members: ["Gray"] },
  { id: "Black", members: ["Charcoal/Black"] },
  { id: "Brown", members: ["Brown"] },
  { id: "Color", members: ["Blue", "Green", "Pink/Red", "Purple", "Pattern/Multi"] },
];
const MANY = 12;     // from this many colors on, the filter chips and the search box appear

// The color picker itself: a grid of real fabric swatches (soft rounded squares), a larger preview of the picked one with its name and code,
// a row of color-family filters and the search when a line has many colors. Used by the product pages (ColorStep) and the room visualizer's panel.
// `entries` come from entriesFor(); `activeId` is the picked swatch id; `onChoose(entry)` is called when a swatch is picked.
export function SwatchBrowser({ id, entries, activeId, role = null, onChoose, codeText, prices = {}, tiers = null, priced = false }) {
  const peek = useContext(PeekContext);
  const [query, setQuery] = useState("");
  const [color, setColor] = useState(null);
  const [view, setView] = useState(null);
  const many = entries.length > MANY;
  const filters = FILTERS.filter((f) => entries.some((e) => f.members.includes(e.color)));
  const q = norm(query);
  const inFilter = (e) => { const f = FILTERS.find((x) => x.id === color); return !f || f.members.includes(e.color); };
  const results = entries.filter((e) => inFilter(e) && (!q || norm(e.swatch.displayName).includes(q) || norm(e.swatch.ourName || '').includes(q) || norm(e.swatch.bookName || '').includes(q) || norm(e.swatch.code).includes(q)));
  // a color with Classic and Slim has two codes until a style is picked; then the picked style's code is shown
  const codeOf = codeText || ((s) => (s.styles?.length ? s.styles.map((x) => x.code).join(" / ") : s.code));
  const picked = activeId ? entries.find((e) => e.swatch.id === activeId) : null;
  return (
    <div className="s2-color">
      {many && (
        <div className="s2-color-tools">
          <label className="s2-sr" htmlFor={`${id}-search`}>Search colors by name or code</label>
          <input id={`${id}-search`} className="s2-input s2-search" type="search" placeholder="Search name or code" value={query} onChange={(e) => setQuery(e.target.value)} />
          {filters.length > 1 && (
            <div className="s2-chips" role="group" aria-label="Filter by color">
              <button type="button" className={`s2-chip${color == null ? " on" : ""}`} aria-pressed={color == null} onClick={() => setColor(null)}>All</button>
              {filters.map((f) => (
                <button key={f.id} type="button" className={`s2-chip${color === f.id ? " on" : ""}`} aria-pressed={color === f.id} onClick={() => setColor(color === f.id ? null : f.id)}>{f.id}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {results.length === 0 ? (
        <div className="s2-empty">No colors match. Try another name or code.</div>
      ) : (
        (tiers ? [0, 1, 2] : [null]).map((t) => {
          const list = t == null ? results : results.filter((e) => (tiers[e.swatch.id] ?? 0) === t);
          if (!list.length) return null;
          const known = list.map((e) => prices[e.swatch.id]).filter((p) => p > 0);
          const from = known.length ? Math.min(...known) : null;
          return (
            <div key={t ?? 'all'} className={t == null ? undefined : 's2-tier'}>
              {t != null && (
                <div className="s2-tier-head">
                  <span className="s2-tier-name">{TIER_NAMES[t]}</span>
                  <span className="s2-tier-note">{TIER_NOTES[t]}{from ? ` · from ${money(from)}` : ''}</span>
                </div>
              )}
              <div className="s2-swgrid" role="group" aria-label={t == null ? 'Colors' : `${TIER_NAMES[t]} colors`}>
                {list.map((e) => {
                  const s = e.swatch;
                  const on = activeId === s.id;
                  const p = prices[s.id];
                  return (
                    <button key={s.id} type="button" className={`s2-sw${on ? " on" : ""}`} aria-pressed={on} aria-label={`${labelOf(e)} ${codeOf(s, on)}${p ? `, ${money(p)}` : ''}`} title={`${labelOf(e)} (${codeOf(s, on)})`} onClick={() => { peek?.('color', null, null, true); onChoose(e); }}
                      {...peekProps(peek, 'color', () => ({ pick: makePick(s, role, s.styles?.[0] || null), role }), labelOf(e), on)}>
                      <span className="s2-sw-img"><SwatchTile swatch={s} size={96} /></span>
                      <span className="s2-sw-name s2-sr">{labelOf(e)}</span><span className="s2-sw-code s2-sr">{codeOf(s, on)}</span>
                      {(priced || p > 0) && <span className="s2-sw-price" aria-hidden="true">{p > 0 ? money(p) : '\u00a0'}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })
      )}

      <div className="s2-swprev" aria-live="polite">
        {picked ? (
          <>
            <span className="s2-swprev-pic"><span className="s2-swprev-img"><SwatchImg src={picked.swatch.image || tileSrc(picked.swatch)} fallback={[tileSrc(picked.swatch), ...tileFallbacks(picked.swatch)]} alt="Close-up of the weave" code={picked.swatch.code} size={160} /></span><span className="s2-swprev-cap">Close-up of the weave</span></span>
            <span className="s2-swprev-text">
              {role && <span className="s2-swprev-role">{role}</span>}
              <span className="s2-swprev-name">{labelOf(picked)}</span>
              <span className="s2-swprev-code">{codeOf(picked.swatch, true)}</span>
              <button type="button" className="s2-link s2-swprev-zoom" onClick={() => setView(picked)}>View larger</button>
            </span>
          </>
        ) : <span className="s2-swprev-empty">Pick a color to see it here.</span>}
      </div>
      <SwatchDialog entry={view} role={role} chosen={!!view && view.swatch.id === activeId} onChoose={(e) => { onChoose(e); setView(null); }} onClose={() => setView(null)} />
    </div>
  );
}

// One color step on a product page: the picker above, the catalog's loading and error states, and the Classic / Slim choice for Dream Curtains.
// `fabrics` are the price groups to list (the customer never sees them); `family` limits Roller/Cellular fabric types.
export function ColorStep({ id, lineKey, family = null, role = null, value, onChange }) {
  const catalog = useCatalogStatus();
  // read after the catalog has loaded (the status in the context changes when it arrives)
  const entries = useMemo(() => (catalog.status === "ready" ? entriesFor(fabricsFor(lineKey), family) : []), [catalog.status, lineKey, family]);
  const ids = useMemo(() => entries.map((e) => e.swatch.id), [entries]);
  const sp = useSwatchPrices(ids);
  const [pendingId, setPendingId] = useState(null);       // a Dream Curtains color waiting for its style (A or B)
  const activeId = pendingId ?? value?.swatchId ?? null;
  const picked = activeId ? entries.find((e) => e.swatch.id === activeId) : null;
  const styles = picked?.swatch.styles || [];
  const codeOf = (s, on) => (on && value?.style && value.swatchId === s.id ? value.code : (s.styles?.length ? s.styles.map((x) => x.code).join(" / ") : s.code));

  if (catalog.status !== "ready") {
    return catalog.status === "loading" ? (
      <div className="s2-swatches s2-skeleton" role="status" aria-label="Loading colors">
        {Array.from({ length: 12 }, (_, i) => <span key={i} className="s2-skel" aria-hidden="true" />)}
      </div>
    ) : (
      <div className="s2-empty" role="alert">Colors are temporarily unavailable. <button type="button" className="s2-link" onClick={catalog.retry}>Try again</button></div>
    );
  }

  const choose = (e) => {
    setPendingId(null);
    // Dream Curtains: Classic is preselected (Slim is one tap away)
    if (e.swatch.styles?.length) { onChange(makePick(e.swatch, role, e.swatch.styles.find((x) => x.style === "A") || e.swatch.styles[0])); return; }
    onChange(makePick(e.swatch, role, null));
  };
  const chooseStyle = (st) => onChange(makePick(picked.swatch, role, styles.find((x) => x.style === st)));
  return (
    <>
      {sp.enabled && (
        <p className="s2-step-hint s2-price-basis">{sp.sized ? 'Prices are for your size.' : 'Prices are for a 36 × 60 in window until you enter your size.'}</p>
      )}
      <SwatchBrowser id={id} entries={entries} activeId={activeId} role={role} onChoose={choose} codeText={codeOf} prices={sp.enabled ? sp.prices : {}} tiers={sp.enabled ? sp.tiers : null} priced={sp.enabled} />
      <p className="s2-sr" aria-live="polite">{picked ? `${role ? `${role}: ` : "Selected: "}${labelOf(picked)} (${value?.code || (picked.swatch.styles?.length ? picked.swatch.styles.map((x) => x.code).join(" / ") : picked.swatch.code)})` : ""}</p>
      {picked && styles.length > 0 && (
        <div className="s2-color-style">
          <p className="s2-step-hint">Choose a style for this color.</p>
          <Cards label="Style" value={value?.style || null} onChange={chooseStyle}
            options={styles.map((st) => ({
              id: st.style, label: DREAM_STYLE_INFO[st.style]?.name || `Style ${st.style}`, desc: DREAM_STYLE_INFO[st.style]?.desc,
            }))} />
        </div>
      )}
    </>
  );
}

// ---- Size step -----------------------------------------------------------------------------------------------------
// (SizeFields and the size helpers live in SizeFields.jsx)

// ---- Estimate -------------------------------------------------------------------------------------------------------

const money = (n) => `$${Number(n).toLocaleString("en-US")}`;

// What the page says about the price, from the database answer. kind: waiting | loading | price | custom | request | error
export function priceView(req, state) {
  if (!req) return { kind: "waiting" };
  // while a new price loads, the last one stays in place (dimmed): the price boxes never empty and refill, so nothing on the page moves
  if (state.loading) return state.last?.price != null ? { kind: "price", price: state.last.price, pending: true } : { kind: "loading" };
  const r = state.result;
  if (!r || r.error) return { kind: "error" };
  if (r.price_on_request) return { kind: "request" };
  if (r.price != null) return { kind: "price", price: r.price };
  if (r.custom_size) return { kind: "custom" };
  return { kind: "error" };
}

export const CUSTOM_TEXT = "This size is larger than our standard range. Add it to your cart and we'll reply with a price.";
export const CART_CUSTOM_TEXT = "This size is larger than our standard range. Send us your order and we'll reply with a price.";
export const REQUEST_TEXT = "Send us your order and we'll reply with a price.";
export const ESTIMATE_TEXT = "Here's your estimate. Send it and we'll confirm details and final price.";

// How many blinds this size? A whole number, 1 or more.
export function QtyField({ qty, onChange, id = "s2-qty" }) {
  const n = clampQty(qty);
  return (
    <div className="s2-qty">
      <label className="s2-label" htmlFor={id}>How many blinds this size?</label>
      <div className="s2-qty-row">
        <button type="button" className="s2-qty-btn" aria-label="One fewer blind" disabled={n <= 1} onClick={() => onChange(String(n - 1))}>−</button>
        <input id={id} className="s2-input s2-qty-input" type="number" inputMode="numeric" min="1" max={MAX_QTY} step="1" value={qty}
          onChange={(e) => onChange(e.target.value)} onBlur={() => onChange(String(n))} />
        <button type="button" className="s2-qty-btn" aria-label="One more blind" disabled={n >= MAX_QTY} onClick={() => onChange(String(n + 1))}>+</button>
      </div>
      {parseInt(qty, 10) > MAX_QTY && <p className="s2-size-msg is-warn" role="status">We can take up to {MAX_QTY} blinds at a time. For more, call or email us.</p>}
    </div>
  );
}

// A small − / + selector for the quantity of a cart line (panel and cart page).
export function QtyStepper({ value, onChange, name }) {
  const n = clampQty(value);
  return (
    <span className="s2-stepper" role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" aria-label={`One fewer ${name}`} disabled={n <= 1} onClick={(e) => { e.stopPropagation(); onChange(n - 1); }}>−</button>
      <output aria-live="polite" aria-label="Quantity">{n}</output>
      <button type="button" aria-label={`One more ${name}`} disabled={n >= MAX_QTY} onClick={(e) => { e.stopPropagation(); onChange(n + 1); }}>+</button>
    </span>
  );
}

export function EstimateCard({ view, checks, summary, qty = 1, qtyField = null, footer = null }) {
  return (
    <section className="s2-estimate" aria-live="polite">
      {view.kind === "price" && view.basis === "default" && (
        <>
          <div className="s2-eyebrow">From</div>
          <div className={`s2-estimate-price${view.pending ? " is-pending" : ""}`}>{money(view.price)}</div>
          <p className="s2-estimate-text">That's for a 36 × 60 in window. Enter your size to see your price.</p>
          {summary && <div className="s2-estimate-summary">{summary.map((l, i) => <div key={i}>{l}</div>)}</div>}
        </>
      )}
      {view.kind === "price" && view.basis !== "default" && (
        <>
          <div className="s2-eyebrow">Your estimate</div>
          <div className={`s2-estimate-price${view.pending ? " is-pending" : ""}`}>{money(view.price * qty)}</div>
          {qty > 1 && <div className="s2-estimate-each">{money(view.price)} each · {blinds(qty)}</div>}
          <p className="s2-estimate-text">{ESTIMATE_TEXT}</p>
          {summary && <div className="s2-estimate-summary">{summary.map((l, i) => <div key={i}>{l}</div>)}</div>}
        </>
      )}
      {view.kind === "toosmall" && (<><div className="s2-estimate-title">Size too small</div><p className="s2-estimate-text">{view.text} Please enter a larger size to see your price.</p></>)}
      {view.kind === "custom" && (<><div className="s2-estimate-title">Larger than our standard range</div><p className="s2-estimate-text">{CUSTOM_TEXT}</p></>)}
      {view.kind === "request" && (<><div className="s2-estimate-title">Price by email</div><p className="s2-estimate-text">{REQUEST_TEXT}</p></>)}
      {view.kind === "loading" && (<><div className="s2-estimate-title">Your price</div><p className="s2-estimate-text">Calculating your estimate…</p></>)}
      {view.kind === "error" && (<><div className="s2-estimate-title">Your price</div><p className="s2-estimate-text">We couldn't work out an estimate just now. You can still add this to your cart and we'll reply with a price.</p></>)}
      {view.kind === "waiting" && (
        <>
          <div className="s2-estimate-title">Your price</div>
          <p className="s2-estimate-text">{checks.every((c) => c.done) ? "Calculating your estimate…" : "Pick your options and enter your size to see your price."}</p>
          <ul className="s2-checks">
            {checks.map((c) => <li key={c.label} className={c.done ? "done" : ""}><span aria-hidden="true">{c.done ? "✓" : "○"}</span> {c.label}</li>)}
          </ul>
        </>
      )}
      {qtyField}
      {footer}
    </section>
  );
}

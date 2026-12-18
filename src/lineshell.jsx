// The shared layout of every redesigned product page: sticky photo on the left, numbered steps on the right,
// then size, mount, control, room, quantity, the estimate and the sticky price bar.
// A line page supplies its own steps (fabric, color, style ...) and its price configuration; everything else is here.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useCompactStrip } from './lib/useCompactStrip.js';
import SitePhoto from './components/SitePhoto.jsx';
import { MOUNTS, getMechanism } from './data/lines.js';
import { CONTROL_COPY, MOUNT_INFO, POWER_COPY, SOLAR_COPY, MOTOR_CONTROL_COPY, SIDE_NOTE_BATTERY, SIDE_NOTE_WIRED, SIDE_NOTE_TWO_IN_ONE } from './data/optionInfo.js';
import { usesDrive, mechName, parseMech, formatMech, pricingOptions, movementsFor, defaultMovement, motorControlsFor, powersFor, cellularMotorName, MOVEMENT_NAME, POWER_NAME, MOTOR_CONTROL_NAME, SIDE_NAME } from './lib/drive.js';
import { extrasFor, extrasText, CHAIN_COLORS, CORD_TYPES, CORD_LOOP_COLORS, BAR_COLORS, ROLL_DIRECTIONS, HEAD_COLORS, HEAD_COLOR_LABEL } from './lib/choices.js';
import { useLineOptions } from './lib/lineOptions.js';
import { useHubPrice } from './lib/hubPrice.js';
import { zigbeeNote } from './lib/hub.js';
import { priceRequest, usePriceState, useAltPrices } from './lib/estimate.js';
import { CORD_LOOP_LINES } from './lib/choices.js';
import { buildSelection } from './lib/lineSelection.js';
import { formatInches } from './lib/inches.js';
import { summarize } from './lib/selection.js';
import { CatalogStatusContext, useLineCatalog } from './lib/useCatalog.js';
import { SimpleRemote } from './room/remotes.jsx';
import { isMotorized, remoteFor, shadeCount, SHARE_NOTE, WORKS_NOTE } from './lib/remote.js';
import { Step, Cards, ColorDots, MoreOptions, RollDiagram, MOUNT_PICTURES, EstimateCard, QtyField, priceView, PeekContext, peekProps } from './components/s2.jsx';
import { optionIcon } from './components/optionIcons.jsx';
import Gallery from './components/Gallery.jsx';
import SizeFields, { EMPTY_SIZE, sizeNumbers } from './components/SizeFields.jsx';
import RoomFields, { splitRoom, roomLabelOf } from './components/RoomFields.jsx';
import { blinds } from './lib/itemView.js';
import { saveDraft, clearDraft, hasProgress } from './lib/drafts.js';
import { PriceBar } from './components/OrderBar.jsx';
import { useCart, BuildAnotherContext } from './lib/cart.js';
import { useContext } from 'react';
import { useSizeLimits, limitLineFor } from './lib/sizeLimits.js';
import { checkSize, clampQty, TYPO_TEXT } from './lib/limits.js';
import { Footer } from './customer.jsx';
import { DEFAULT_SIZE, SwatchPriceContext } from './lib/swatchPrices.js';
import { blockOf, darknessOf, setShadeDarkness } from './lib/shadeTheme.js';
import { likeSwatch } from './lib/likeSwatch.js';
import { makePick } from './components/SwatchPicker.jsx';
import { getSwatch } from './data/swatchData.js';

// The 3D preview (three.js) is its own chunk, fetched after the page is up; the style photo shows until it is ready (or for good without WebGL).
import ShadeImage from './room/ShadeImage.jsx';
const usePhoneMedia = (q) => { const [m, setM] = useState(() => matchMedia(q).matches); useEffect(() => { const mq = matchMedia(q); const f = () => setM(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [q]); return m; };

// Title, intro and photos of each line (names and photos from the approved mockup).
export const PAGE = {
  roller: { title: 'Roller Shades', intro: 'A single roll of fabric that rolls up neatly out of sight. Made to your exact size.' },
  zebra: { title: 'Zebra Shades', intro: 'Alternating sheer and solid stripes. Slide them to let light in or close for privacy. Made to your exact size.' },
  'shangri-la': { title: 'Shangri-La Shades', intro: 'Soft fabric vanes floating between two sheers. Tilt for gentle, even light. Made to your exact size.' },
  roman: { title: 'Roman Shades', intro: 'Soft fabric folds that stack neatly when raised. Warm and tailored. Made to your exact size.' },
  cellular: { title: 'Cellular Shades', intro: 'Honeycomb cells trap air to help keep rooms comfortable. Top-down options available. Made to your exact size.' },
  drapery: { title: 'Drapery', intro: 'Custom curtains and Dream Curtains, the walk-through sheer for patio doors.' },
};

export const PHOTOS = {
  roller: [
    { name: 'solar', alt: 'Charcoal solar roller shade in a home office, the garden softly visible through it' },
    { name: 'screen-view', alt: 'Grey screen view roller shades with the garden visible through them' },
    { name: 'blackout', alt: 'Charcoal blackout roller shade in a bedroom, side channels sealing the edges' },
    { name: 'room-nursery', alt: 'Blackout roller shade in a nursery' },
    { name: 'room-media', alt: 'Blackout roller shade in a basement media room' },
    { name: 'roller-motorized', alt: 'Motorized grey roller shade rising, with the remote on the bedside table' },
    { name: 'room-sunroom', alt: 'Solar roller shades in a sunroom' },
    { name: 'room-gym', alt: 'Grey solar roller shade in a home gym' },
    { name: 'room-teen', alt: 'Navy roller shade in a teenager\'s bedroom' },
  ],
  zebra: [
    { name: 'zebra-dining', alt: 'Beige zebra shade in a dining room' },
    { name: 'zebra-kitchen', alt: 'Zebra shade over a kitchen window' },
    { name: 'zebra-grey', alt: 'Grey zebra shade above a bed' },
    { name: 'room-playroom', alt: 'Grey and white zebra shade in a kids playroom' },
    { name: 'detail-zebra', alt: 'Close-up of a zebra shade, solid and sheer bands' },
  ],
  'shangri-la': [
    { name: 'shangri-la', alt: 'Shangri-La shade with soft fabric vanes between two sheers in a living room' },
    { name: 'shangri-la-bedroom', alt: 'Shangri-La shade glowing with morning light in a bedroom' },
  ],
  roman: [
    { name: 'roman', alt: 'Linen Roman shade half raised in a dining room' },
    { name: 'roman-kitchen', alt: 'White linen Roman shade over a farmhouse kitchen sink' },
    { name: 'roman-living', alt: 'Sage Roman shades with linen drapery in a formal living room' },
    { name: 'detail-roman', alt: 'Close-up of linen Roman shade folds' },
  ],
  cellular: [
    { name: 'cellular', alt: 'White cellular shade in a nursery' },
    { name: 'cellular-tdbu', alt: 'Top-down bottom-up cellular shade lowered from the top' },
    { name: 'cellular-laundry', alt: 'Cellular shade over a laundry room window' },
    { name: 'detail-cellular', alt: 'Close-up of cellular shade pleats' },
  ],
  curtains: [
    { name: 'drapery', alt: 'Floor-to-ceiling linen curtains in a living room' },
    { name: 'drapery-guest', alt: 'Navy curtains over white sheers in a guest room' },
    { name: 'roman-living', alt: 'Linen drapery panels beside Roman shades' },
  ],
  'dream-curtains': [{ name: 'dream-curtains', alt: 'Dream Curtains, soft vertical panels beside a patio door' }],
};

const STAGES = ['Design', 'Size & fit', 'Review'];

// One step of a stage that folds to a single line (its name, what is chosen, ✓) when it is not the open one. Only one is open at a time.
// The content stays mounted while folded, so nothing chosen or typed is lost.
// which part of the picture an option is about (the picture glides to it while the customer is choosing it)
const PART_OF = { 'Top cover': 'head', 'Bottom rail': 'bar', Valance: 'head', Headrail: 'head' };

function FoldStep({ n, fold, title, hint, summary, done, open, onToggle, part = null, children }) {
  const id = `s2-fold${useId().replace(/:/g, '')}`;
  return (
    <section className={`s2-step s2-fold${open ? ' open' : ''}${done ? ' done' : ''}`} data-fold={fold} data-part={part || undefined}>
      <h2 className="s2-fold-head">
        <button type="button" className="s2-fold-btn" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span className="s2-step-title">{n != null && <span className="s2-step-num">{String(n).padStart(2, '0')}</span>}<span className="s2-step-name">{title}</span></span>
          {!open && summary && <span className="s2-fold-sum">{summary}</span>}
          <span className={`s2-fold-mark${done && !open ? ' is-done' : ''}`} aria-hidden="true">{done && !open ? '✓' : open ? '−' : '+'}</span>
        </button>
      </h2>
      <div id={id} className="s2-fold-body" hidden={!open}>
        {hint && <p className="s2-step-hint">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

// Which steps of a stage are folded. Every step starts open (or, while editing an item, folded to its summary line), and only the customer
// folds or opens one: choosing an option never moves the page, so options can be tried and compared freely (KAJ, Dec 17 2026).
function useFolds(keys, startFolded = false) {
  const [folded, setFolded] = useState(() => new Set(startFolded ? keys : []));
  return {
    isOpen: (key) => !folded.has(key),
    toggle: (key) => setFolded((f) => { const n = new Set(f); if (n.has(key)) n.delete(key); else n.add(key); return n; }),
    open: (key) => setFolded((f) => { if (!f.has(key)) return f; const n = new Set(f); n.delete(key); return n; }),
  };
}

// The button at the end of a stage, with a quiet line under it when something in that stage is still open (moving on is never blocked).
function StageNext({ label, note, onClick }) {
  return (
    <div className="s2-stage-next">
      <button type="button" className="s2-btn s2-btn-brass" onClick={onClick}>{label}</button>
      {note && <p className="s2-add-hint">{note}</p>}
    </div>
  );
}

export default function LineShell({
  line, navigate, edit = null, start = null, ui = null, title, intro, photos, photoNote, chip,
  leadSteps, c, colorNeeds, checks, tailSteps = [], tail, controlTitle = 'How you raise and lower it', hideMount = false, hideControl = false, sizeHint = null, header = null, preview = null, mechList = null,
}) {
  const catalog = useLineCatalog(line.id);
  const cart = useCart();
  // every choice starts as it was saved: the draft from earlier on this page, else the item being edited
  const double = c.mode === 'double-stack';
  const [mech, setMech] = useState(() => {
    const m = start?.mech || edit?.mech || (usesDrive(line.id) ? defaultMovement(line.id, { double }) : line.mechanisms[0].id);
    return usesDrive(line.id) ? formatMech(line.id, parseMech(line.id, m, { double })) : (line.id === 'drapery' ? parseMech('drapery', m).movement : m);      // (older Dream Curtains orders say remote or matter: both are Motorized now)
  });
  const opts = useLineOptions(line.id);
  const hubPrice = useHubPrice();
  // the small $0 choices (chain color, cord loop, bottom bar, roll direction): what was saved, else the defaults
  const [extras, setExtras] = useState(() => start?.selection?.extras || edit?.selection?.extras || {});
  const [mount, setMount] = useState(start?.mount || edit?.mount || line.mounts[0]);
  const [size, setSize] = useState(start ? { w: start.w, h: start.h } : EMPTY_SIZE);
  const [roomF, setRoomF] = useState(() => ({ ...splitRoom(start?.roomLabel), windowLabel: start?.windowLabel || '' }));
  const room = roomLabelOf(roomF.choice, roomF.custom);
  const [qty, setQty] = useState(String(start?.qty || edit?.qty || 1));
  const [addedAt, setAddedAt] = useState(null);       // { key, merged, qty } for the choices that were just added
  const buildAnother = useContext(BuildAnotherContext);
  // the left column: a gallery whose first picture is the live 3D preview (for lines that have a model), then the line's style photos;
  // on a phone it docks under the top as you scroll
  const phone = usePhoneMedia('(max-width: 959px)');
  const [dock, setDock] = useState({ collapsed: false });
  const leftRef = useRef(null);
  // the strip folds to a compact one while the page is scrolled down past the gallery (src/lib/useCompactStrip.js); it has a button to hide it altogether
  const [compact, openStrip] = useCompactStrip(leftRef, !!preview && phone && !dock.collapsed);

  const n = clampQty(qty);
  const { width, height } = sizeNumbers(size);
  const sized = parseFloat(width) > 0 && parseFloat(height) > 0;
  // the smallest we can make (from the database): below it nothing is priced and nothing can be added; above the largest the
  // price function itself answers "larger than our standard range"; a size that looks like a typo only gets a warning
  const limits = useSizeLimits(limitLineFor(line.id, c.section), pricingOptions(line.id, mech, { double }).control);
  const chk = checkSize(limits, width, height);
  const tooSmall = chk.tooSmall.length > 0;
  // before a size is entered, the price is worked out for a 36 x 60 in window and shown as "from" (KAJ, Dec 16 2026); adding still needs the real size
  const req = tooSmall ? null : priceRequest(line, { ...c, extras }, mech, sized ? width : DEFAULT_SIZE.w, sized ? height : DEFAULT_SIZE.h);
  const priced = priceView(req, usePriceState(req));
  const view = tooSmall ? { kind: 'toosmall', text: chk.tooSmall.map((t) => t.text).join(' ') }
    : sized ? priced : priced.kind === 'price' ? { ...priced, basis: 'default' } : { kind: 'waiting' };
  // what every color step prices its swatches with: the same options as this blind, with each color in turn (a second color of a
  // two-color blind changes the price in ways one list can't show, so those steps show no prices)
  const fake = { swatchId: '__any__' };
  const swatchReq = (c.mode === 'double-stack' || c.type === 'day-night' || line.id === 'drapery') ? null
    : priceRequest(line, { ...c, extras, pick: fake, front: fake, lining: c.lining || 'light-filtering' }, mech, DEFAULT_SIZE.w, DEFAULT_SIZE.h);
  const swatchCtx = useMemo(() => (swatchReq ? { line: swatchReq.line, options: swatchReq.options, width: sized ? parseFloat(width) : null, height: sized ? parseFloat(height) : null } : { off: true }),
    [JSON.stringify(swatchReq?.options), swatchReq?.line, sized, width, height]); // eslint-disable-line react-hooks/exhaustive-deps
  const { selection, missing } = buildSelection(line, { ...c, mech, extras });
  const optionsReady = missing.length === 0;
  const canAdd = optionsReady && sized && !tooSmall && view.kind !== 'loading' && view.kind !== 'waiting' && !view.pending;
  // The builder runs in three stages, one on screen at a time: Design (fabric, color, style), Size & fit (size, mount, control) and Review.
  // Editing from the cart opens on Review; "Add another like this" on Size & fit; "Finish choosing" on the first stage still missing something.
  const [stage, setStageRaw] = useState(() => {
    if (edit) return 2;
    let mode = null;
    try { mode = sessionStorage.getItem('lb_scroll'); } catch { /* ignore */ }
    if (mode === 'size') return 1;
    if (mode) return missing.length ? 0 : !sized ? 1 : 2;
    return 0;
  });
  const stagesRef = useRef(null);
  const setStage = (i) => {
    setStageRaw(i);
    requestAnimationFrame(() => stagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));      // (lands under the phone's preview strip: see .s2-stages in styles.css)
  };
  const needs = !optionsReady ? colorNeeds : tooSmall ? chk.tooSmall.map((t) => t.text).join(' ') : !sized ? 'Enter your size' : 'Calculating…';

  const chosen = usesDrive(line.id) ? extrasFor(line.id, parseMech(line.id, mech, { double }).movement, extras, { double }) : {};
  const mechObj = getMechanism(line, mech);
  const drive = parseMech(line.id, mech, { double });
  // the remote that comes with a motorized shade: its channels come from the motorized shades in the cart that share this room (never a customer choice)
  const probe = { category: line.id, mech, selection: { ...selection, section: c.section, type: c.type, mode: c.mode, hardware: selection.hardware }, qty: n, roomLabel: room };
  const motorized = isMotorized(probe);
  const remote = remoteFor(line.id, probe.selection, room, cart.items.filter((i) => i.id !== edit?.id), shadeCount(probe));
  // movements the owner has not turned off; a choice that is no longer offered (a double-stack has no Chain) falls back to the line's first
  const movements = usesDrive(line.id) ? movementsFor(line.id, { double }).filter((m) => opts.isOn('control', m)) : [];
  useEffect(() => {
    if (!usesDrive(line.id)) return;
    const d = parseMech(line.id, mech, { double });
    const next = movements.includes(d.movement) ? formatMech(line.id, d) : formatMech(line.id, parseMech(line.id, movements[0] || defaultMovement(line.id, { double }), { double }));
    if (next !== mech) setMech(next);
  }, [double, mech, movements.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  // what each way of raising it costs next to the cheapest one ("+$45"), for this color and size (36 x 60 until a size is entered)
  const ctlIds = usesDrive(line.id) ? movements : (mechList || line.mechanisms).map((m) => m.id);
  const mechFor = (id) => (usesDrive(line.id) ? formatMech(line.id, { ...drive, movement: id }) : id);
  const ctlPrices = useAltPrices(tooSmall || hideControl ? {} : Object.fromEntries(ctlIds.map((id) => [id, priceRequest(line, { ...c, extras }, mechFor(id), sized ? width : DEFAULT_SIZE.w, sized ? height : DEFAULT_SIZE.h)])));
  const ctlKnown = ctlIds.map((id) => ctlPrices[id]).filter((p) => p != null);
  const ctlLow = ctlKnown.length === ctlIds.length && ctlIds.length > 1 && Math.max(...ctlKnown) - Math.min(...ctlKnown) >= 1 ? Math.min(...ctlKnown) : null;
  const ctlTag = (id) => (ctlLow == null ? null : ctlPrices[id] - ctlLow >= 1 ? `+$${Math.round(ctlPrices[id] - ctlLow)}` : 'Included');
  // The page dims as the shade in the picture comes down, by how much light its fabric keeps out (a blackout all the way down: a dark room)
  const [cover, setCover] = useState(null);
  // Before a color is picked, the picture wears a real color from the chosen fabric type (so choosing Blackout shows a blackout fabric, never
  // a sample that isn't one); the steps still ask the customer to pick their color.
  const famSig = preview?.families?.join('|') || '';
  const samples = useMemo(() => (preview?.families || []).map((f) => { const sw = f ? likeSwatch(preview.kind, f) : null; return sw ? makePick(sw, null) : null; }), [famSig, preview?.kind, catalog.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownPicks = preview ? preview.picks.map((pk, i) => pk || samples[i] || null) : null;
  const drapes = preview && (preview.kind === 'curtains' || preview.kind === 'dream');
  // the room in the picture dims for every fabric, by how much light it keeps out; the page itself only for blackout (KAJ, Dec 17)
  const segs = drapes || !preview || !cover ? [] : cover.map((sg) => {
    const pk = shownPicks?.[sg.i];
    const sw = pk ? getSwatch(pk.swatchId, pk.fabricId) : null;
    return { from: sg.from, to: sg.to, block: blockOf(preview.kind, sw || pk || null, { lining: preview.lining, open: sg.open }) };
  });
  const roomDark = drapes ? 0.4 * blockOf('curtains', getSwatch(preview.picks?.[0]?.swatchId, preview.picks?.[0]?.fabricId) || preview.picks?.[0] || null)   // curtains drawn open at the sides still take some light
    : darknessOf(segs);
  const darkness = darknessOf(segs.map((sg) => (sg.block >= 0.9 ? sg : { ...sg, block: 0 })));
  useEffect(() => { setShadeDarkness(darkness, roomDark); }, [darkness, roomDark]);
  useEffect(() => () => setShadeDarkness(0), []);
  const [remoteLit, setRemoteLit] = useState(null);
  const flashRemote = (id) => { setRemoteLit(id); setTimeout(() => setRemoteLit((l) => (l === id ? null : l)), 320); };
  // a section that offers fewer choices (regular Curtains: manual only, no motor yet) resets a choice it does not have
  useEffect(() => { if (mechList && !mechList.some((m) => m.id === mech)) setMech(mechList[0].id); }, [mechList, mech]);
  const mountObj = MOUNTS.find((m) => m.id === mount);

  // What is chosen is saved in this browser as it changes, so the back button or a refresh never loses it. Right after the item
  // is added the same choices are not a draft any more (no "incomplete" copy of what is already in the cart).
  const addedSig = useRef(null);
  const draftSig = JSON.stringify([selection, mech, mount, size.w, size.h, room, roomF.windowLabel]);          // (the extras are inside the selection)
  const uiSig = JSON.stringify(ui || {});
  const origSig = edit ? JSON.stringify([edit.selection ?? null, usesDrive(line.id) ? formatMech(line.id, parseMech(line.id, edit.mech, { double: edit.selection?.mode === 'double-stack' })) : edit.mech, edit.mount, formatInches(edit.width), formatInches(edit.length), edit.roomLabel || '', edit.windowLabel || '']) : null;
  useEffect(() => {
    const data = { selection, mech, mount, w: size.w, h: size.h, roomLabel: room, windowLabel: roomF.windowLabel, qty, ui: ui || {} };
    if (draftSig === addedSig.current || (edit && draftSig === origSig) || (!edit && !hasProgress(data))) clearDraft(line.id, edit?.id || null);
    else saveDraft(line.id, edit?.id || null, data);
  }, [draftSig, qty, uiSig]); // eslint-disable-line react-hooks/exhaustive-deps

  // Editing from the cart: put the "You're changing an item in your cart" message at the top of the screen, just under the compact preview strip
  // (the photo comes first on a phone; scrolling down there folds it to about 108 px)
  const editingRef = useRef(null);
  useEffect(() => {
    if (!edit || !window.matchMedia('(max-width: 959px)').matches) return undefined;
    const go = () => { const el = editingRef.current; if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 8 - (preview ? 108 : 0)), behavior: 'instant' }); };
    go();
    const t = setTimeout(go, 250);               // once pictures and colors have taken their space
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAdd = () => {
    if (!canAdd) return;
    const first = selection.picks[0];
    const item = {
      id: edit?.id,
      product: line, variant: line.name, mech, mount, selection,
      code: first?.code ?? null,
      colorName: first ? first.displayName : line.name,
      category: line.id, location: line.location,
      price: view.kind === 'price' ? view.price : null,          // the price for one window; the order multiplies by qty
      priceKind: view.kind === 'price' ? 'estimate' : 'email',
      width: parseFloat(width) || null, length: parseFloat(height) || null, qty: n,
      roomLabel: room, windowLabel: roomF.windowLabel.trim(), addons: edit?.addons || { blackout: false, install: false },
    };
    if (edit) { clearDraft(line.id, edit.id); cart.saveItem(edit.id, item); navigate('quote'); return; }
    addedSig.current = draftSig;
    clearDraft(line.id, null);
    const r = cart.addItem(item);
    setAddedAt({ key: `${draftSig}|${n}`, merged: r.merged, qty: r.qty });
  };
  // the confirmation stays until something about the blind (or how many) changes
  const justAdded = !edit && addedAt && addedAt.key === `${draftSig}|${n}` ? addedAt : null;

  // "Add another like this": the same product, color, options and room, with the size and window label cleared
  const addAnother = () => {
    saveDraft(line.id, null, { selection, mech, mount, w: '', h: '', roomLabel: room, windowLabel: '', qty: '1', ui: ui || {} });
    try { sessionStorage.setItem('lb_scroll', 'size'); } catch { /* ignore */ }
    buildAnother();
  };

  // tell the cart which blind is on this page, so Checkout can ask "Add this blind to your cart first?"
  useEffect(() => { cart.registerPage({ ready: !edit && canAdd && !justAdded, add: handleAdd, discard: () => clearDraft(line.id, null) }); });
  useEffect(() => () => cart.registerPage(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Arriving from "Finish choosing" or "Add another like this": scroll to the first missing step (or the Size step)
  const missingRef = useRef({ missing, sized });
  missingRef.current = { missing, sized };
  useEffect(() => {
    let mode = null;
    try { mode = sessionStorage.getItem('lb_scroll'); sessionStorage.removeItem('lb_scroll'); } catch { /* ignore */ }
    if (!mode || edit) return undefined;
    const go = () => {
      const steps = [...document.querySelectorAll('.s2-step')];
      const byTitle = (re) => steps.find((e) => re.test(e.querySelector('.s2-step-title')?.innerText.replace(/^\d+\s*/, '') || ''));
      const { missing: miss, sized: ok } = missingRef.current;
      let el = null;
      if (mode === 'size') el = byTitle(/^Size$/);
      else if (miss.length) {
        const m = miss[0];
        const re = /front/i.test(m) ? /front/i : /back/i.test(m) ? /back/i : /day/i.test(m) ? /day/i : /night/i.test(m) ? /night/i : /pleat/i.test(m) ? /pleat/i : /lining/i.test(m) ? /lining/i : /style/i.test(m) ? /^style$/i : /color|fabric/i;
        el = byTitle(re) || steps[0];
      } else if (!ok) el = byTitle(/^Size$/);
      else el = document.querySelector('.s2-estimate');
      if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12), behavior: 'instant' });
    };
    go();
    const t = setTimeout(go, 350);              // once the colors have loaded and taken their space
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const footer = justAdded ? (
    <div className="s2-added-card" role="status">
      <div className="s2-added-card-head"><span className="s2-added-check" aria-hidden="true">✓</span><strong>Added to your cart</strong></div>
      {justAdded.merged && <p className="s2-added-card-text">Same as one already in your cart, so it now has {blinds(justAdded.qty)} of this size.</p>}
      <div className="s2-added-card-actions">
        <button type="button" className="s2-btn s2-btn-brass" onClick={cart.goCheckout}>Checkout</button>
        <button type="button" className="s2-btn s2-btn-line" onClick={() => navigate('products')}>Keep shopping</button>
      </div>
      <button type="button" className="s2-link s2-build-another" onClick={addAnother}>Add another like this</button>
    </div>
  ) : (
    <>
      <button type="button" className="s2-btn s2-btn-brass s2-add-btn" disabled={!canAdd} onClick={handleAdd}>{edit ? 'Save changes' : 'Add to cart'}</button>
      {!canAdd && <p className="s2-add-hint">{needs}</p>}
    </>
  );

  const sum = summarize({ product: line, selection });
  // one short line per color ("Day: Light filtering · Name (code)"), then the other options, then size and control
  const nPicks = selection.picks.length;
  const shortRole = (r) => String(r || '').replace(/\s*\(.*\)\s*$/, '').replace(/ shade$/i, '');
  const pickLines = nPicks > 1 ? selection.picks.map((pk, i) => `${shortRole(pk.role) || `Color ${i + 1}`}: ${sum.parts[i].replace(/^[^:]*: /, '')}`) : sum.parts.slice(0, nPicks);
  const optionLine = sum.parts.slice(nPicks).filter(Boolean).join(' · ');

  let k = 0;
  const allTail = typeof tailSteps === 'function' ? tailSteps({ mech, setMech, drive, width, height, setMount }) : tailSteps;
  const designSteps = [...leadSteps, ...allTail.filter((st) => !st.finish)];
  const finishSteps = allTail.filter((st) => st.finish);
  const hasSide = usesDrive(line.id) && (drive.movement === 'chain' || drive.movement === 'motorized' || drive.movement === 'two-in-one');
  const sideHint = drive.movement === 'two-in-one' ? SIDE_NOTE_TWO_IN_ONE : drive.movement === 'motorized' ? (drive.power === 'wired' ? SIDE_NOTE_WIRED : SIDE_NOTE_BATTERY) : null;
  const controlName = mechName(line.id, mech, mechObj?.name, selection);
  const controlTag = ctlTag(usesDrive(line.id) ? drive.movement : mech);
  const controlSummary = [controlName, controlTag && controlTag !== 'Included' ? controlTag : null].filter(Boolean).join(' · ');
  const designFolds = useFolds(designSteps.map((st) => st.title), !!edit);
  const fitFolds = useFolds(['Size', 'Mount', controlTitle], !!edit);

  // The picture follows the option being chosen: a tap or a change inside an option glides the picture in on that part (with a label of what
  // is chosen), and it eases back out after a few quiet seconds, or as soon as the customer touches the picture to move the shade.
  const [focus, setFocus] = useState(null);
  const focusTimer = useRef(0);
  const focusOn = (part) => {
    clearTimeout(focusTimer.current);
    setFocus(part);
    if (part) focusTimer.current = setTimeout(() => setFocus(null), 5500);
  };
  useEffect(() => () => clearTimeout(focusTimer.current), []);
  const onOptionsClick = (e) => { const el = e.target.closest?.('[data-part]'); if (el) focusOn(el.dataset.part); };
  const coverStep = finishSteps.find((st) => PART_OF[st.title] === 'head');
  const barStep = finishSteps.find((st) => PART_OF[st.title] === 'bar');
  const focusLabel = focus === 'head' ? (coverStep?.summary || null) : focus === 'control' ? controlSummary : focus === 'frame' ? (mountObj?.name || null) : focus === 'bar' ? (barStep?.summary || null) : null;
  // tapping a part of the picture opens its option on Size & fit and brings it into view
  const hotParts = [!hideMount && 'frame', (coverStep || !hideControl) && 'head'].filter(Boolean);
  const openPart = (part) => {
    const want = part === 'head' && !coverStep ? 'control' : part;
    setStage(1);
    if (want === 'frame') fitFolds.open('Mount');
    if (want === 'control') fitFolds.open(controlTitle);
    setTimeout(() => {
      const el = document.querySelector(`.s2-stage:not([hidden]) [data-part="${want}"]`);
      if (!el) return;
      const det = el.closest('details'); if (det) det.open = true;
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      el.classList.add('s2-flash'); setTimeout(() => el.classList.remove('s2-flash'), 1400);
    }, 60);
    focusOn(want);
  };
  // Hovering an option with a mouse shows it in the picture before it is chosen (desktop only: a tap chooses). The picture glides to that part
  // and its label says "Preview"; moving the mouse away brings back what is chosen. Prices and the page's light follow only what is chosen.
  const [peek, setPeekState] = useState(null);
  const peekTimer = useRef(0);
  const onPeek = useCallback((group, id, text, now = false) => {
    clearTimeout(peekTimer.current);
    if (id == null) { if (now) setPeekState(null); else peekTimer.current = setTimeout(() => setPeekState(null), 260); return; }
    peekTimer.current = setTimeout(() => setPeekState({ group, id: typeof id === 'function' ? id() : id, text }), 90);
  }, []);
  useEffect(() => () => clearTimeout(peekTimer.current), []);
  const peekView = (() => {
    if (!peek || !preview || drapes) return null;
    const { group, id } = peek;
    const fm = (patch) => (usesDrive(line.id) ? formatMech(line.id, { ...drive, ...patch }) : null);
    if (group === 'color') {
      const slot = preview.roles ? Math.max(0, preview.roles.indexOf(id.role)) : 0;
      return { picks: shownPicks.map((pk, i) => (i === slot ? id.pick : pk)) };
    }
    if (group === 'Mount type') return { mount: id, part: 'frame' };
    if (group === 'Control') return { mech: usesDrive(line.id) ? fm({ movement: id }) : id, part: 'control' };
    if (group === 'Power') return { mech: fm({ power: id }), part: 'control' };
    if (group === 'Solar panel') return { mech: fm({ solar: id === 'solar' }), part: 'control' };
    if (group === 'Motor control') return { mech: fm({ control: id }), part: 'control' };
    if (group === 'Side') return { mech: fm({ side: id }), part: 'control' };
    if (group === 'Chain or cord loop') return { extras: { cordType: id }, part: 'control' };
    if (group === 'Chain color') return { extras: { chainColor: id }, part: 'control' };
    if (group === 'Cord loop color') return { extras: { cordColor: id }, part: 'control' };
    if (group === 'Bottom bar color') return { extras: { barColor: id }, part: 'bar' };
    if (group === HEAD_COLOR_LABEL[line.id]) return { extras: { headColor: id }, part: 'head' };
    if (group === 'Roll direction') return { extras: { rollDir: id }, part: 'head' };
    if (group === 'Top cover') return { cover: id, part: 'head' };
    if (group === 'Bottom rail') return { bottomWrap: id, part: 'bar' };
    if (group === 'Style' && preview.kind === 'roman') return { style: id };
    return null;
  })();
  const pvMech = peekView?.mech || mech;
  const pvMove = usesDrive(line.id) ? parseMech(line.id, pvMech, { double }).movement : drive.movement;
  const pvExtras = { ...extrasFor(line.id, pvMove, { ...extras, ...(peekView?.extras || {}) }, { double }), bottomWrap: peekView?.bottomWrap ?? preview?.bottomWrap };
  const picFocus = peekView ? (peekView.part || null) : focus;
  const picLabel = peekView ? peek.text : focusLabel;
  const stageDone = [optionsReady, sized && !tooSmall, false];
  const extrasShown = Object.keys(chosen).some((key) => key !== 'bottomWrap');
  const extrasSummary = extrasText({ ...chosen, bottomWrap: undefined }, line.id).join(' · ');
  const finishShown = finishSteps.length > 0 || hasSide || extrasShown;
  const sideSummary = `${drive.movement === 'chain' ? 'Chain' : 'Motor'}: ${SIDE_NAME[drive.side] || drive.side}`;
  const finishSummary = [...finishSteps.map((st) => st.summary), hasSide ? sideSummary : null, extrasShown ? extrasSummary : null].filter(Boolean).join(' · ');
  // the design in the words of its own steps ("Blackout · Linen", "Relax", ...); a page whose steps don't say (Drapery) uses the order summary
  const stepSums = designSteps.map((st) => st.summary).filter(Boolean);
  const designLines = designSteps.every((st) => st.done !== undefined) && stepSums.length ? stepSums : [...pickLines, optionLine].filter(Boolean);
  const fitLines = [
    sized ? `${formatInches(width)}" wide × ${formatInches(height)}" high` : 'Size not entered yet',
    [!hideMount && mountObj?.name, !hideControl && controlSummary].filter(Boolean).join(' · '),
    finishShown && finishSummary ? `Finishing: ${finishSummary}` : null,
  ].filter(Boolean);
  const mountOptions = line.mounts.map((id) => ({ id, label: MOUNTS.find((m) => m.id === id).name, desc: MOUNT_INFO[id].desc, picture: MOUNT_PICTURES[id] }));
  return (
    <CatalogStatusContext.Provider value={catalog}>
    <SwatchPriceContext.Provider value={swatchCtx}>
    <PeekContext.Provider value={preview && !drapes ? onPeek : null}>
      <div className="page-fade s2 s2-line">
        <div className="s2-wrap">
          <nav className="s2-crumbs" aria-label="Breadcrumb">
            <a href="/" onClick={(e) => { e.preventDefault(); navigate('home'); }}>Home</a> / <a href="/products" onClick={(e) => { e.preventDefault(); navigate('products'); }}>Products</a> / <span aria-current="page">{title}</span>
          </nav>
          <div className="s2-line-grid">
            <div className={`s2-line-photo${preview ? ' has-preview' : ''}${preview && dock.collapsed ? ' collapsed' : ''}${compact ? ' compact' : ''}`} ref={leftRef}>
              {compact && <button type="button" className="pv-expand" aria-label="Show the full preview" onClick={openStrip} />}
              {preview && phone && (
                <div className="pv-tabs">
                  <button type="button" className="pv-collapse" aria-expanded={!dock.collapsed} onClick={() => setDock((d) => ({ ...d, collapsed: !d.collapsed }))}>{dock.collapsed ? 'Show preview' : 'Hide preview'}</button>
                </div>
              )}
              {preview ? (
                <div className="pv-wrap" onPointerDownCapture={(e) => { if (!e.target.closest('.si-hot')) focusOn(null); }}>
                  <ShadeImage kind={preview.kind} picks={peekView?.picks || shownPicks} double={!!preview.double} width={parseFloat(width) || null} height={parseFloat(height) || null}
                    mount={peekView?.mount || mount} mech={pvMech} cover={peekView?.cover || preview.cover} style={peekView?.style || preview.style} curtain={preview.curtain || null}
                    remoteType={remote.type} shareNote={motorized && remote.count >= 2}
                    extras={pvExtras} fallback={null} onCover={setCover} focus={picFocus} focusLabel={picLabel} peeking={!!peekView} onPart={openPart} hotParts={hotParts} />
                </div>
              ) : <Gallery photos={photos} photoNote={photoNote} chip={chip} />}
            </div>

            <div className="s2-line-steps" onClickCapture={onOptionsClick}>
              {edit && (
                <div className="s2-editing" role="status" ref={editingRef}>
                  <span>You’re changing: <strong>{[edit.product.name, edit.roomLabel ? `${edit.roomLabel}${edit.windowLabel ? ` · ${edit.windowLabel}` : ''}` : edit.colorName].filter(Boolean).join(', ')}</strong></span>
                  <a className="s2-link" href="/order" onClick={(e) => { e.preventDefault(); clearDraft(line.id, edit.id); navigate('quote'); }}>Cancel</a>
                </div>
              )}
              <div>
                <h1 className="s2-line-title">{title}</h1>
                <p className="s2-line-intro">{intro}</p>
              </div>
              {header}

              <ol className="s2-stages" ref={stagesRef} aria-label="Build your blind">
                {STAGES.map((name, i) => (
                  <li key={name} className={`s2-stage-tab${stage === i ? ' on' : ''}${stageDone[i] ? ' done' : ''}`}>
                    <button type="button" aria-current={stage === i ? 'step' : undefined} onClick={() => setStage(i)}>
                      <span className="s2-stage-num" aria-hidden="true">{stageDone[i] && stage !== i ? '✓' : i + 1}</span>
                      <span className="s2-stage-name">{name}</span>
                    </button>
                  </li>
                ))}
              </ol>

              {/* 1. Design: fabric, color, style (from the line page), one step open at a time. Prices under the swatches are for 36 x 60 until a size is entered. */}
              <div className="s2-stage" hidden={stage !== 0}>
                {designSteps.map((st) => (st.done === undefined
                  ? <Step key={st.title} n={++k} title={st.title} hint={st.hint}>{st.node}</Step>
                  : <FoldStep key={st.title} n={++k} fold={st.title} title={st.title} hint={st.hint} summary={st.summary} done={st.done} open={designFolds.isOpen(st.title)} onToggle={() => designFolds.toggle(st.title)}>{st.node}</FoldStep>))}
                <StageNext label="Next: Size & fit" note={!optionsReady ? `Still to choose: ${colorNeeds.replace(/^Pick (a |an )?/, '').toLowerCase()}` : null} onClick={() => setStage(1)} />
              </div>

              {/* 2. Size & fit: size, mount, how it moves (with its motor choices and the "+$X" each adds), then the small finishing choices folded away */}
              <div className="s2-stage" hidden={stage !== 1}>
                <FoldStep n={(k = 1)} fold="Size" title="Size" summary={sized ? `${formatInches(width)} × ${formatInches(height)} in` : null} done={sized && !tooSmall} open={fitFolds.isOpen('Size')} onToggle={() => fitFolds.toggle('Size')}
                  hint={<>{sizeHint ? `${sizeHint} ` : ''}Not sure? <a href="/measure" onClick={(e) => { e.preventDefault(); navigate('measure'); }}>See how to measure</a>.</>}>
                  <SizeFields size={size} onChange={setSize} />
                  {tooSmall && <p className="s2-size-msg is-error" role="alert">{chk.tooSmall.map((t) => <span key={t.dim}>{t.text} </span>)}Please enter a larger size.</p>}
                  {chk.typo && <p className="s2-size-msg is-warn" role="status">{TYPO_TEXT}</p>}
                </FoldStep>

                {!hideMount && (
                  <FoldStep n={++k} fold="Mount" title="Mount" part="frame" summary={mountObj?.name} done open={fitFolds.isOpen('Mount')} onToggle={() => fitFolds.toggle('Mount')}>
                    <Cards label="Mount type" min={220} value={mount} onChange={setMount} options={mountOptions} />
                  </FoldStep>
                )}

                {!hideControl && (
                  <FoldStep n={++k} fold={controlTitle} title={controlTitle} part="control" summary={controlSummary} done open={fitFolds.isOpen(controlTitle)} onToggle={() => fitFolds.toggle(controlTitle)}>
                    <Cards label="Control" min={170} stack value={usesDrive(line.id) ? drive.movement : mech} onChange={(id) => setMech(usesDrive(line.id) ? formatMech(line.id, { ...drive, movement: id }) : id)}
                      options={(usesDrive(line.id) ? movements.map((m) => ({ id: m, name: MOVEMENT_NAME[m] })) : (mechList || line.mechanisms)).map((m) => ({
                        id: m.id || m, label: m.name, desc: CONTROL_COPY[m.id || m], picture: optionIcon('Control', m.id || m),
                        badge: [opts.best === (m.id || m) && 'Best value', opts.top === (m.id || m) && 'Top of the line'].filter(Boolean), price: ctlTag(m.id || m),
                      }))} />
                    {usesDrive(line.id) && drive.movement === 'chain' && CORD_LOOP_LINES.includes(line.id) && opts.isOn('control', 'chain') && (
                      <Cards label="Chain or cord loop" min={200} value={chosen.cordType || 'chain'} onChange={(id) => setExtras((e) => ({ ...e, cordType: id }))}
                        options={CORD_TYPES.filter((t) => opts.isOn('cord-type', t.id)).map((t) => ({ id: t.id, label: t.label, desc: t.desc }))} />
                    )}
                {usesDrive(line.id) && drive.movement === 'motorized' && (
                  <>
                    <div className="s2-more-group"><h3>{line.id === 'cellular' ? 'Motor' : 'Power'}</h3>
                      {line.id === 'cellular' && (
                        <div className="s2-note-box"><div className="s2-note-title">{cellularMotorName(c.type)}</div><p>The motor matches the style you picked. It runs on a rechargeable battery, and the remote is included.</p></div>
                      )}
                      {powersFor(line.id).length > 1 && (
                        <Cards label="Power" min={200} value={drive.power} onChange={(id) => setMech(formatMech(line.id, { ...drive, power: id }))}
                          options={powersFor(line.id).filter((id) => opts.isOn('power', id)).map((id) => ({ id, label: POWER_NAME[id], desc: POWER_COPY[id] }))} />
                      )}
                      {drive.power === 'battery' && (
                        <Cards label="Solar panel" min={200} value={drive.solar ? 'solar' : 'none'} onChange={(id) => setMech(formatMech(line.id, { ...drive, solar: id === 'solar' }))}
                          options={[{ id: 'none', label: 'No solar panel', desc: 'Recharge the battery about every 6 months.' }, { id: 'solar', label: 'Add a solar panel', desc: SOLAR_COPY }]} />
                      )}
                    </div>
                    {motorControlsFor(line.id, { double }).length > 1 && (
                      <div className="s2-more-group"><h3>How you control it</h3>
                        <Cards label="Motor control" min={220} stack value={drive.control} onChange={(id) => setMech(formatMech(line.id, { ...drive, control: id }))}
                          options={motorControlsFor(line.id, { double }).filter((id) => opts.isOn('motor-control', id)).map((id) => ({ id, label: MOTOR_CONTROL_NAME[id], desc: MOTOR_CONTROL_COPY[id].replace('{hub}', `$${hubPrice}`) }))} />
                      </div>
                    )}
                  </>
                )}
                {!preview && motorized && (
                  <div className="rm-card">
                    <SimpleRemote type={remote.type} lit={remoteLit} onPress={flashRemote} />
                    <div className="rm-card-text">
                      <strong>Included: remote</strong>
                      {usesDrive(line.id) && WORKS_NOTE[drive.control] && <p>{drive.control === 'zigbee' ? zigbeeNote(hubPrice) : WORKS_NOTE[drive.control]}</p>}
                      {remote.count >= 2 && <p className="rm-share">{SHARE_NOTE}</p>}
                    </div>
                  </div>
                )}

                  </FoldStep>
                )}

                {finishShown && (
                  <MoreOptions title="Finishing details" summary={finishSummary}>
                    {finishSteps.map((st) => (
                      <div key={st.title} className="s2-more-group" data-part={PART_OF[st.title] || undefined}><h3>{st.title}</h3>{st.hint && <p className="s2-step-hint">{st.hint}</p>}{st.node}</div>
                    ))}
                {usesDrive(line.id) && (drive.movement === 'chain' || drive.movement === 'motorized' || drive.movement === 'two-in-one') && (
                  <div className="s2-more-group" data-part="control"><h3>{drive.movement === 'chain' ? 'Chain side' : 'Motor side'}</h3>
                    {sideHint && <p className="s2-step-hint">{sideHint}</p>}
                    <Cards label="Side" min={140} value={drive.side} onChange={(id) => setMech(formatMech(line.id, { ...drive, side: id }))}
                      options={(drive.movement === 'two-in-one' ? ['right'] : Object.keys(SIDE_NAME)).map((id) => ({ id, label: SIDE_NAME[id] }))} />
                  </div>
                )}

                    {chosen.chainColor && opts.isOn('chain-color', chosen.chainColor) && (
                      <div className="s2-more-group" data-part="control"><h3>Chain color</h3>
                        <ColorDots label="Chain color" value={chosen.chainColor} onChange={(id) => setExtras((e) => ({ ...e, chainColor: id }))} options={CHAIN_COLORS.filter((x) => opts.isOn('chain-color', x.id))} /></div>
                    )}
                    {chosen.cordColor && (
                      <div className="s2-more-group" data-part="control"><h3>Cord loop color</h3>
                        <ColorDots label="Cord loop color" value={chosen.cordColor} onChange={(id) => setExtras((e) => ({ ...e, cordColor: id }))} options={CORD_LOOP_COLORS.filter((x) => opts.isOn('cord-loop-color', x.id))} /></div>
                    )}
                    {chosen.barColor && (
                      <div className="s2-more-group" data-part="bar"><h3>Bottom bar color</h3>
                        <ColorDots label="Bottom bar color" value={chosen.barColor} onChange={(id) => setExtras((e) => ({ ...e, barColor: id }))} options={BAR_COLORS.filter((x) => opts.isOn('bar-color', x.id))} /></div>
                    )}
                    {chosen.headColor && (
                      <div className="s2-more-group" data-part="head"><h3>{HEAD_COLOR_LABEL[line.id]}</h3>
                        <ColorDots label={HEAD_COLOR_LABEL[line.id]} value={chosen.headColor} onChange={(id) => setExtras((e) => ({ ...e, headColor: id }))} options={HEAD_COLORS.filter((x) => opts.isOn('head-color', x.id))} /></div>
                    )}
                    {chosen.rollDir && (
                      <div className="s2-more-group" data-part="head"><h3>Roll direction</h3>
                        <div className="s2-cards" role="group" aria-label="Roll direction" style={{ '--min': '200px' }}>
                          {ROLL_DIRECTIONS.filter((x) => opts.isOn('roll-direction', x.id)).map((r) => (
                            <button key={r.id} type="button" className={`s2-card with-pic${chosen.rollDir === r.id ? ' on' : ''}`} aria-pressed={chosen.rollDir === r.id} onClick={() => { onPeek(null, null, null, true); setExtras((e) => ({ ...e, rollDir: r.id })); }} {...peekProps(preview && !drapes ? onPeek : null, 'Roll direction', r.id, r.label, chosen.rollDir === r.id)}>
                              <span className="s2-card-pic"><RollDiagram dir={r.id} /></span>
                              <span className="s2-card-text"><span className="s2-card-name">{r.label}</span><span className="s2-card-desc">{r.desc}</span></span>
                            </button>
                          ))}
                        </div></div>
                    )}
                  </MoreOptions>
                )}
                <StageNext label="Next: Review" note={!sized ? 'Enter your width and height to see your price.' : null} onClick={() => setStage(2)} />
              </div>

              {/* 3. Review: everything chosen in one list (each part can be changed), the room, how many, and Add to cart */}
              <div className="s2-stage" hidden={stage !== 2}>
                <section className="s2-review" aria-label="Your blind">
                  <div className="s2-review-row">
                    <div className="s2-review-head"><span className="s2-review-label">Design</span><button type="button" className="s2-link" onClick={() => setStage(0)}>Change</button></div>
                    {(designLines.length ? designLines : ['Not chosen yet']).map((l, i) => <div key={i} className="s2-review-line">{l}</div>)}
                  </div>
                  <div className="s2-review-row">
                    <div className="s2-review-head"><span className="s2-review-label">Size &amp; fit</span><button type="button" className="s2-link" onClick={() => setStage(1)}>Change</button></div>
                    {fitLines.map((l, i) => <div key={i} className="s2-review-line">{l}</div>)}
                  </div>
                  <div className="s2-review-row">
                    <div className="s2-review-head"><span className="s2-review-label">Shipping</span></div>
                    <div className="s2-review-line">Free on every order. It's already in the price.</div>
                  </div>
                </section>

                <Step title="Which room is this for?">
                  <RoomFields choice={roomF.choice} custom={roomF.custom} windowLabel={roomF.windowLabel} onChange={setRoomF} />
                </Step>

                <EstimateCard view={view} qty={n} summary={null} footer={footer}
                  checks={[...checks, { label: 'Width and height', done: sized }]}
                  qtyField={<QtyField qty={qty} onChange={setQty} />} />
                {edit && <a className="s2-link s2-cancel" href="/order" onClick={(e) => { e.preventDefault(); clearDraft(line.id, edit.id); navigate('quote'); }}>Cancel</a>}
                {tail}
              </div>
            </div>
          </div>
          {preview && photos?.length > 0 && (
            <section className="s2-looks" aria-label="Style photos">
              <h2 className="s2-looks-title">The style at home</h2>
              <div className="s2-looks-row">
                {photos.map((ph) => <figure key={ph.name}><div className="s2-photo-frame"><SitePhoto name={ph.name} alt={ph.alt} sizes="(min-width: 960px) 30vw, 80vw" /></div></figure>)}
              </div>
              <p className="s2-photo-note"><span aria-hidden="true">ⓘ</span> {photoNote || 'Photos show the style. Your color is shown in the picture above.'}</p>
            </section>
          )}
        </div>
        <PriceBar view={view} qty={n} pick={chip || null} mode={edit ? 'save' : (canAdd && !justAdded ? 'add' : 'checkout')} onAction={handleAdd} canAct={canAdd}
          next={!edit && stage < 2 ? { label: stage === 0 ? 'Next: Size' : 'Next: Review', onClick: () => setStage(stage + 1) } : null} />
        <Footer navigate={navigate} />
      </div>
    </PeekContext.Provider>
    </SwatchPriceContext.Provider>
    </CatalogStatusContext.Provider>
  );
}

import { useState, useEffect, useRef, useMemo } from 'react';
import { activeLines, activeLinesIn, activeLocations, needsLocationStep, LOCATION_LABELS, MOUNTS, getMechanism, getLine, resolveLineId } from './data/lines.js';
import { SITE } from './data/site.js';
import { summarize, describeItem, describeInternal, displayNameOf, useMissingNames } from './lib/selection.js';
import { BrandPanel } from './components/Showcase.jsx';
import SitePhoto from './components/SitePhoto.jsx';
import { StartPrice } from './components/PriceHero.jsx';
import { CATEGORY_ICONS, ArrowRight, XIcon } from './icons.jsx';
import { ExplainerImg } from './components/ExplainerImg.jsx';
import ProfileMenu from './components/ProfileMenu.jsx';
import GoogleSignIn from './components/GoogleSignIn.jsx';
import { CartIcon, MenuIcon, CheckIcon, MagnifierIcon } from './icons.jsx';
import SiteSearch from './components/SiteSearch.jsx';
import { profileOf, saveProfile, EMPTY_ADDRESS } from './lib/profile.js';
import { COUNTRIES } from './data/countries.js';
import { sentEstimate } from './lib/orders.js';
import SentOrderView from './orderview.jsx';
import { useCart } from './lib/cart.js';

const linkTo = (navigate, path) => (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;   // let the browser open new tabs
  e.preventDefault();
  navigate(path);
};

// true while the window is at least this wide (re-checked when it changes)
function useWide(query) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const f = () => setOn(m.matches);
    f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

// The header, laid out like the big shade stores: a top row with the logo, a search bar, the phone number, sign in and cart,
// and under it every style by name, so any product is one click from any page. On a phone the styles become a row you swipe,
// the search opens from its icon, and the menu holds the rest.
const NAV_LINES = { roller: "Roller", zebra: "Zebra", "shangri-la": "Shangri-La", roman: "Roman", cellular: "Cellular", drapery: "Drapery" };
export function Nav({ route, navigate, quoteCount, supabaseEnabled, user, signInWithGoogle, signOut, authLoading }) {
  const cart = useCart();
  const roomy = useWide('(min-width: 760px)');
  const [open, setOpen] = useState(false);
  const [seek, setSeek] = useState(false);
  const here = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
  useEffect(() => { setOpen(false); setSeek(false); }, [route, here]);
  useEffect(() => {
    if (!open && !seek) return undefined;
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); setSeek(false); } };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open, seek]);
  const go = (path) => (e) => { setOpen(false); linkTo(navigate, path)(e); };
  const lines = activeLines().filter((l) => NAV_LINES[l.slug]);
  const help = [["/measure", "How to measure"], ["/contact?topic=visit", "We measure for you"], ["/contact", "Contact"]];
  const isHere = (p) => here === p || (p.startsWith('/products/') && here.startsWith(p));
  return (
    <header className={`s2-nav lb-nav${open ? ' is-open' : ''}${seek ? ' is-seeking' : ''}`}>
      <div className="lb-nav-top">
        <a className="s2-wordmark" href="/" onClick={go("/")}>Love's Blinds</a>
        <div className="lb-nav-search"><SiteSearch navigate={navigate} autoFocus={seek} onDone={() => setSeek(false)} /></div>
        <div className="s2-nav-right">
          <a className="lb-nav-phone" href={SITE.phoneHref}><span>Questions? Call</span> {SITE.phone}</a>
          {!roomy && (
            <button type="button" className="lb-icon-btn lb-seek-btn" aria-expanded={seek} aria-label={seek ? "Close search" : "Search"} onClick={() => { setSeek((v) => !v); setOpen(false); }}>
              {seek ? <XIcon size={20} /> : <MagnifierIcon size={20} />}
            </button>
          )}
          {supabaseEnabled && (user
            ? <ProfileMenu user={user} authLoading={authLoading} signInWithGoogle={signInWithGoogle} signOut={signOut} navigate={navigate} />
            : roomy && <GoogleSignIn gis={roomy} text="signin" label="Sign in" disabled={authLoading} onFallback={signInWithGoogle} />)}
          <a className="s2-order-pill" href="/order" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; e.preventDefault(); setOpen(false); cart.setPanelOpen(true); }} aria-haspopup="dialog" aria-label={quoteCount > 0 ? `Cart, ${quoteCount} item${quoteCount === 1 ? '' : 's'}` : 'Cart'}>
            <CartIcon size={20} />
            <span className="s2-order-pill-text">Cart</span>
            {quoteCount > 0 && <span className="s2-order-count">{quoteCount}</span>}
          </a>
          <button type="button" className="s2-menu-btn" aria-expanded={open} aria-controls="site-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => { setOpen((o) => !o); setSeek(false); }}>
            {open ? <XIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>
      <nav className="lb-nav-cats" aria-label="Shop by style">
        <div className="lb-nav-cats-inner">
          <span className="lb-nav-gap" aria-hidden="true" />
          <div className="lb-nav-styles">
            <a className={route === 'products' ? 'active' : ''} href="/products" onClick={go("/products")}>All styles</a>
            {lines.map((l) => {
              const p = `/products/${l.slug}`;
              return <a key={l.id} className={isHere(p) ? 'active' : ''} aria-current={isHere(p) ? 'page' : undefined} href={p} onClick={go(p)}>{NAV_LINES[l.slug]}</a>;
            })}
          </div>
          <div className="lb-nav-helps">
            {help.map(([p, label]) => <a key={p} className={`lb-nav-help${isHere(p) ? ' active' : ''}`} href={p} onClick={go(p)}>{label}</a>)}
          </div>
        </div>
      </nav>
      <div className="lb-menu" id="site-menu" hidden={!open}>
        <a href="/products" onClick={go("/products")}>All styles</a>
        {lines.map((l) => <a key={l.id} href={`/products/${l.slug}`} onClick={go(`/products/${l.slug}`)}>{l.name}</a>)}
        {help.map(([p, label]) => <a key={p} href={p} onClick={go(p)}>{label}</a>)}
        <a href={SITE.phoneHref}>Call {SITE.phone}</a>
        {supabaseEnabled && !user && (
          <button type="button" className="s2-nav-signin" onClick={() => { setOpen(false); signInWithGoogle(); }} disabled={authLoading}>Sign in</button>
        )}
      </div>
    </header>
  );
}

// The privacy and terms pages exist (/privacy, /terms) but are not linked until the owner has filled in their placeholders (docs/legal-needs.md).
const SHOW_LEGAL_LINKS = false;

export function Footer({ navigate, hideMessage = false }) {
  return (
    <footer id="contact" className="s2-footer">
      <div className="s2-wrap s2-footer-inner">
        <div className="s2-footer-brand">
          <div className="s2-footer-name">Love's Blinds</div>
          <div className="s2-footer-text">Custom shades and curtains, cut to your exact window, <strong>shipped worldwide</strong>.</div>
        </div>
        <nav className="s2-footer-col" aria-label="Shop by style">
          <div className="s2-footer-head">Shop</div>
          {activeLines().map((l) => <a key={l.id} href={`/products/${l.slug}`} onClick={linkTo(navigate, `/products/${l.slug}`)}>{(TILES[l.slug]?.name || l.name)}</a>)}
        </nav>
        <nav className="s2-footer-col" aria-label="Help">
          <div className="s2-footer-head">Help</div>
          <a href="/measure" onClick={linkTo(navigate, "/measure")}>How to measure</a>
          <a href="/contact?topic=visit" onClick={linkTo(navigate, "/contact?topic=visit")}>We measure for you</a>
          <a href="/orders" onClick={linkTo(navigate, "/orders")}>My orders</a>
          <a href="/contact" onClick={linkTo(navigate, "/contact")}>Contact</a>
        </nav>
        <div className="s2-footer-contact">
          <div className="s2-footer-head">Questions?</div>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <a href={SITE.phoneHref}>{SITE.phone}</a>
          <div className="s2-footer-hours">Support hours: {SITE.hours}</div>
          {!hideMessage && <a className="s2-footer-msg" href="/contact" onClick={linkTo(navigate, "/contact")}>Send us a message</a>}
        </div>
      </div>
      {SHOW_LEGAL_LINKS && (
        <div className="s2-wrap s2-footer-legal">
          <span>© Love's Blinds</span>
          <a href="/privacy" onClick={linkTo(navigate, "/privacy")}>Privacy policy</a>
          <a href="/terms" onClick={linkTo(navigate, "/terms")}>Terms of sale</a>
        </div>
      )}
    </footer>
  );
}

export function PhotoPH({ label, sub, aspect, className = "", style = {} }) {
  return (
    <div className={`photo-ph ${className}`} style={{ aspectRatio: aspect, ...style }}>
      <div className="ph-label">{label}</div>
      {sub && <div className="ph-sub">{sub}</div>}
    </div>
  );
}

// ---- Lineup tiles ----------------------------------------------------------

// Photo, name and one-line description for each line on the home page and the Products page (copy from the approved mockup).
const TILES = {
  roller: { short: "Solar, screen view or blackout", photo: "blackout", alt: "Charcoal blackout roller shade in a bedroom", name: "Roller Shades", text: "Clean and simple. Choose solar, screen view or full blackout fabric." },
  zebra: { short: "Sheer and solid stripes that slide", photo: "zebra-dining", alt: "Beige zebra shade in a dining room", name: "Zebra Shades", text: "Alternating sheer and solid stripes. Slide them to let light in or close for privacy." },
  "shangri-la": { short: "Soft vanes between two sheers", photo: "shangri-la", alt: "Shangri-La shade with soft fabric vanes between two sheers", name: "Shangri-La Shades", text: "Soft fabric vanes floating between two sheers. Tilt for gentle, even light." },
  roman: { short: "Soft folds, tailored lines", photo: "roman", alt: "Linen Roman shade half raised in a dining room", name: "Roman Shades", text: "Soft fabric folds that stack neatly when raised. Warm and tailored." },
  cellular: { short: "Honeycomb cells that insulate", photo: "cellular", alt: "Grey cellular shade in a bedroom", name: "Cellular Shades", text: "Honeycomb cells trap air inside to insulate your home. Top-down options available." },
  drapery: { short: "Curtains and walk-through sheers", photo: "drapery", alt: "Floor-to-ceiling sheer curtains in a bedroom", name: "Drapery", text: "Custom curtains and Dream Curtains, the walk-through sheer for patio doors." },
};
const TILE_SIZES = "(min-width: 1100px) 400px, (min-width: 700px) 45vw, 92vw";

function LineTile({ line, navigate, level = 3, compact = false }) {
  const H = `h${level}`;
  const path = `/products/${line.slug}`;
  const t = TILES[line.slug];
  return (
    <a className="s2-tile" href={path} onClick={linkTo(navigate, path)}>
      <div className="s2-tile-media">
        {t
          ? <SitePhoto name={t.photo} alt={t.alt} sizes={TILE_SIZES} />
          : <BrandPanel title={line.name} aspect="4 / 3" />}
      </div>
      <div className="s2-tile-body">
        <H className="s2-tile-name">{t?.name || line.name}</H>
        <p className="s2-tile-text">{compact ? (t?.short || t?.text || line.blurb) : (t?.text || line.blurb)}</p>
        {compact && <StartPrice lineId={line.id} />}
        {!compact && <span className="s2-tile-cta">Build yours →</span>}
      </div>
    </a>
  );
}

function LineupGrid({ lines, navigate, level = 3, compact = false }) {
  return (
    <div className={`s2-tiles${compact ? ' s3-tiles' : ''}`}>
      {lines.map(l => <LineTile key={l.id} line={l} navigate={navigate} level={level} compact={compact} />)}
    </div>
  );
}

// ---- Home ------------------------------------------------------------------

const STEPS = [
  ["Measure your window", "Width and height, with our guide. We do the math."],
  ["Pick your shade", "Style, color and control. Your price updates as you go."],
  ["Send your order", "We check every number and reply with a written quote within 48 hours."],
  ["Hang it", "Made to your size and shipped free in two to three weeks."],
];
const TRUST = [
  ["Free shipping on every order", "Already in the price, so no surprise at checkout"],
  ["The Love It Guarantee", "Followed our guide and it doesn't fit? We remake it free"],
  ["Self-measure or in-person", ""],
  ["Written quote in 48 hours", "Then made to your size and shipped in 2-3 weeks"],
];
// two big room photos, each with one reason to buy (the full-width banners the big stores use)
const BANNERS = [
  { photo: "room-bedroom", slug: "roller", to: "/products/roller?fabric=blackout", kicker: "Blackout roller shades", title: "Dark when you sleep. Bright when you don't.", cta: "Shop blackout" },
  { photo: "zebra-dining", slug: "zebra", kicker: "Zebra shades", title: "Privacy at dinner, daylight at lunch.", cta: "Shop zebra" },
];
// one large photo band per style: the photo, one line, the starting price, one button into its builder
const BANDS = [
  { slug: "roller", photo: "room-teen", kicker: "Roller shades", title: "Clean, simple, and dark when you need it", text: "Solar, screen view or full blackout, single or double-stack." },
  { slug: "zebra", photo: "zebra-kitchen", kicker: "Zebra shades", title: "Slide between private and bright", text: "Sheer and solid stripes that line up for light or for privacy." },
  { slug: "shangri-la", photo: "shangri-la-bedroom", kicker: "Shangri-La shades", title: "Soft vanes, a gentle glow", text: "Fabric vanes between two sheer layers turn to tune the light." },
  { slug: "roman", photo: "roman-living", kicker: "Roman shades", title: "Soft folds, tailored lines", text: "Flat fabric that folds up neatly, in standard or tailored." },
  { slug: "cellular", photo: "cellular-tdbu", kicker: "Cellular shades", title: "Honeycomb cells that insulate", text: "Light filtering or blackout, with top-down bottom-up options." },
  { slug: "drapery", photo: "drapery-guest", kicker: "Drapery", title: "Curtains and walk-through sheers", text: "Custom curtains, and Dream Curtains for patio doors." },
];
const ICONS = {
  truck: <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 6h11v10H2zM13 9h5l3 3v4h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></svg>,
  shield: <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>,
  ruler: <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 15L15 3l6 6L9 21z"/><path d="M7 11l2 2M10 8l2 2M13 5l2 2"/></svg>,
  clock: <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
};
const TRUST_ICONS = ["truck", "shield", "ruler", "clock"];
const FAQ = [
  ["What if I measure wrong?", "Follow our measuring guide and we remake it free if it still doesn't fit. That is the Love It Guarantee. We also double-check every size before anything is made."],
  ["How long does it take?", "You get a written quote within 48 hours. After you confirm, your shades ship in two to three weeks."],
  ["Is shipping really free?", "Yes. Shipping is included in the price of every order, so the price you see is the price you pay."],
  ["Do I need to add or subtract anything when I measure?", "No. You measure your window. We work out every deduction and overlap on our side."],
  ["Can you measure for me?", "Yes, in the Milwaukee area, the Chicago area and the North Carolina Triangle (Raleigh, Durham, Chapel Hill). Book an in-person measure and we come to your home and take every measurement. Anywhere else, measuring yourself takes about five minutes with our guide, and the Love It Guarantee covers you."],
  ["Are your shades safe around children and pets?", "Yes. Zero-gravity and motorized shades have no cords at all. Zero gravity means the shade stays wherever you let go."],
];

// The hero photo: pick a style and the room changes to it, with its real starting price. Cycles by itself until the visitor picks one.
const SHOW = [
  { slug: "roller", photo: "hero-roller", name: "Roller", alt: "A bright kitchen with a roller shade at the window" },
  { slug: "zebra", photo: "hero-zebra", name: "Zebra", alt: "A home office with a zebra shade at the window" },
  { slug: "shangri-la", photo: "hero-shangrila", name: "Shangri-La", alt: "A bedroom with a Shangri-La shade at the window" },
  { slug: "roman", photo: "hero-roman", name: "Roman", alt: "A dining room with a Roman shade at the window" },
  { slug: "cellular", photo: "hero-cellular", name: "Cellular", alt: "A room with a cellular shade at the window" },
  { slug: "drapery", photo: "hero-drapery", name: "Drapery", alt: "A bedroom with sheer curtains at the window" },
];
function HeroShowcase({ navigate }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % SHOW.length), 4500);
    return () => clearInterval(t);
  }, [auto]);
  const line = activeLines().find((l) => l.slug === SHOW[i].slug);
  const path = `/products/${SHOW[i].slug}`;
  return (
    <figure className="s3-hero-photo hs">
      {SHOW.map((s, n) => (
        <span key={s.slug} className={`hs-slide${n === i ? " on" : ""}`} aria-hidden={n !== i}>
          <SitePhoto name={s.photo} alt={n === i ? s.alt : ""} sizes="(min-width: 960px) 55vw, 100vw" eager={n === 0} />
        </span>
      ))}
      <figcaption className="hs-bar">
        <a className="hs-cta" href={path} onClick={linkTo(navigate, path)}>
          <strong>{SHOW[i].name}</strong>
          {line && <StartPrice lineId={line.id} />}
          <ArrowRight size={16} />
        </a>
        <span className="hs-chips" role="group" aria-label="Choose a style">
          {SHOW.map((s, n) => (
            <button key={s.slug} type="button" className={n === i ? "on" : ""} aria-pressed={n === i} onClick={() => { setAuto(false); setI(n); }}>{s.name}</button>
          ))}
        </span>
      </figcaption>
    </figure>
  );
}

export function HomePage({ navigate }) {
  const toPrice = (e) => { e.preventDefault(); document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <div className="page-fade home s2 s3">
      <section className="s3-hero" aria-labelledby="hero-title">
        <div className="s3-hero-copy">
          <h1 id="hero-title">Custom shades, cut to your exact window.</h1>
          <p className="s3-lede">Pick a style, choose a color, enter your size. See your price before you send a thing.</p>
          <div className="s3-actions">
            <a className="s2-btn s2-btn-brass" href="#products" onClick={toPrice}>Build my shade</a>
            <a className="s3-textlink" href="/measure" onClick={linkTo(navigate, "/measure")}>How to measure <ArrowRight size={16} /></a>
          </div>
        </div>
        <HeroShowcase navigate={navigate} />
      </section>
      <ul className="lb-trust lb-trust-icons" aria-label="What every order includes">
        {TRUST.map(([t, d], i) => <li key={t}>{ICONS[TRUST_ICONS[i]]}<span><strong>{t}</strong>{d ? <span>{d}</span> : null}</span></li>)}
      </ul>

      <section id="products" className="s3-sec" aria-labelledby="lineup-title">
        <div className="s2-wrap">
          <div className="s3-head">
            <h2 id="lineup-title" className="s3-h2">Shop by style</h2>
            <a className="s3-textlink s3-head-link" href="/products" onClick={linkTo(navigate, "/products")}>See all <ArrowRight size={16} /></a>
          </div>
          <LineupGrid lines={activeLines()} navigate={navigate} compact />
        </div>
      </section>


      <section className="lb-bands" aria-label="Every style">
        {BANDS.map((b, i) => {
          const t = TILES[b.slug], path = `/products/${b.slug}`, line = activeLines().find((l) => l.slug === b.slug);
          return (
            <a key={b.slug} className={`lb-band${i % 2 ? " flip" : ""}`} href={path} onClick={linkTo(navigate, path)}>
              <span className="lb-band-photo"><SitePhoto name={b.photo} alt={t?.alt || ""} sizes="(min-width: 960px) 60vw, 100vw" /></span>
              <span className="lb-band-text">
                <span className="lb-banner-kicker">{b.kicker}</span>
                <strong>{b.title}</strong>
                <span className="lb-band-line">{b.text}</span>
                {line && <StartPrice lineId={line.id} />}
                <span className="s2-btn s2-btn-brass lb-band-btn">Build my shade</span>
              </span>
            </a>
          );
        })}
      </section>

      <section className="lb-banners" aria-label="Find the right shade">
        {BANNERS.map((b) => (
          <a key={b.title} className="lb-banner" href={b.to || `/products/${b.slug}`} onClick={linkTo(navigate, b.to || `/products/${b.slug}`)}>
            <SitePhoto name={b.photo} alt="" sizes="(min-width: 900px) 50vw, 100vw" />
            <span className="lb-banner-text">
              <span className="lb-banner-kicker">{b.kicker}</span>
              <strong>{b.title}</strong>
              <span className="lb-banner-cta">{b.cta} <ArrowRight size={16} /></span>
            </span>
          </a>
        ))}
      </section>

      <section className="s3-sec lb-ways" aria-labelledby="ways-title">
        <div className="s2-wrap">
          <h2 id="ways-title" className="s3-h2">Two ways to get your size</h2>
          <div className="lb-ways-grid">
            <div className="lb-way">
              <h3>Measure it yourself</h3>
              <p>About five minutes with a tape measure. Write down the width and height, and we work out every deduction on our side. Backed by the Love It Guarantee.</p>
              <a className="s2-btn s2-btn-brass" href="/measure" onClick={linkTo(navigate, "/measure")}>Read the measuring guide</a>
            </div>
            <div className="lb-way">
              <h3>We measure for you</h3>
              <p>Rather not? In these areas we come to your home and measure every window for you. Book a visit and we reply within 1 business day.</p>
              <ul className="lb-areas" aria-label="Where we measure in person">
                {SITE.visitAreas.map(([a, d]) => <li key={a}><strong>{a}</strong><span>{d}</span></li>)}
              </ul>
              <a className="s2-btn s2-btn-outline" href="/contact?topic=visit" onClick={linkTo(navigate, "/contact?topic=visit")}>Book a measuring visit</a>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="s3-dark" aria-labelledby="how-title">
        <div className="s2-wrap s3-how">
          <div className="s3-how-intro">
            <h2 id="how-title" className="s3-h2">You measure the window. We do the math.</h2>
            <p>We check every size before anything is made, and reply with a written quote within 48 hours.</p>
          </div>
          <ol className="s3-steps">
            {STEPS.map(([t, d], n) => (
              <li key={t}><span className="s3-step-num" aria-hidden="true">{n + 1}</span><div><strong>{t}</strong><span>{d}</span></div></li>
            ))}
          </ol>
          <div className="s3-guarantee">
            <strong>The Love It Guarantee</strong>
            <span>Followed our measuring guide and it still doesn't fit? We remake it free.</span>
          </div>
        </div>
      </section>

      <section className="s3-sec" aria-labelledby="faq-title">
        <div className="s2-wrap s3-faq">
          <h2 id="faq-title" className="s3-h2">Questions we hear most</h2>
          <div className="s2-faq-list">
            {FAQ.map(([q, a]) => (
              <details key={q} className="s2-faq-item"><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="s3-final" aria-label="Start your order">
        <div className="s2-wrap">
          <h2 className="s3-h2">Ready when you are.</h2>
          <p>Pick a style and see your price in a minute, or let us measure for you.</p>
          <div className="lb-final-actions">
            <a className="s2-btn s2-btn-brass" href="#products" onClick={toPrice}>Build my shade</a>
            <a className="s2-btn s2-btn-outline" href="/contact?topic=visit" onClick={linkTo(navigate, "/contact?topic=visit")}>Book a measuring visit</a>
          </div>
        </div>
      </section>

      <Footer navigate={navigate} />
    </div>
  );
}

// ---- Products ----------------------------------------------------------------

export function ProductsPage({ navigate, location, setLocation }) {
  // The Indoor/Outdoor step only exists while more than one location has active lines.
  const locationStep = needsLocationStep();
  const locations = activeLocations();
  const lines = locationStep ? (location ? activeLinesIn(location) : []) : activeLines();

  return (
    <div className="page-fade s2 s2-inner">
      <section className="s2-wrap s2-page-head">
        <div>
          <p className="s2-eyebrow">Our lineup</p>
          <h1 className="s2-page-title">Choose your style</h1>
          <p className="s2-page-lede">Pick a line to see every fabric as a real swatch and start building your order.</p>
          {locationStep && (
            <div className="location-cards">
              {locations.map(loc => (
                <button key={loc} className={`loc-card ${location === loc ? "selected" : ""}`} onClick={() => setLocation(loc)}>
                  <div className="loc-card-eyebrow">Location</div>
                  <h3 className="serif">{LOCATION_LABELS[loc]}</h3>
                  <div className="loc-card-meta"><span><strong>{activeLinesIn(loc).length}</strong> product lines</span></div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="s2-wrap s2-page-body">
        <LineupGrid lines={lines} navigate={navigate} level={2} compact />
      </section>
      <Footer navigate={navigate} />
    </div>
  );
}

export function OrdersPage({ viewId, orderAgain, navigate, orders, activeOrderId, openOrder, createOrder, renameOrder, deleteOrder, user, signOut, signInWithGoogle, supabaseEnabled, quoteCount, ordersLength, dbError }) {
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const orderItems = useMemo(() => (orders || []).flatMap((o) => o.items || []), [orders]);
  useMissingNames(orderItems);                  // saved orders show the color name the site's switch picks now (book or ours)
  const [pendingDelete, setPendingDelete] = useState(null);

  if (!supabaseEnabled) {
    return (
      <div className="page-fade s2 s2-inner">
        <section className="s2-wrap s2-page-head">
          <div>
            <p className="s2-eyebrow">Your account</p>
            <h1 className="s2-page-title">My orders</h1>
            <p className="s2-page-lede">Account features are not yet configured for this site.</p>
          </div>
        </section>
        <Footer navigate={navigate} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page-fade s2 s2-inner">
        <section className="s2-wrap s2-page-head">
          <div>
            <p className="s2-eyebrow">Your account</p>
            <h1 className="s2-page-title">My orders</h1>
            <p className="s2-page-lede">Sign in with Google to save your orders and come back to them any time.</p>
            <button type="button" className="s2-btn s2-btn-brass s2-page-action" onClick={signInWithGoogle}>Sign in with Google</button>
          </div>
        </section>
        <Footer navigate={navigate} />
      </div>
    );
  }

  const viewing = viewId ? orders.find(o => o.id === viewId && o.status === 'sent') : null;
  if (viewing) return <SentOrderView order={viewing} navigate={navigate} orderAgain={orderAgain} />;

  const startEdit = (e, order) => {
    e.stopPropagation();
    setEditingId(order.id);
    setEditingName(order.name);
    setPendingDelete(null);
  };

  const commitEdit = () => {
    if (editingId && editingName.trim()) renameOrder(editingId, editingName.trim());
    setEditingId(null);
  };

  const handleDelete = (e, orderId) => {
    e.stopPropagation();
    if (pendingDelete === orderId) {
      deleteOrder(orderId);
      setPendingDelete(null);
    } else {
      setPendingDelete(orderId);
    }
  };

  // Only orders that were sent are listed here. The cart (and any empty draft) lives in the cart, not in My orders.
  const sentOrders = orders.filter((o) => o.status === 'sent').sort((x, y) => new Date(y.updated_at) - new Date(x.updated_at));
  const uniq = (list) => [...new Set(list.filter(Boolean))];

  return (
    <div className="page-fade s2 s2-inner">
      <section className="s2-wrap s2-page-body s2-orders">
        <div className="orders-page-header">
          <div>
            <p className="s2-eyebrow">{user.email}</p>
            <h1 className="s2-page-title">My orders</h1>
          </div>
          <div className="orders-page-actions">
            <a className="s2-btn s2-btn-brass" href="/order" onClick={linkTo(navigate, "/order")}>Your cart{quoteCount > 0 ? ` (${quoteCount})` : ""}</a>
            <button type="button" className="s2-link orders-signout" onClick={signOut}>Sign out</button>
          </div>
        </div>

        {dbError && (
          <div className="db-error-banner">
            <strong>Could not connect to your orders.</strong> {dbError}
            <br /><small>Try refreshing the page. If this keeps happening, contact us.</small>
          </div>
        )}

        {sentOrders.length === 0 && !dbError ? (
          <div className="empty-state">
            <h2 className="s2-empty-title">No orders yet.</h2>
            <p>Orders you send will appear here.</p>
            <button type="button" className="s2-btn s2-btn-brass" onClick={() => navigate('products')}>Start shopping</button>
          </div>
        ) : sentOrders.length === 0 ? null : (
          <div className="orders-grid">
            {sentOrders.map(order => {
              const items = order.items || [];
              const blinds = items.reduce((n, it) => n + Math.max(1, it.qty || 1), 0);
              const products = uniq(items.map((it) => getLine(resolveLineId(it.productId))?.name));
              const rooms = uniq(items.map((it) => it.roomLabel));
              return (
                <div
                  key={order.id}
                  className="order-card"
                  onClick={() => openOrder(order.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openOrder(order.id); }}}
                >
                  <div className="order-card-header">
                    {editingId === order.id ? (
                      <input
                        className="input order-card-name-input"
                        value={editingName}
                        autoFocus
                        onClick={e => e.stopPropagation()}
                        onChange={e => setEditingName(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditingId(null); }}
                      />
                    ) : (
                      <div className="order-card-name">{order.name}</div>
                    )}
                    <div className="order-card-btns" onClick={e => e.stopPropagation()}>
                      <button className="order-card-btn" title="Rename" aria-label={`Rename ${order.name}`} onClick={e => startEdit(e, order)}>✎</button>
                      <button
                        className={`order-card-btn${pendingDelete === order.id ? ' danger' : ''}`}
                        title={pendingDelete === order.id ? 'Click again to confirm delete' : 'Delete'}
                        aria-label={`Delete ${order.name}`}
                        onClick={e => handleDelete(e, order.id)}
                      >
                        {pendingDelete === order.id ? 'Delete?' : <XIcon size={13} />}
                      </button>
                    </div>
                  </div>
                  <div className="order-card-meta">
                    Sent {new Date(order.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    {' · '}{blinds} blind{blinds !== 1 ? 's' : ''}
                  </div>
                  {products.length > 0 && <div className="order-card-lines"><strong>Products:</strong> {products.join(', ')}</div>}
                  {rooms.length > 0 && <div className="order-card-lines"><strong>Rooms:</strong> {rooms.join(', ')}</div>}
                  {sentEstimate(order) && <div className="order-card-meta order-card-est">{sentEstimate(order)}</div>}
                  <div className="order-card-pills" onClick={e => e.stopPropagation()}>
                    <button type="button" className="s2-btn s2-btn-line order-again" onClick={() => orderAgain(order)}>Order again</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <Footer navigate={navigate} />
    </div>
  );
}

// Customers only measure. They never add or subtract anything: the overlap, the floor gap and any deductions are worked out on our side.
const INSIDE_STEPS = [
  ["Measure width at 3 points", "Top, middle, and bottom of the frame opening. Record the smallest measurement. That's the one we'll cut to. Don't round up.", "Window opening · measure in 3 places"],
  ["Measure height at 3 points", "Left, center, and right of the opening, from the top of the frame to the sill. Use the longest measurement.", "Window opening · measure in 3 places"],
  ["Measure depth", "From the front face of the frame to the glass. We need at least 2 inches for most blinds; some products need 2.5–3 inches.", "Frame depth"],
  ["Note any obstructions", "Window cranks, locks, alarm sensors, tile sills, anything that sticks into the frame.", "Obstructions"],
];
const OUTSIDE_STEPS = [
  ["Measure the width of the window frame", "From the outside edge of the frame on one side to the outside edge on the other. Measure at the top, middle and bottom, and use the widest number.", "Frame · outside edge to outside edge"],
  ["Measure the height of the frame", "From the top of the frame down to the bottom of the sill or frame. Measure at the left, middle and right, and use the longest number.", "Top of frame to bottom of sill or frame"],
  ["Note any obstructions", "Window cranks, handles, vents, or anything on the wall around the window, so we can talk through the options.", "Obstructions"],
];
const CURTAIN_STEPS = [
  ["Measure the track width", "The width is the length of the track without the end caps. Measure the track, or where it will go, and use the widest number. Don't add or subtract anything: we'll work out the fullness.", "Track width · without end caps"],
  ["Measure the height from the track down", "The height is measured from the track straight down, to where you want the curtain to end (usually just above the floor). Measure at the left, middle and right, and use the shortest number. Floors are rarely level.", "From the track down · measure in 3 places"],
  ["Note any obstructions", "Wall switches, vents, radiators, a baseboard heater or a door that swings into the space, so we can talk through the options.", "Obstructions"],
];
function MeasureStep({ n, title, text, tag }) {
  return (
    <div className="meas-step">
      <div>
        <div className="meas-step-num">Step {n}</div>
        <h3 className="serif">{title}</h3>
        <p>{text}</p>
        {tag && <span className="meas-step-tag">{tag}</span>}
      </div>
    </div>
  );
}

export function MeasureGuidePage({ navigate, quoteCount }) {
  return (
    <div className="page-fade s2 s2-inner">
      <section className="s2-wrap s2-page-head">
        <div>
          <p className="s2-eyebrow">Measuring guide · about 10 minutes</p>
          <h1 className="s2-page-title">Measure with confidence.</h1>
          <p className="s2-page-lede">You only need a tape measure, a pencil, and ten minutes. Measure every window even if they look identical, older houses rarely come square.</p>
          <a className="s2-btn s2-btn-brass s2-page-action" href="/products" onClick={linkTo(navigate, "/products")}>Skip the guide and start shopping</a>
        </div>
      </section>

      <section className="s2-wrap measure-content">
        <div className="measure-cols">
          <div className="measure-toc">
            <div className="label">On this page</div>
            <ol className="measure-toc-list">
              <li><a href="#tools">What you'll need</a></li>
              <li><a href="#choose">Inside or outside mount</a></li>
              <li><a href="#inside">Inside mount steps</a></li>
              <li><a href="#outside">Outside mount steps</a></li>
              <li><a href="#curtains">Curtains and Dream Curtains</a></li>
              <li><a href="#tips">Tips &amp; tolerances</a></li>
              <li><a href="#submit">Submit your numbers</a></li>
            </ol>
            <div className="measure-toc-callout">
              <div className="label" style={{ color: "var(--sage-dark)" }}>Need help?</div>
              <p>Send us a note or call and we'd be happy to help!</p>
              <a className="s2-btn s2-btn-line" href="/contact" onClick={linkTo(navigate, "/contact")}>Contact us</a>
            </div>
          </div>

          <div className="measure-main">
            <div id="tools" className="measure-block">
              <h2 className="serif">1 · What you'll need</h2>
              <div className="measure-tools">
                {[
                  ["Tape measure", "At least 16 ft. Avoid cloth tapes, they stretch."],
                  ["Pencil & paper", "Or your phone's notes app. One line per window."],
                  ["Step stool or ladder", "For tall windows. Don't measure on tiptoe."],
                  ["A second pair of eyes", "Optional but helpful for double-checking."],
                ].map(([t, d]) => (
                  <div key={t} className="tool-card">
                    <div className="tool-card-name">{t}</div>
                    <div className="tool-card-desc">{d}</div>
                  </div>
                ))}
              </div>
            </div>

            <figure className="measure-figure" style={{ margin: "0 0 28px" }}>
              <ExplainerImg name="measure/window-types" alt="Three window types: a sliding window, a French door and a casement window." />
              <figcaption>Measure every window, whatever its type.</figcaption>
            </figure>

            <div id="choose" className="measure-block">
              <h2 className="serif">2 · Choose inside or outside mount</h2>
              <p>Most windows accept either. <strong>Inside mount</strong> sits inside the window frame for a clean, recessed look, but needs at least 2 inches of depth. <strong>Outside mount</strong> covers the frame and trim, better for light control and for shallow frames.</p>

              <div className="measure-figures">
                <figure className="measure-figure">
                  <ExplainerImg name="measure/roman-measure-diagram" alt="Window diagram for shades. OM(W) and OM(H) are the outside mount width and height, IM(W) and IM(H) the inside mount width and height." eager />
                  <figcaption>Shades. OM = outside mount, IM = inside mount, W = width, H = height.</figcaption>
                </figure>
                <figure className="measure-figure">
                  <ExplainerImg name="measure/drapery-measure-diagram" alt="Window diagram for drapery showing the outside mount width and height and the drop to the floor." eager />
                  <figcaption>Drapery. OM = outside mount, W = width, H = height, with the drop to the floor.</figcaption>
                </figure>
              </div>
            </div>

            <div id="inside" className="measure-block">
              <h2 className="serif">3 · Inside mount, step by step</h2>
              <div className="measure-steps">
                {INSIDE_STEPS.map(([t, d, tag], i) => <MeasureStep key={t} n={i + 1} title={t} text={d} tag={tag} />)}
              </div>
            </div>

            <div id="outside" className="measure-block">
              <h2 className="serif">4 · Outside mount, step by step</h2>
              <p className="measure-lead">Outside mount shades hang on the wall or trim and cover the window. <strong>Don't add anything for overlap, we'll add it for you.</strong></p>
              <div className="measure-steps">
                {OUTSIDE_STEPS.map(([t, d, tag], i) => <MeasureStep key={t} n={i + 1} title={t} text={d} tag={tag} />)}
              </div>
            </div>

            <div id="curtains" className="measure-block">
              <h2 className="serif">5 · Curtains and Dream Curtains, step by step</h2>
              <p className="measure-lead">Curtains and Dream Curtains hang from a track or rod, so you measure the width of the window or door and the drop to the floor. <strong>Don't add or subtract anything, we'll work out the overlap and floor gap.</strong></p>
              <div className="measure-steps">
                {CURTAIN_STEPS.map(([t, d, tag], i) => <MeasureStep key={t} n={i + 1} title={t} text={d} tag={tag} />)}
              </div>
            </div>

            <div id="tips" className="measure-block">
              <h2 className="serif">6 · Tips &amp; tolerances</h2>
              <ul className="measure-tips">
                <li><strong>Always record in inches, to the nearest 1/8 inch.</strong> Decimals are fine, just be consistent.</li>
                <li><strong>Don't make any deductions.</strong> Send us the raw window numbers.</li>
                <li><strong>Measure every window.</strong> Even if they look identical. Older houses rarely come square.</li>
                <li><strong>Write every window down as you go.</strong> You'll enter each width and height as you add blinds to your cart.</li>
                <li><strong>Out of plumb?</strong> If a window's left and right heights differ by more than 1/4 inch, flag it in notes, we'll discuss options.</li>
              </ul>
            </div>

            <div id="submit" className="measure-block measure-cta">
              <div>
                <h2 className="serif">Got your numbers?</h2>
                <p>Enter them as you build each blind. We'll email your final price within 48 hours.</p>
              </div>
              <a className="s2-btn s2-btn-sand" href="/products" onClick={linkTo(navigate, "/products")}>Start shopping</a>
            </div>
          </div>
        </div>
      </section>
      <Footer navigate={navigate} />
    </div>
  );
}

const VISIT_TOPIC = "Book an in-person measure";
const CONTACT_TOPICS = ["General question", VISIT_TOPIC, "Question about an order or estimate", "Trade / wholesale"];

export function ContactPage({ navigate, search = "" }) {
  const visit = new URLSearchParams(search).get("topic") === "visit";
  const [f, setF] = useState({ name: "", email: "", phone: "", topic: visit ? VISIT_TOPIC : CONTACT_TOPICS[0], subject: "", message: "", zx_kv_q7: "" });
  useEffect(() => { if (visit) setF((v) => ({ ...v, topic: VISIT_TOPIC })); }, [visit]);
  const asVisit = f.topic === VISIT_TOPIC;
  const [status, setStatus] = useState("idle");        // idle | sending | sent | failed
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => { setF((v) => ({ ...v, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: "" })); };
  const sentRef = useRef(null);
  useEffect(() => { if (status === "sent") sentRef.current?.scrollIntoView({ block: "center" }); }, [status]);          // the confirmation, not the middle of the page

  const send = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.name.trim()) errs.name = "Please enter your name so we know who to reply to.";
    if (!f.email.trim()) errs.email = "Please enter your email so we can reply.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) errs.email = "Please enter a valid email address, like name@example.com.";
    if (!f.message.trim()) errs.message = "Please write your message.";
    setErrors(errs);
    if (Object.keys(errs).length) { setStatus("idle"); setError(""); return; }
    setStatus("sending"); setError("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }).catch(() => null);
      if (!res) throw new Error(`We could not reach our server. Please check your connection, or email us at ${SITE.email} or call ${SITE.phone}.`);
      const data = await res.json().catch(() => ({}));
      // "received" is only shown when the server says the message really went through
      if (!res.ok || data.ok !== true || data.emailed !== true) {
        if (data.fields && typeof data.fields === "object") { setErrors(data.fields); setStatus("idle"); return; }     // the server found a missing field: show it under the field
        throw new Error(data.error || `We could not send your message just now. Please email us at ${SITE.email} or call ${SITE.phone}.`);
      }
      setStatus("sent");
    } catch (err) {
      setError(err.message || `We could not send your message just now. Please email us at ${SITE.email} or call ${SITE.phone}.`);
      setStatus("failed");
    }
  };

  return (
    <div className="page-fade s2 s2-inner">
      <section className="s2-wrap s2-page-head">
        <div>
          <p className="s2-eyebrow">{asVisit ? "We measure for you" : "Contact"}</p>
          <h1 className="s2-page-title">{asVisit ? "Book an in-person measure." : "Drop us a line."}</h1>
          <p className="s2-page-lede">{asVisit
            ? "We measure in person in the Milwaukee area, the Chicago area and the North Carolina Triangle. Tell us your town and which windows, and we reply within 1 business day to set a time. Somewhere else? Our measuring guide takes about five minutes."
            : "Have a project in mind or a question about a fabric? Send us a note."}</p>
        </div>
      </section>
      <section className="contact-page s2-wrap s2-page-body">

        <div className="contact-grid">
          <div>
            {status === "sent"
              ? <div className="success-banner" role="status" ref={sentRef}>
                  <h3 className="serif">Message received.</h3>
                  <p>One of us will reply within 1 business day.</p>
                </div>
              : <form className="quote-form" style={{ marginTop: 0 }} onSubmit={send} noValidate>
                  <div><label className="label" htmlFor="c-name">Name</label><input id="c-name" className={`input${errors.name ? " input-error" : ""}`} autoComplete="name" placeholder="Full name" value={f.name} onChange={set("name")} aria-invalid={!!errors.name} />{errors.name && <span className="field-error" role="alert">{errors.name}</span>}</div>
                  <div><label className="label" htmlFor="c-email">Email</label><input id="c-email" className={`input${errors.email ? " input-error" : ""}`} type="email" autoComplete="email" placeholder="you@example.com" value={f.email} onChange={set("email")} aria-invalid={!!errors.email} />{errors.email && <span className="field-error" role="alert">{errors.email}</span>}</div>
                  <div><label className="label" htmlFor="c-phone">Phone (optional)</label><input id="c-phone" className="input" type="tel" autoComplete="tel" placeholder="(555) 555-5555" value={f.phone} onChange={set("phone")} /></div>
                  <fieldset className="full contact-topics">
                    <legend className="label">What's this about?</legend>
                    <div className="config-options">
                      {CONTACT_TOPICS.map((t) => (
                        <label key={t} className={`opt-btn${f.topic === t ? " selected" : ""}`}>
                          <input type="radio" name="topic" value={t} checked={f.topic === t} onChange={set("topic")} className="sr-only" />{t}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="full"><label className="label" htmlFor="c-subject">Subject (optional)</label><input id="c-subject" className="input" placeholder="Quick question about cellular shades…" value={f.subject} onChange={set("subject")} /></div>
                  <div className="full"><label className="label" htmlFor="c-message">Message</label><textarea id="c-message" className={`textarea${errors.message ? " input-error" : ""}`} rows="5" placeholder={asVisit ? "Your town or ZIP code, how many windows, and good days and times for a visit." : "Tell us a bit about your project."} value={f.message} onChange={set("message")} aria-invalid={!!errors.message} />{errors.message && <span className="field-error" role="alert">{errors.message}</span>}</div>
                  {/* a field people never see; a bot that fills it in is ignored */}
                  <div className="spam-trap" aria-hidden="true"><label>Leave this empty<input type="text" name="zx_kv_q7" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.zx_kv_q7} onChange={set("zx_kv_q7")} /></label></div>
                  {status === "failed" && <div className="full send-error" role="alert">{error}</div>}
                  <div className="full"><button type="submit" className="s2-btn s2-btn-brass" disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send message"}</button></div>
                </form>
            }
          </div>
          <div className="contact-details">
            <h2 className="contact-details-title">Prefer to talk?</h2>
            <div className="contact-detail-row"><div className="label">Phone</div><div className="val"><a href={SITE.phoneHref}>{SITE.phone}</a></div></div>
            <div className="contact-detail-row"><div className="label">Support hours</div><div className="val">{SITE.hours}</div></div>
            <div className="contact-detail-row"><div className="label">Email</div><div className="val"><a href={`mailto:${SITE.email}`}>{SITE.email}</a></div></div>
          </div>
        </div>
      </section>
      <Footer navigate={navigate} hideMessage />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Edit profile (opened from the profile menu)
// ---------------------------------------------------------------------------
export function ProfilePage({ navigate, user, authLoading, signInWithGoogle, supabaseEnabled }) {
  const p = profileOf(user);
  const [name, setName] = useState(p?.name || "");
  const [phone, setPhone] = useState(p?.phone || "");
  const [addr, setAddr] = useState(p?.address || EMPTY_ADDRESS);
  const [status, setStatus] = useState(null);     // null | "saving" | "saved" | error text
  const setA = (k) => (e) => { setAddr((a) => ({ ...a, [k]: e.target.value })); setStatus(null); };
  const seeded = useRef(false);
  useEffect(() => {
    if (p && !seeded.current) { seeded.current = true; setName(p.name); setPhone(p.phone); setAddr(p.address); }
  }, [p]);

  const save = async (e) => {
    e.preventDefault();
    setStatus("saving");
    try { await saveProfile({ name, phone, address: addr }); setStatus("saved"); }
    catch (err) { setStatus(err?.message || "Could not save your profile. Please try again."); }
  };

  return (
    <div className="page-fade s2 s2-inner">
      <header className="s2-wrap s2-page-head">
        <div>
          <p className="s2-eyebrow">Your account</p>
          <h1 className="s2-page-title">Your profile</h1>
        </div>
      </header>
      <div className="s2-wrap s2-page-body s2-profile">
        {!supabaseEnabled && <p>Profiles are not available right now.</p>}
        {supabaseEnabled && !user && (
          <div className="s2-panel-box">
            <p className="s2-page-lede">{authLoading ? "One moment…" : "Sign in with Google to edit your profile."}</p>
            {!authLoading && <button type="button" className="s2-btn s2-btn-brass" onClick={signInWithGoogle}>Sign in with Google</button>}
          </div>
        )}
        {user && (
          <form onSubmit={save} className="profile-form">
            <div className="profile-form-head">
              {p.avatar ? <img src={p.avatar} alt="" width="56" height="56" referrerPolicy="no-referrer" className="profile-form-avatar" /> : <span className="profile-form-avatar profile-initials" aria-hidden="true">{p.initials}</span>}
              <div><strong>{p.email}</strong><div className="profile-form-note">Your Google account. Your picture and email come from Google.</div></div>
            </div>
            <div className="config-group">
              <label className="label" htmlFor="pf-name">Name</label>
              <input id="pf-name" className="input" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" />
            </div>
            <div className="config-group">
              <label className="label" htmlFor="pf-phone">Phone</label>
              <input id="pf-phone" className="input" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 555-5555" />
            </div>
            <fieldset className="profile-address">
              <legend className="label">Shipping address</legend>
              <div className="profile-grid">
                <div className="profile-wide"><label className="label" htmlFor="pf-street">Street address</label>
                  <input id="pf-street" className="input" type="text" autoComplete="address-line1" value={addr.street} onChange={setA("street")} /></div>
                <div className="profile-wide"><label className="label" htmlFor="pf-apt">Apartment, suite, etc. (optional)</label>
                  <input id="pf-apt" className="input" type="text" autoComplete="address-line2" value={addr.apt} onChange={setA("apt")} /></div>
                <div><label className="label" htmlFor="pf-city">City</label>
                  <input id="pf-city" className="input" type="text" autoComplete="address-level2" value={addr.city} onChange={setA("city")} /></div>
                <div><label className="label" htmlFor="pf-state">State / province</label>
                  <input id="pf-state" className="input" type="text" autoComplete="address-level1" value={addr.state} onChange={setA("state")} /></div>
                <div><label className="label" htmlFor="pf-zip">ZIP / postal code</label>
                  <input id="pf-zip" className="input" type="text" autoComplete="postal-code" value={addr.zip} onChange={setA("zip")} /></div>
                <div><label className="label" htmlFor="pf-country">Country</label>
                  <select id="pf-country" className="input" autoComplete="country-name" value={addr.country} onChange={setA("country")}>
                    {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select></div>
              </div>
              <div className="choice-note">These fill in your order details automatically. You can still change them on each order.</div>
            </fieldset>
            <div className="config-actions">
              <button className="s2-btn s2-btn-brass" type="submit" disabled={status === "saving"}>{status === "saving" ? "Saving…" : "Save profile"}</button>
              <button className="s2-btn s2-btn-line" type="button" onClick={() => navigate("orders")}>Order history</button>
            </div>
            <div aria-live="polite" className="profile-status">
              {status === "saved" && <span className="profile-saved">Saved.</span>}
              {status && status !== "saving" && status !== "saved" && <span role="alert" className="profile-error">{status}</span>}
            </div>
          </form>
        )}
      </div>
      <Footer navigate={navigate} />
    </div>
  );
}

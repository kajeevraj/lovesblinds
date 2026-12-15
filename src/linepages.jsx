// The redesigned product pages for Zebra, Shangri-La, Roman, Cellular and Drapery (Roller is in rollerpage.jsx).
// Each one supplies its own steps and price settings; layout, size, mount, control, room, quantity and the
// estimate come from LineShell.
import { useState } from 'react';
import { getSwatch, swatchesFor } from './data/swatchData.js';
import { CELLULAR_TYPES, ROMAN_STYLES, LINING_LABELS, FAMILY_LABELS, romanStyleOptions } from './lib/selection.js';
import { CELLULAR_TYPE_INFO, ROMAN_STYLE_INFO, ROMAN_TYPE_INFO, ROMAN_TYPE_NOTE, LINING_INFO } from './data/optionInfo.js';
import { Cards, ColorStep, TopCoverStep } from './components/s2.jsx';
import { startFor } from './lib/drafts.js';
import { useLineCatalog } from './lib/useCatalog.js';
import { pickByRole } from './lib/lineSelection.js';
import LineShell, { PAGE, PHOTOS } from './lineshell.jsx';

const NOTE = 'Photo shows the style. Your color is shown in the swatch.';

export function ZebraPage({ line, navigate, edit = null }) {
  const [start] = useState(() => startFor(line.id, edit));
  const [pick, setPick] = useState(start?.selection?.picks?.[0] || null);
  const [wrap, setWrap] = useState(start?.selection?.cover || 'wrapped');
  return (
    <LineShell line={line} navigate={navigate} edit={edit} start={start} title={PAGE.zebra.title} intro={PAGE.zebra.intro}
      photos={PHOTOS.zebra} photoNote={NOTE} chip={pick}
      preview={{ kind: 'zebra', picks: [pick], cover: wrap }}
      c={{ pick, wrap }} colorNeeds="Pick a color" checks={[{ label: 'Color', done: !!pick }]}
      tailSteps={[{ title: 'Top cover', hint: 'The cassette is the cover over the top of the shade.', node: <TopCoverStep value={wrap} onChange={setWrap} /> }]}
      leadSteps={[{ title: 'Color', node: <ColorStep id="c-zebra" lineKey="zebra" value={pick} onChange={setPick} /> }]} />
  );
}

export function ShangriLaPage({ line, navigate, edit = null }) {
  const [start] = useState(() => startFor(line.id, edit));
  const [pick, setPick] = useState(start?.selection?.picks?.[0] || null);
  return (
    <LineShell line={line} navigate={navigate} edit={edit} start={start} title={PAGE['shangri-la'].title} intro={PAGE['shangri-la'].intro}
      photos={PHOTOS['shangri-la']} photoNote="Shangri-La shades are made as horizontal shades. Your color is shown in the swatch." chip={pick}
      preview={{ kind: 'shangri-la', picks: [pick] }}
      c={{ pick }} colorNeeds="Pick a color" checks={[{ label: 'Color', done: !!pick }]}
      leadSteps={[{ title: 'Color', node: <ColorStep id="c-shangrila" lineKey="shangri-la" value={pick} onChange={setPick} /> }]} />
  );
}

// Roman comes in two kinds: Tailored (SP fabrics, five styles, priced by supplier tier) and Standard (flat fold, lining in the
// fabric). Each color says which it is (romanType, from the database); one without a type counts as Tailored.
const romanTypeOf = (s) => (s?.romanType === 'standard' ? 'standard' : 'tailored');
const ROMAN_ONLY = { tailored: (s) => romanTypeOf(s) === 'tailored', standard: (s) => romanTypeOf(s) === 'standard' };
const ROMAN_TYPES = ['tailored', 'standard'];

export function RomanPage({ line, navigate, edit = null }) {
  const [start] = useState(() => startFor(line.id, edit));
  const [pick, setPick] = useState(start?.selection?.picks?.[0] || null);
  const [style, setStyle] = useState(start?.selection?.style || null);
  const [lining, setLining] = useState(start?.selection?.lining || null);
  const [typeChosen, setTypeChosen] = useState(null);
  const catalog = useLineCatalog(line.id);                  // the same load LineShell starts; re-renders this page when it arrives
  const swatch = pick ? getSwatch(pick.swatchId, pick.fabricId) : null;
  // the Tailored / Standard step shows once the catalog says which colors are Standard (before migration 40 it cannot)
  const hasTypes = catalog.status === 'ready' && swatchesFor('roman').some((s) => s.romanType === 'standard');
  const rtype = typeChosen || (swatch ? romanTypeOf(swatch) : 'tailored');
  const opts = romanStyleOptions(swatch);
  const linings = style ? opts.find((o) => o.id === style)?.linings || [] : [];

  // a new color keeps the style and lining only when that fabric still offers them; a fabric with one style gets it picked
  const onPick = (p) => {
    if (!p) { setPick(null); setStyle(null); setLining(null); return; }
    const o = romanStyleOptions(getSwatch(p.swatchId, p.fabricId));
    const avail = o.filter((x) => x.available);
    const st = o.find((x) => x.id === style)?.available ? style : (avail.length === 1 ? avail[0].id : null);
    const lins = o.find((x) => x.id === st)?.linings || [];
    setPick(p); setStyle(st); setLining(lins.includes(lining) ? lining : (lins.length === 1 ? lins[0] : null));
  };
  const onStyle = (id) => {
    const lins = opts.find((o) => o.id === id)?.linings || [];
    setStyle(id); setLining(lins.includes(lining) ? lining : (lins.length === 1 ? lins[0] : null));
  };
  // switching between Tailored and Standard clears a color of the other kind
  const onType = (t) => {
    setTypeChosen(t);
    if (swatch && romanTypeOf(swatch) !== t) { setPick(null); setStyle(null); setLining(null); }
  };

  const leadSteps = [
    ...(hasTypes ? [{
      title: 'Tailored or Standard',
      node: (
        <>
          <Cards label="Tailored or Standard" min={240} value={rtype} onChange={onType}
            options={ROMAN_TYPES.map((t) => ({ id: t, label: ROMAN_TYPE_INFO[t].label, desc: ROMAN_TYPE_INFO[t].desc }))} />
          <p className="s2-step-hint s2-need">{ROMAN_TYPE_NOTE}</p>
        </>
      ),
    }] : []),
    { title: 'Color', node: <ColorStep key={hasTypes ? rtype : 'all'} id="c-roman" lineKey="roman" value={pick} onChange={onPick} only={hasTypes ? ROMAN_ONLY[rtype] : null} /> },
    {
      title: 'Style', hint: pick ? (rtype === 'standard' && hasTypes ? 'Standard Roman comes as a flat fold.' : null) : 'Pick a color first. Some styles are not available in every fabric.',
      node: <Cards label="Style" min={200} value={style} onChange={onStyle}
        options={ROMAN_STYLES.map((s) => ({ ...s, desc: ROMAN_STYLE_INFO[s.id].desc, img: ROMAN_STYLE_INFO[s.id].img }))}
        disabledIds={pick ? opts.filter((o) => !o.available).map((o) => o.id) : ROMAN_STYLES.map((s) => s.id)} />,
    },
    {
      title: 'Lining', hint: style ? (rtype === 'standard' && hasTypes ? 'The lining is part of a Standard Roman fabric.' : null) : 'Pick a style first.',
      node: <Cards label="Lining" min={200} value={lining} onChange={setLining}
        options={(style ? linings : ['blackout', 'light-filtering']).map((l) => ({ id: l, label: LINING_LABELS[l], desc: LINING_INFO[l] }))}
        disabledIds={style ? [] : ['blackout', 'light-filtering']} />,
    },
  ];
  return (
    <LineShell line={line} navigate={navigate} edit={edit} start={start} title={PAGE.roman.title} intro={PAGE.roman.intro}
      photos={PHOTOS.roman} photoNote={NOTE} chip={pick}
      preview={{ kind: 'roman', picks: [pick], style, lining }}
      c={{ pick, romanStyle: style, lining }}
      colorNeeds={!pick ? 'Pick a color' : !style ? 'Pick a style' : 'Pick a lining'}
      checks={[{ label: 'Color', done: !!pick }, { label: 'Style', done: !!style }, { label: 'Lining', done: !!lining }]}
      leadSteps={leadSteps} />
  );
}

export function CellularPage({ line, navigate, edit = null }) {
  const [start] = useState(() => startFor(line.id, edit));
  const sel = start?.selection;
  const [type, setType] = useState(sel?.type || 'standard');
  const [family, setFamily] = useState((sel?.type !== 'day-night' && sel?.picks?.[0]?.family) || start?.ui?.family || 'light-filtering');
  const [pick, setPick] = useState(sel && sel.type !== 'day-night' ? sel.picks?.[0] || null : null);
  const [day, setDay] = useState(sel?.type === 'day-night' ? pickByRole(sel, 'Day') : null);
  const [night, setNight] = useState(sel?.type === 'day-night' ? pickByRole(sel, 'Night') : null);
  const dn = type === 'day-night';
  const photos = type === 'top-down-bottom-up' ? [PHOTOS.cellular[1], PHOTOS.cellular[0]] : PHOTOS.cellular;       // the photo that matches the style comes first

  const leadSteps = [
    {
      title: 'Product type',
      node: (
        <>
          <Cards label="Product type" min={200} value={type} onChange={(t) => { setType(t); setPick(null); setDay(null); setNight(null); }}
            options={CELLULAR_TYPES.map((t) => ({ ...t, desc: CELLULAR_TYPE_INFO[t.id].desc, img: CELLULAR_TYPE_INFO[t.id].img }))} />
          {dn && <p className="s2-step-hint s2-need">Day &amp; Night needs two colors: a light-filtering color for day and a blackout color for night. Your price appears once both are chosen.</p>}
        </>
      ),
    },
    ...(dn
      ? [
        { title: 'Day color (light-filtering)', node: <ColorStep key="day" id="c-day" lineKey="cellular" family="light-filtering" role="Day (light-filtering)" value={day} onChange={setDay} /> },
        { title: 'Night color (blackout)', node: <ColorStep key="night" id="c-night" lineKey="cellular" family="blackout" role="Night (blackout)" value={night} onChange={setNight} /> },
      ]
      : [{
        title: 'Light filtering or blackout, and color',
        node: (
          <>
            <Cards label="Light filtering or blackout" min={200} value={family} onChange={(f) => { setFamily(f); setPick(null); }}
              options={line.families.map((f) => ({ id: f, label: FAMILY_LABELS[f] }))} />
            <ColorStep key={family} id="c-cellular" lineKey="cellular" family={family} value={pick} onChange={setPick} />
          </>
        ),
      }]),
  ];
  return (
    <LineShell line={line} navigate={navigate} edit={edit} start={start} ui={{ family }} title={PAGE.cellular.title} intro={PAGE.cellular.intro}
      photos={photos} photoNote={NOTE} chip={dn ? night || day : pick}
      preview={{ kind: 'cellular', picks: dn ? [day, night] : [pick], style: type, family }}
      c={{ type, pick, day, night }}
      colorNeeds={dn ? 'Pick a day and a night color' : 'Pick a color'}
      checks={dn ? [{ label: 'Day color', done: !!day }, { label: 'Night color', done: !!night }] : [{ label: 'Color', done: !!pick }]}
      leadSteps={leadSteps} />
  );
}

export { DraperyPage } from './drapery.jsx';

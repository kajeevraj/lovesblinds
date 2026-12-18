import { useEffect, useRef, useState } from 'react';
import { FAMILY_LABELS } from './lib/selection.js';
import { startFor } from './lib/drafts.js';
import { wantedFamily, forgetWantedFamily } from './lib/wantedFamily.js';
import { pickByRole } from './lib/lineSelection.js';
import { useLineCatalog } from './lib/useCatalog.js';
import { ROLLER_MODE_INFO, ROLLER_FAMILY_INFO, ROLLER_FAMILY_CARD, ROLLER_PRIVACY_NOTE } from './data/optionInfo.js';
import { Cards, ColorStep, TopCoverStep, coverName, railPicture } from './components/s2.jsx';
import { BOTTOM_WRAPS } from './lib/choices.js';
import { getSwatch, swatchesFor } from './data/swatchData.js';
import { makePick } from './components/SwatchPicker.jsx';
import { likeSwatch, pickInFamily } from './lib/likeSwatch.js';
import LineShell, { PAGE, PHOTOS } from './lineshell.jsx';

const FAMILY_ORDER = ['solar', 'screen-view', 'blackout'];

// Fabric type buttons, the explanation under them, and (for Solar and Screen View) the privacy note.
function FabricType({ value, onChange, label }) {
  return (
    <div>
      <Cards label={label} min={160} value={value} onChange={onChange}
        options={FAMILY_ORDER.map((f) => ({ id: f, label: FAMILY_LABELS[f], desc: ROLLER_FAMILY_CARD[f].tag }))} />
      <div className="s2-note-box">
        <div className="s2-note-title">{FAMILY_LABELS[value]}</div>
        <p>{ROLLER_FAMILY_INFO[value]}</p>
        {value !== 'blackout' && <p className="s2-note-privacy">{ROLLER_PRIVACY_NOTE}</p>}
      </div>
    </div>
  );
}

export default function RollerPage({ line, navigate, edit = null }) {
  const [start] = useState(() => startFor(line.id, edit));
  const sel = start?.selection;
  const shade = (pk, fam) => ({ family: pk?.family || fam || 'solar', pick: pk || null });
  // a link can ask for a fabric type (?fabric=blackout from every "blackout" link on the site): it wins over an older unfinished shade
  const [asked] = useState(() => (edit ? null : wantedFamily(FAMILY_ORDER)));
  useEffect(() => { forgetWantedFamily(); }, []);
  const [mode, setMode] = useState(sel?.mode || 'single');
  const [front, setFront] = useState(() => {
    const st = shade((sel?.mode === 'double-stack' ? pickByRole(sel, 'Front') : sel?.picks?.[0]), start?.ui?.frontFamily);
    return asked && st.family !== asked ? { family: asked, pick: st.pick ? pickInFamily('roller', asked, st.pick) : null } : st;
  });
  const [back, setBack] = useState(shade(sel?.mode === 'double-stack' ? pickByRole(sel, 'Back') : null, start?.ui?.backFamily));
  const [wrap, setWrap] = useState(sel?.cover || 'wrapped');
  const [bottomWrap, setBottomWrap] = useState(sel?.extras?.bottomWrap || 'wrapped');
  const double = mode === 'double-stack';
  const c = { mode, front: front.pick, back: back.pick, wrap, bottomWrap };

  // Switching fabric type: the shade moves to that type's nearest color, and comes back to the customer's own color if they return to a type
  // they had already picked from. A pick that doesn't belong to its shade's type (an old saved shade, a link) is moved the same way.
  const lastPick = useRef({});
  const setType = (setSt, role) => (f) => setSt((s) => {
    if (s.pick) lastPick.current[`${role || 'single'}|${s.family}`] = s.pick;
    const back = lastPick.current[`${role || 'single'}|${f}`];
    return { family: f, pick: back ? { ...back, role: role || null } : s.pick ? pickInFamily('roller', f, s.pick, role || null) : null };
  });
  const catalog = useLineCatalog('roller');
  useEffect(() => {
    if (catalog.status !== 'ready') return;
    const fix = (s) => { const sw = s.pick ? getSwatch(s.pick.swatchId, s.pick.fabricId) : null; return sw && sw.family && sw.family !== s.family ? { ...s, pick: pickInFamily('roller', s.family, s.pick) } : s; };
    setFront((s) => fix(s)); setBack((s) => fix(s));
  }, [catalog.status, front.family, back.family, front.pick?.swatchId, back.pick?.swatchId]);

  // Double-stack starts as the usual pair, two different fabrics: a light fabric in front (the color already chosen, if it isn't blackout) and a
  // blackout behind it, in the nearest color the blackout range has. Both can be changed; back to Single keeps the front shade.
  const chooseMode = (m) => {
    if (m === mode) return;
    setMode(m);
    if (m !== 'double-stack') { setFront((s) => ({ ...s, pick: s.pick ? { ...s.pick, role: null } : null })); return; }
    const like = (family, near, avoid) => likeSwatch('roller', family, near, avoid);
    const cur = front.pick ? getSwatch(front.pick.swatchId, front.pick.fabricId) : null;
    const frontFam = front.family === 'blackout' ? 'solar' : front.family;
    const f = cur && cur.family === frontFam ? cur : like(frontFam, cur?.colorFamily);
    const b = like('blackout', f?.colorFamily, cur?.id);
    setFront({ family: frontFam, pick: f ? makePick(f, 'Front shade') : null });
    setBack({ family: 'blackout', pick: b ? makePick(b, 'Back shade') : null });
  };

  const shadeBlock = (st, setSt, role) => (
    <>
      <FabricType label={role ? `${role} fabric type` : 'Fabric type'} value={st.family} onChange={setType(setSt, role)} />
      <ColorStep key={`${role}-${st.family}`} id={`c-${role || 'single'}`} lineKey="roller" family={st.family} role={role}
        value={st.pick} onChange={(pick) => setSt({ ...st, pick })} />
    </>
  );

  const leadSteps = [
    {
      title: 'One shade or two', done: true, summary: double ? 'Double-stack' : 'Single',
      node: (
        <>
          <Cards label="Single or double-stack" value={mode} onChange={chooseMode}
            options={line.modes.map((m) => ({ id: m, label: m === 'single' ? 'Single' : 'Double-stack', desc: ROLLER_MODE_INFO[m].desc, img: ROLLER_MODE_INFO[m].img }))} />
          {double && <p className="s2-step-hint s2-need">Two fabrics on one window: we've started you with a light fabric in front and a blackout behind it. Change either one below.</p>}
        </>
      ),
    },
    ...(double
      ? [
        { title: 'Front shade: fabric type and color', done: !!front.pick, summary: front.pick ? `${FAMILY_LABELS[front.family]} · ${front.pick.displayName}` : null, node: shadeBlock(front, setFront, 'Front shade') },
        { title: 'Back shade: fabric type and color', done: !!back.pick, summary: back.pick ? `${FAMILY_LABELS[back.family]} · ${back.pick.displayName}` : null, node: shadeBlock(back, setBack, 'Back shade') },
      ]
      : [{ title: 'Fabric type and color', done: !!front.pick, summary: front.pick ? `${FAMILY_LABELS[front.family]} · ${front.pick.displayName}` : null, hint: 'Pick a fabric type, then your color.', node: shadeBlock(front, setFront, null) }]),
  ];

  const tailSteps = [{
    title: 'Top cover', finish: true, summary: coverName(wrap), hint: 'The cassette is the cover over the top of the shade.',
    node: <TopCoverStep value={wrap} onChange={setWrap} />,
  }, ...(double ? [{
    title: 'Bottom rail', finish: true, summary: BOTTOM_WRAPS.find((b) => b.id === bottomWrap)?.label, hint: 'The bar along the bottom of each shade.',
    node: <Cards label="Bottom rail" min={220} value={bottomWrap} onChange={setBottomWrap} options={BOTTOM_WRAPS.map((b) => ({ id: b.id, label: b.label, desc: b.desc, picture: railPicture(b.id) }))} />,
  }] : [])];

  return (
    <LineShell line={line} navigate={navigate} edit={edit} start={start} ui={{ frontFamily: front.family, backFamily: back.family }} title={PAGE.roller.title} intro={PAGE.roller.intro}
      photos={PHOTOS.roller}
      photoNote="Photos show the style. Your color is shown in the swatch." 
      chip={front.pick}
      preview={{ kind: 'roller', picks: double ? [front.pick, back.pick] : [front.pick], families: double ? [front.family, back.family] : [front.family], roles: double ? ['Front shade', 'Back shade'] : null, double, cover: wrap, bottomWrap }}
      leadSteps={leadSteps} tailSteps={tailSteps} c={c}
      colorNeeds={double ? 'Pick a front and a back color' : 'Pick a color'}
      checks={double
        ? [{ label: 'Front shade color', done: !!front.pick }, { label: 'Back shade color', done: !!back.pick }]
        : [{ label: 'Color', done: !!front.pick }]} />
  );
}

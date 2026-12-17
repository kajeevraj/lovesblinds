import { useState } from 'react';
import { FAMILY_LABELS } from './lib/selection.js';
import { startFor } from './lib/drafts.js';
import { pickByRole } from './lib/lineSelection.js';
import { ROLLER_MODE_INFO, ROLLER_FAMILY_INFO, ROLLER_FAMILY_CARD, ROLLER_PRIVACY_NOTE } from './data/optionInfo.js';
import { Cards, ColorStep, TopCoverStep } from './components/s2.jsx';
import { BOTTOM_WRAPS } from './lib/choices.js';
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

// ?type=blackout (from a homepage tile, banner or search) opens the page with that fabric type already chosen
const wantedFamily = () => { const q = new URLSearchParams(window.location.search), t = q.get('fabric') || q.get('light') || q.get('type'); return ['solar', 'screen-view', 'blackout'].includes(t) ? t : null; };

export default function RollerPage({ line, navigate, edit = null }) {
  const [start] = useState(() => startFor(line.id, edit));
  const sel = start?.selection;
  const shade = (pk, fam) => ({ family: pk?.family || fam || 'solar', pick: pk || null });
  const [mode, setMode] = useState(sel?.mode || 'single');
  const [front, setFront] = useState(() => { const w = edit ? null : wantedFamily(); return w ? { family: w, pick: null } : shade((sel?.mode === 'double-stack' ? pickByRole(sel, 'Front') : sel?.picks?.[0]), start?.ui?.frontFamily); });
  const [back, setBack] = useState(shade(sel?.mode === 'double-stack' ? pickByRole(sel, 'Back') : null, start?.ui?.backFamily));
  const [wrap, setWrap] = useState(sel?.cover || 'wrapped');
  const [bottomWrap, setBottomWrap] = useState(sel?.extras?.bottomWrap || 'wrapped');
  const double = mode === 'double-stack';
  const c = { mode, front: front.pick, back: back.pick, wrap, bottomWrap };

  const shadeBlock = (st, setSt, role) => (
    <>
      <FabricType label={role ? `${role} fabric type` : 'Fabric type'} value={st.family} onChange={(f) => setSt({ family: f, pick: null })} />
      <ColorStep key={`${role}-${st.family}`} id={`c-${role || 'single'}`} lineKey="roller" family={st.family} role={role}
        value={st.pick} onChange={(pick) => setSt({ ...st, pick })} />
    </>
  );

  const leadSteps = [
    {
      title: 'One shade or two',
      node: (
        <>
          <Cards label="Single or double-stack" value={mode} onChange={(m) => { setMode(m); setFront((s) => ({ ...s, pick: null })); setBack((s) => ({ ...s, pick: null })); }}
            options={line.modes.map((m) => ({ id: m, label: m === 'single' ? 'Single' : 'Double-stack', desc: ROLLER_MODE_INFO[m].desc, img: ROLLER_MODE_INFO[m].img }))} />
          {double && <p className="s2-step-hint s2-need">Double-stack needs two colors, one for the front shade and one for the back. Your price appears once both are chosen.</p>}
        </>
      ),
    },
    ...(double
      ? [
        { title: 'Front shade: fabric type and color', node: shadeBlock(front, setFront, 'Front shade') },
        { title: 'Back shade: fabric type and color', node: shadeBlock(back, setBack, 'Back shade') },
      ]
      : [{ title: 'Fabric type and color', hint: 'Pick a fabric type, then your color.', node: shadeBlock(front, setFront, null) }]),
  ];

  const tailSteps = [{
    title: 'Top cover', hint: 'The cassette is the cover over the top of the shade.',
    node: <TopCoverStep value={wrap} onChange={setWrap} />,
  }, ...(double ? [{
    title: 'Bottom rail', hint: 'The bar along the bottom of each shade.',
    node: <Cards label="Bottom rail" min={220} value={bottomWrap} onChange={setBottomWrap} options={BOTTOM_WRAPS.map((b) => ({ id: b.id, label: b.label, desc: b.desc }))} />,
  }] : [])];

  return (
    <LineShell line={line} navigate={navigate} edit={edit} start={start} ui={{ frontFamily: front.family, backFamily: back.family }} title={PAGE.roller.title} intro={PAGE.roller.intro}
      photos={PHOTOS.roller}
      photoNote="Photos show the style. Your color is shown in the swatch." 
      chip={front.pick}
      preview={{ kind: 'roller', picks: double ? [front.pick, back.pick] : [front.pick], double, cover: wrap, bottomWrap }}
      leadSteps={leadSteps} tailSteps={tailSteps} c={c}
      colorNeeds={double ? 'Pick a front and a back color' : 'Pick a color'}
      checks={double
        ? [{ label: 'Front shade color', done: !!front.pick }, { label: 'Back shade color', done: !!back.pick }]
        : [{ label: 'Color', done: !!front.pick }]} />
  );
}

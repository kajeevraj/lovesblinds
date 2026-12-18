// Small line drawings for the builder's option cards (one look for every option, like the mount and rail pictures): how it moves, what powers
// it, how you control it, which side, the lining and the fabric type. optionIcon(group, id) gives the drawing, or null when there is none.
const INK = '#5E554B', CLOTH = '#CDBFA6', BRASS = '#7A5C2E', PALE = '#F4F1EA', SUN = '#E3B65C';

// a little window with a shade in it; `side` puts the operating end on the left or right
function Shade({ cloth = CLOTH, drop = 24, children }) {
  return (
    <svg className="s2-opticon" width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <rect x="9" y="6" width="34" height="44" rx="1.5" stroke={INK} strokeWidth="2.4" fill={PALE} />
      <rect x="12" y="10" width="28" height={drop} fill={cloth} />
      <rect x="11" y="8" width="30" height="4" rx="1" fill={BRASS} />
      <rect x="12" y={10 + drop - 1} width="28" height="2.6" rx="1" fill={INK} />
      {children}
    </svg>
  );
}
const Arrows = ({ x = 49 }) => <path d={`M${x} 16l-3.2 4h6.4zM${x} 40l-3.2-4h6.4zM${x} 21v14`} fill={INK} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />;
const Hand = () => <path d="M24 37.5c0-1.4 1-2.3 2.2-2.3s2.2.9 2.2 2.3v1.8h2.6c1.6 0 2.8 1.2 2.8 2.8V47H23.4l-2.3-3.6c-.6-1 .2-2.2 1.4-2l1.5.3z" fill="#fff" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />;
const Remote = ({ x = 45, y = 27, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="0" y="0" width="9" height="19" rx="3" fill="#fff" stroke={INK} strokeWidth="1.4" />
    <circle cx="4.5" cy="5.5" r="1.6" fill={BRASS} /><path d="M2.6 10.5h3.8M2.6 13.5h3.8" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
  </g>
);
const Waves = ({ x, y }) => <path d={`M${x} ${y}a4 4 0 0 1 4 -4M${x - 2.5} ${y}a6.5 6.5 0 0 1 6.5 -6.5`} stroke={BRASS} strokeWidth="1.4" strokeLinecap="round" />;
const Chain = ({ x = 38, loose = false, color = INK }) => (
  <g stroke={color} strokeWidth={loose ? 1.6 : 2} strokeLinecap="round" fill="none">
    <path d={`M${x} 12v30a2.5 2.5 0 0 0 5 0V12`} strokeDasharray={loose ? undefined : '0.1 3'} />
  </g>
);

// three little panels: a phone, a speaker that answers to voice, a hub
const Phone = ({ x, y }) => <g transform={`translate(${x} ${y})`}><rect width="12" height="21" rx="2.5" fill="#fff" stroke={INK} strokeWidth="1.4" /><rect x="2.2" y="3" width="7.6" height="12" rx="1" fill={CLOTH} /><circle cx="6" cy="18" r="1" fill={INK} /></g>;
const Speaker = ({ x, y }) => <g transform={`translate(${x} ${y})`}><rect width="12" height="16" rx="6" fill="#fff" stroke={INK} strokeWidth="1.4" /><path d="M3.5 4.5h5" stroke={BRASS} strokeWidth="1.4" strokeLinecap="round" /></g>;
const Hub = ({ x, y }) => <g transform={`translate(${x} ${y})`}><rect width="15" height="10" rx="3" fill="#fff" stroke={INK} strokeWidth="1.4" /><circle cx="7.5" cy="5" r="1.6" fill={BRASS} /></g>;
const Frame = ({ children }) => <svg className="s2-opticon" width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">{children}</svg>;

// a pane of fabric in front of the sun, letting through as much light as it does (0 none, 1 a lot)
function Light({ pass, cloth, mesh = false, view = false, see = 0.55 }) {
  const rays = [[14, 44], [22, 47], [30, 48], [38, 47], [46, 44]];
  return (
    <Frame>
      <circle cx="28" cy="8" r="5" fill={SUN} />
      <path d="M28 0v1.5M20 4l1.2 1M36 4l-1.2 1" stroke={SUN} strokeWidth="1.4" strokeLinecap="round" />
      {view && <path d="M14 34c3-6 6-9 8-9s3 4 6 4 5-6 9-6 4 5 5 11z" fill="#B9C4A8" />}
      <rect x="10" y="16" width="36" height="22" rx="1.5" fill={cloth} opacity={view ? see : 1} stroke={INK} strokeWidth="1.6" />
      {mesh && <path d="M10 21h36M10 26h36M10 31h36M10 36h36M16 16v22M22 16v22M28 16v22M34 16v22M40 16v22" stroke="#fff" strokeWidth=".6" opacity=".6" />}
      {pass > 0 && rays.map(([x, y], i) => <path key={i} d={`M${x} 40L${x + (x - 28) * 0.12} ${y + 4}`} stroke={SUN} strokeWidth="2" strokeLinecap="round" opacity={0.25 + pass * 0.75} />)}
    </Frame>
  );
}

const ICONS = {
  control: {
    'zero-gravity': () => <Shade><Hand /><Arrows /></Shade>,
    cordless: () => <Shade><Hand /><Arrows /></Shade>,
    motorized: () => <Shade><Remote /><Waves x={45} y={23} /></Shade>,
    remote: () => <Shade><Remote /><Waves x={45} y={23} /></Shade>,
    motor: () => <Shade><Remote /><Waves x={45} y={23} /></Shade>,
    matter: () => <Shade><Remote /><Waves x={45} y={23} /></Shade>,
    'two-in-one': () => <Shade drop={20}><Hand /><Remote x={45} y={30} s={0.85} /><Waves x={46} y={26} /></Shade>,
    hybrid: () => <Shade drop={20}><Hand /><Remote x={45} y={30} s={0.85} /><Waves x={46} y={26} /></Shade>,
    chain: () => <Shade><Chain x={35} /></Shade>,
    wand: () => <Shade><path d="M37 12v28" stroke={INK} strokeWidth="2.6" strokeLinecap="round" /></Shade>,
  },
  cord: {
    chain: () => <Shade><Chain x={35} /></Shade>,
    'cord-loop': () => <Shade><Chain x={35} loose /></Shade>,
  },
  power: {
    battery: () => <Frame><rect x="12" y="17" width="30" height="20" rx="3.5" fill="#fff" stroke={INK} strokeWidth="2" /><rect x="42" y="23" width="4" height="8" rx="1.2" fill={INK} /><rect x="15.5" y="20.5" width="17" height="13" rx="1.5" fill={BRASS} opacity=".85" /></Frame>,
    wired: () => <Frame><rect x="17" y="14" width="22" height="17" rx="4" fill="#fff" stroke={INK} strokeWidth="2" /><path d="M23 14V7M33 14V7" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /><path d="M28 31v6c0 5 4 8 9 8h8" stroke={BRASS} strokeWidth="2.4" strokeLinecap="round" /></Frame>,
  },
  solar: {
    none: () => <Frame><rect x="12" y="19" width="30" height="18" rx="3.5" fill="#fff" stroke={INK} strokeWidth="2" /><rect x="42" y="24" width="4" height="8" rx="1.2" fill={INK} /><path d="M27 22.5l-4 6h5l-3 5.5" stroke={BRASS} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></Frame>,
    solar: () => <Frame><circle cx="42" cy="12" r="5" fill={SUN} /><path d="M10 26h28l-4 18H6z" fill="#5B6878" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" /><path d="M9 32h27M7.6 38h27M19.5 26l-4 18M29 26l-4 18" stroke="#AEB9C6" strokeWidth="1" /></Frame>,
  },
  motorControl: {
    'remote-only': () => <Frame><Remote x={21} y={13} s={1.4} /></Frame>,
    'app-remote': () => <Frame><Phone x={11} y={15} /><Remote x={31} y={13} s={1.2} /></Frame>,
    zigbee: () => <Frame><Phone x={3} y={17} /><Speaker x={19} y={21} /><Waves x={34} y={21} /><Hub x={37} y={27} /></Frame>,
    matter: () => <Frame><Phone x={6} y={17} /><Speaker x={23} y={21} /><Waves x={38} y={21} /><Remote x={41} y={21} s={0.75} /></Frame>,
  },
  side: {
    left: () => <Shade><Chain x={13} /></Shade>,
    right: () => <Shade><Chain x={35} /></Shade>,
  },
  light: {
    blackout: () => <Light pass={0} cloth="#4A443D" />,
    'light-filtering': () => <Light pass={0.6} cloth="#E6DCCB" />,
    none: () => <Light pass={0.85} cloth="#EFE8DC" />,
    solar: () => <Light pass={0.4} cloth="#B8B2A6" mesh view see={0.8} />,
    'screen-view': () => <Light pass={0.7} cloth="#C9C3B8" mesh view see={0.4} />,
  },
};

// the card groups of the builder, by their label, and which set of drawings they use
const GROUP = { Control: 'control', 'Chain or cord loop': 'cord', Power: 'power', 'Solar panel': 'solar', 'Motor control': 'motorControl', Side: 'side', Lining: 'light', 'Light filtering or blackout': 'light' };
export function optionIcon(group, id) {
  const set = ICONS[GROUP[group] || group] || (/fabric type$/i.test(group) ? ICONS.light : null);
  const draw = set?.[id];
  return draw ? draw() : null;
}

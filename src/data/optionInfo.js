// One-line plain explanations and picture keys for every option card.
// Picture keys point into public/explainers/ (see src/data/explainers.json). Drop a photo with the same
// name next to an svg and it wins, with no code change.

export const CONTROL_COPY = {
  chain: "Pull the beaded chain loop to raise and lower.",
  cordless: "Grab the bottom rail and move it to any height. Let go and it stays right there.",       // saved orders only: Cordless is Zero gravity now
  "zero-gravity": "Grab the bottom rail and move it to any height. Let go and it stays right there. A center handle is included.",
  motorized: "Raise and lower with a remote or your phone, no pulling.",
  "two-in-one": "Use the remote, or just move the shade by hand. It stays wherever you leave it.",
  "pull-rod": "Draw the curtain open and closed with a rod. Left or right stack only.",
  freestop: "Grab the bottom rail and move it to any height. Let go and it stays right there.",
  remote: "Raise and lower with a remote, no pulling.",
  matter: "Smart-home motor, works with Alexa, Google and Apple Home.",
  motor: "Motor with remote, connects to a smart hub.",
  remote_wand: "A detachable rotating wand tilts and raises the shade.",
  manual: "Slide the curtain by hand along the track.",
};

// The motor choices, in plain words
export const POWER_COPY = {
  battery: "Rechargeable, about every 6 months.",
  wired: "Plugs in, so it never needs charging.",
};
export const SOLAR_COPY = "Add a small solar panel on the window and the battery never needs charging.";
export const MOTOR_CONTROL_COPY = {
  "app-remote": "Bluetooth motor. Use the Smart Life app on your phone or the included remote.",
  "remote-only": "A radio-remote motor. Works with the included remote.",
  zigbee: "Control by app, voice and remote. Needs a Zigbee hub. Add one in your cart for {hub} if you don't have one.",
  matter: "Control by app, voice and remote. Works with Alexa, Google Home and Apple Home. No hub needed, but you need a smart speaker or device that supports Matter.",
};
export const SIDE_NOTE_BATTERY = "The motor sits on this side, and so does the charging port. Pick the side closest to an outlet.";
export const SIDE_NOTE_WIRED = "The motor and its power cord sit on this side.";
export const SIDE_NOTE_TWO_IN_ONE = "The 2 in 1 motor goes on the right side only.";

// Controls with a picture: [line][mechanism id] -> explainer key
export const CONTROL_IMG = {
// (Chain has no picture on purpose: it stays available, but plain)
  roller: { "zero-gravity": "control/zero-gravity", motorized: "control/roller-motorized" },
  zebra:  { "zero-gravity": "control/zero-gravity", motorized: "control/zebra-motorized" },
  roman:  { "zero-gravity": "control/zero-gravity", motorized: "control/roman-motorized" },
};

export const MOUNT_INFO = {
  inside: { desc: "Sits inside the window frame for a clean, recessed look.", img: "mount/inside" },
  outside: { desc: "Mounted over the trim and frame, for better light control.", img: "mount/outside" },
};

export const ROLLER_MODE_INFO = {
  single: { desc: "One shade with one fabric.", img: "roller/single" },
  "double-stack": { desc: "Pairs two fabrics on one window and lets you pull each one down on its own.", img: "roller/double-stack" },
};

export const CELLULAR_TYPE_INFO = {
  standard: { desc: "Raises from the bottom, like a standard shade.", img: "cellular-types/cellular-standard" },
  "top-down-bottom-up": { desc: "Lower it from the top or raise it from the bottom to let light in where you want it.", img: "cellular-types/cellular-top-down-bottom-up" },
  "day-night": { desc: "Two fabrics in one shade: light-filtering by day, blackout by night.", img: "cellular-types/cellular-day-night" },
};

export const ROMAN_STYLE_INFO = {
  relax: { desc: "A soft, relaxed look with gentle folds at the bottom.", img: "roman-styles/relax" },
  flat: { desc: "A smooth, flat face that folds up neatly as it raises.", img: "roman-styles/flat" },
  "plain-fold": { desc: "Even, tailored folds that stack up as it raises.", img: "roman-styles/plain-fold" },
  ribble: { desc: "A defined, banded look with evenly spaced folds.", img: "roman-styles/ribble" },
  hobble: { desc: "Layered folds that stay visible even when the shade is lowered.", img: "roman-styles/hobble" },
};

// Roman type (Tailored or Standard), shown as the first step on the Roman page.
export const ROMAN_TYPE_INFO = {
  tailored: { label: "Tailored Roman", desc: "Our full designer range. Pick any of five fold styles (Relax, Flat, Plain fold, Ribble, Hobble) and, where the fabric offers it, blackout or light-filtering lining. Up to 96 in wide and 118 in tall." },
  standard: { label: "Standard Roman", desc: "A simpler classic: one clean flat fold, with the lining already part of the fabric (blackout or light filtering, set by the color you pick). Up to 94 in wide and 94.5 in tall." },
};
export const ROMAN_TYPE_NOTE = "Both are made to your size and work with the same controls. Tailored gives you more styles and fabrics; Standard keeps it simple. Your price updates as you choose.";

export const LINING_INFO = {
  blackout: "Backed to block light.",
  "light-filtering": "Backed to soften daylight.",
  none: "The fabric on its own.",
};

export const PLEAT_INFO = {
  "French Pleat 2": { desc: "A gathered pleat with two folds at the top.", img: "drapery-pleats/french-pleat-2" },
  "French Pleat 3": { desc: "A gathered pleat with three folds at the top.", img: "drapery-pleats/french-pleat-3" },
  "Euro Pleat 2": { desc: "A tailored pleat with two folds, sewn in at the top.", img: "drapery-pleats/euro-pleat-2" },
  "Euro Pleat 3": { desc: "A tailored pleat with three folds, sewn in at the top.", img: "drapery-pleats/euro-pleat-3" },
  "Pinch Pleat 1": { desc: "A single pinched pleat at the top of each fold.", img: "drapery-pleats/pinch-pleat-1" },
  "Inverted Pleat": { desc: "Folds turned inward for a clean, flat front.", img: "drapery-pleats/inverted-pleat" },
  Goblet: { desc: "Cup-shaped pleats at the top, like a goblet.", img: "drapery-pleats/goblet" },
  "Ripple Fold": { desc: "Continuous, even waves from end to end.", img: "drapery-pleats/ripple-fold" },
};

// Dream Curtains styles in plain words. The supplier calls them Style A and Style B (A: heavier 85 g fabric, B: lighter 65 g fabric).
// No measurements are shown to customers: the supplier's widths are the strip laid flat before folding, not what hangs in the window.
export const DREAM_STYLE_INFO = {
  A: { name: "Classic", desc: "Fuller vanes in a heavier fabric." },
  B: { name: "Slim", desc: "Slimmer vanes in a lighter, airier fabric." },
};

// Shown under the Roller fabric-family buttons, for the family that is selected.
export const ROLLER_FAMILY_INFO = {
  solar: "A soft fabric that filters sunlight and cuts glare, with a softened view of the outside. Good for living rooms and bedrooms where you want gentle light and some daytime privacy.",
  "screen-view": "A tighter, tougher screen weave (as little as 3% openness) that blocks glare and heat while keeping a clear view outside. Good for rooms with a view, offices, TV rooms and patios (can be used indoors or outdoors).",
  blackout: "A solid fabric that stops light coming through. Good for bedrooms, nurseries and media rooms.",
};

// The three Roller fabric types as the Stage 2 page shows them: a short tag under the name, and the photo that goes with each.
export const ROLLER_FAMILY_CARD = {
  solar: { tag: "Softens sun and glare", photo: "solar", alt: "Light grey solar roller shades in a home office" },
  "screen-view": { tag: "Clear view, less heat", photo: "screen-view", alt: "Grey screen view roller shade with the garden visible through it" },
  blackout: { tag: "Darkest option", photo: "blackout", alt: "Charcoal blackout roller shade in a bedroom" },
};
export const ROLLER_PRIVACY_NOTE = "With Solar or screen view, people can see in at night when your lights are on. For nighttime privacy, choose Blackout.";

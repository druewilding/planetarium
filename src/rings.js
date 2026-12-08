// Saturn's and Uranus's rings, close up: how thick they are at each distance from the
// planet's middle, what's there (Saturn's C, B and A rings, the Cassini Division, the Encke
// and Keeler gaps, the F ring; Uranus's ten narrow rings, from ring 6 out to the epsilon
// ring), and what they do to the sunlight: the shadow they cast, on the planet's clouds,
// on its moons and on you.
//
// How thick Saturn's are is from the Cassini spacecraft's radio occultation profile (see
// tools/fetch-saturn-rings.mjs and data/saturn-rings.json): their normal optical depth,
// τ, every 10 km. Uranus's are built here from a table of each ring's radius, width and
// optical depth (see URANUS_RINGS), every kilometre. Looking straight through them, a share e^−τ of the light gets
// through; slantwise, at μ (the sine of how high the line of sight is over them), e^−τ/μ.
// The same sums are in GLSL in scene/rings.js: change both together.

/** Where the main rings start and end (km from Saturn's middle): the C ring's inner edge, and the F ring. */
export const RINGS_INNER_KM = 74490;
export const RINGS_OUTER_KM = 140400;

/**
 * The rings, from the inside out (km from Saturn's middle), for naming what's where and
 * how bright what's there is: `look`, the colour of a thick slab of it, lit square on
 * from the Sun's side and seen from there too, as bright beside Saturn's clouds as
 * Cassini's pictures show it (as a share of what a white surface would send back,
 * scaled as the clouds' map is). The C ring and the Cassini Division are dark grey,
 * their bits of ice dirtier; the B and A rings brighter, and a little pink.
 */
export const RING_PARTS = [
  {
    id: "c",
    name: "C ring",
    from: 74490,
    to: 91980,
    look: [0.15, 0.155, 0.165],
    note: "The innermost of the main rings, faint and grey: thin enough to see the stars through, its ice dirtier than the rest. It’s also called the Crêpe ring, for its look in a telescope, like dark gauze in front of Saturn.",
  },
  {
    id: "b",
    name: "B ring",
    from: 91980,
    to: 117580,
    look: [0.55, 0.5, 0.43],
    note: "The broadest, brightest and thickest of the rings, 25,500 km wide but mostly only a few metres thick: countless lumps of nearly pure water ice, from grains to houses in size, each going round Saturn on its own. In much of it they’re packed so close that hardly any light gets through. Dark smudges called spokes sometimes drift across it, as fine dust, charged up, is lifted off it.",
  },
  {
    id: "cassini",
    name: "Cassini Division",
    from: 117580,
    to: 122050,
    look: [0.18, 0.185, 0.19],
    note: "A gap 4,500 km wide between the B and A rings, found by Giovanni Cassini in 1675. It isn’t empty, just much thinner, with a few narrow ringlets in it. The moon Mimas keeps it clear: anything at the B ring’s outer edge goes round exactly twice for each time Mimas does, and its regular tugs add up.",
  },
  {
    id: "a",
    name: "A ring",
    from: 122050,
    to: 136770,
    look: [0.43, 0.4, 0.36],
    note: "The outer of the bright rings, rippled all over by the pull of Saturn’s moons. It has two gaps of its own, the Encke gap, kept clear by the little moon Pan, and the narrow Keeler gap, by Daphnis, whose pull raises waves along its edges, the height of mountains.",
  },
  {
    id: "f",
    name: "F ring",
    from: 139900,
    to: RINGS_OUTER_KM,
    look: [0.45, 0.45, 0.45],
    note: "A narrow, knotted strand of icy dust, just outside the A ring, between two little moons, Prometheus and Pandora, that help keep it in place. Prometheus, on the inside, pulls a streamer out of it every time it passes, every 15 hours.",
  },
];

// Uranus's rings, from the inside out: each one's distance from Uranus's middle (km, its
// semi-major axis), its width (km, on average round it: most are a little oval, and
// narrower on one side than the other) and its normal optical depth τ (in the middle of
// what's measured), from Voyager 2's and the Earth's occultations (French and others,
// 1991; Esposito and others, 1991), as the Planetary Rings Node lists them. They're dark,
// as dark as charcoal: a thick slab of them sends back about a twentieth of the light.
// (The two faint outer rings, ν and μ, found by Hubble, are dust far too thin to see
// lit from the Sun's side, τ about a hundred-thousandth: left out.)
const URANUS_DARK = [0.045, 0.045, 0.047];
export const URANUS_RINGS = [
  {
    id: "zeta",
    name: "Zeta ring",
    km: 39600,
    width: 3500,
    tau: 0.0005,
    look: [0.03, 0.03, 0.03],
    note: "A faint, wide sheet of dust, the innermost ring, reaching in towards Uranus’s clouds.",
  },
  {
    id: "6",
    name: "Ring 6",
    km: 41837,
    width: 1.9,
    tau: 0.25,
    note: "The innermost of the narrow rings, under 2 km wide: one of three found in 1977, as a star blinked out behind them.",
  },
  { id: "5", name: "Ring 5", km: 42234, width: 3.4, tau: 0.55, note: "A narrow ring of dark rubble, 2 to 5 km wide." },
  { id: "4", name: "Ring 4", km: 42570, width: 3.4, tau: 0.3, note: "A narrow ring of dark rubble, 2 to 4 km wide." },
  {
    id: "alpha",
    name: "Alpha ring",
    km: 44718,
    width: 7.4,
    tau: 0.35,
    note: "One of the brighter rings, 5 to 10 km wide, wider on one side of Uranus than the other.",
  },
  {
    id: "beta",
    name: "Beta ring",
    km: 45661,
    width: 8.8,
    tau: 0.2,
    note: "A narrow ring 6 to 11 km wide, as oval as the alpha ring.",
  },
  {
    id: "eta",
    name: "Eta ring",
    km: 47175,
    width: 2,
    tau: 0.2,
    note: "A narrow ring 2 km wide, with a faint sheet of dust 55 km wide spread out beyond it.",
  },
  {
    id: "gamma",
    name: "Gamma ring",
    km: 47627,
    width: 4,
    tau: 0.8,
    note: "A narrow ring, 4 km wide, packed so close that little light gets through.",
  },
  {
    id: "delta",
    name: "Delta ring",
    km: 48300,
    width: 5,
    tau: 0.45,
    note: "A narrow ring 4 to 6 km wide, with a faint band of dust on its inside, kept in its place by the little moon Cordelia.",
  },
  {
    id: "lambda",
    name: "Lambda ring",
    km: 50023,
    width: 1.5,
    tau: 0.15,
    note: "A faint, narrow ring of dust and rubble found by Voyager 2 in 1986, between the delta and epsilon rings.",
  },
  {
    id: "epsilon",
    name: "Epsilon ring",
    km: 51149,
    width: 58,
    tau: 1,
    note: "The brightest and widest of Uranus’s rings, 20 km wide on one side and 96 on the other, of lumps of ice from a few centimetres to metres across, darkened to charcoal. Two little moons, Cordelia inside it and Ophelia outside, keep it narrow.",
  },
];
// (Uranus's eta ring's outer sheet of dust, 55 km wide, τ about 0.002: dusty grey, as the zeta ring.)
const URANUS_ETA_DUST = { from: 47176, to: 47231, tau: 0.002, look: [0.03, 0.03, 0.03] };

// Each ringed planet's rings: where they start and end (km from its middle); what's where,
// for naming and colouring them (see ringPartAt, ringLook), each part with a `phrase` for
// running text ("the B ring", "ring 6"); and whether their shadow can reach its moons now
// and then (`shadowOnMoons`). Saturn's can, near its equinoxes, on the moons whose orbits are
// tipped to them. Uranus's moons go round far outside its rings, in their plane: only
// Miranda's tipped orbit could take it into their shadow, and only within a year or so of
// an equinox, the next around 2050. (It's still worked out: see setRingsOf in satellites.js.)
const URANUS_PARTS = [
  ...URANUS_RINGS.map((r) => ({
    id: r.id,
    name: r.name,
    phrase: /^\d/.test(r.id) ? `ring ${r.id}` : `the ${r.name.toLowerCase()}`,
    from: r.km - Math.max(r.width, 2) / 2,
    to: r.km + Math.max(r.width, 2) / 2,
    look: r.look ?? URANUS_DARK,
    note: r.note,
  })),
  {
    id: "eta-dust",
    name: "Eta ring’s dust",
    phrase: "the eta ring’s dust",
    from: URANUS_ETA_DUST.from,
    to: URANUS_ETA_DUST.to,
    look: URANUS_ETA_DUST.look,
    note: "A faint sheet of dust 55 km wide, spread out beyond the eta ring.",
  },
].sort((a, b) => a.from - b.from);
export const RING_SYSTEMS = {
  Saturn: {
    inner: RINGS_INNER_KM,
    outer: RINGS_OUTER_KM,
    parts: RING_PARTS.map((p) => ({ ...p, phrase: `the ${p.name}` })),
    shadowOnMoons: true,
  },
  Uranus: {
    inner: URANUS_RINGS[0].km - URANUS_RINGS[0].width / 2,
    outer: 51200,
    parts: URANUS_PARTS,
    shadowOnMoons: false,
  },
};

/** The part of a planet's rings at `rKm` from its middle (one of its parts), or null in a gap. */
export const ringPartAt = (rKm, planet = "Saturn") =>
  RING_SYSTEMS[planet].parts.find((p) => rKm >= p.from && rKm < p.to) ?? null;

/** What's there, `rKm` from the planet's middle: the colour of a thick slab of it (see RING_PARTS), blending at the edges. */
export function ringLook(rKm, planet = "Saturn") {
  const parts = RING_SYSTEMS[planet].parts;
  // (km: they blend into each other over this much: Uranus's are only a few km wide.)
  const edge = planet === "Saturn" ? 300 : 1;
  const weights = parts.map((p) => {
    const inside = Math.min(rKm - p.from, p.to - rKm) / edge;
    return Math.max(0, Math.min(1, 0.5 + inside));
  });
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return [0, 0, 0];
  return [0, 1, 2].map((c) => parts.reduce((sum, p, i) => sum + p.look[c] * weights[i], 0) / total);
}

/**
 * Saturn's profile, from data/saturn-rings.json: { planet, fromKm, stepKm, tau (τ for each
 * step out), innerKm, outerKm (where the light can be dimmed by them: see ringCrossing) }.
 */
export function ringProfile(json) {
  return {
    planet: "Saturn",
    fromKm: json.fromKm,
    stepKm: json.stepKm,
    tau: Float32Array.from(json.tauThousandths, (t) => t / 1000),
    innerKm: RINGS_INNER_KM - 1000,
    outerKm: RINGS_OUTER_KM,
  };
}

/**
 * Uranus's profile, as ringProfile's, built from URANUS_RINGS, a kilometre a step. A ring
 * narrower than a step, or across the edge of one, darkens it by the share of it it covers:
 * how much light gets through the step, on average, is what gets through the ring there.
 */
export function uranusRingProfile() {
  const stepKm = 1;
  const { inner, outer } = RING_SYSTEMS.Uranus;
  const fromKm = Math.floor(inner) - 10;
  const n = Math.ceil(outer + 10 - fromKm);
  const clear = new Float64Array(n).fill(1);
  const lay = (from, to, tau) => {
    for (let i = Math.max(0, Math.floor(from - fromKm)); i < Math.min(n, Math.ceil(to - fromKm)); i++) {
      const a = fromKm + i;
      const share = Math.max(0, Math.min(a + 1, to) - Math.max(a, from));
      clear[i] *= 1 - share * (1 - Math.exp(-tau));
    }
  };
  for (const r of URANUS_RINGS) lay(r.km - r.width / 2, r.km + r.width / 2, r.tau);
  lay(URANUS_ETA_DUST.from, URANUS_ETA_DUST.to, URANUS_ETA_DUST.tau);
  return {
    planet: "Uranus",
    fromKm,
    stepKm,
    tau: Float32Array.from(clear, (c) => -Math.log(c)),
    innerKm: inner,
    outerKm: outer,
  };
}

/**
 * The rings' optical depth `rKm` from the planet's middle, from `profile` (see ringProfile):
 * straight between its samples (each is the middle of its step), 0 off its ends.
 */
export function ringTau(profile, rKm) {
  const { fromKm, stepKm, tau } = profile;
  const u = (rKm - fromKm) / stepKm - 0.5;
  if (u < -0.5 || u > tau.length - 0.5) return 0;
  const i = Math.max(0, Math.min(tau.length - 1, Math.floor(u)));
  const j = Math.min(tau.length - 1, i + 1);
  const k = Math.max(0, Math.min(1, u - i));
  return tau[i] + (tau[j] - tau[i]) * k;
}

/**
 * For the shader (scene/rings.js), running sums along the profile, so a pixel spanning
 * any stretch of it can take the stretch's average with two lookups: for each step's
 * start (n + 1 of them), four numbers: the sum so far of 1 − e^−τ (how much of the light
 * it stops), and of the colour of what's there (see ringLook) times that, each step
 * counting 1. (Of what it stops, not what it lets through: across a clear gap the sums
 * stay the same, so the gap comes out exactly clear, with nothing for rounding to speckle.
 * Summing what gets through, they'd pass 8,192 across Uranus's 13,000 steps, where a
 * float is good only to a thousandth.)
 */
export function ringSums(profile) {
  const { fromKm, stepKm, tau, planet = "Saturn" } = profile;
  const out = new Float32Array((tau.length + 1) * 4);
  const sum = [0, 0, 0, 0];
  for (let i = 0; i < tau.length; i++) {
    const clear = Math.exp(-tau[i]);
    const look = ringLook(fromKm + (i + 0.5) * stepKm, planet);
    sum[0] += 1 - clear;
    for (let c = 0; c < 3; c++) sum[c + 1] += look[c] * (1 - clear);
    out.set(sum, (i + 1) * 4);
  }
  return out;
}

/**
 * Where a point's line to the Sun crosses the rings, if it does: { rKm (how far out from
 * the planet's middle), through (how much of the light gets through, 0…1) }, or null. `p`
 * is the point from the planet's middle (km), `toSun` a unit vector towards the Sun, and
 * `pole` its north pole (a unit vector), all in the same frame. It crosses them
 * once, if it heads towards the side of them it's not on.
 */
export function ringCrossing(profile, p, toSun, pole = { x: 0, y: 0, z: 1 }) {
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const pz = dot(p, pole);
  const sz = dot(toSun, pole);
  if (!profile || Math.abs(sz) < 1e-9) return null;
  const t = -pz / sz;
  if (t <= 0) return null;
  // (Where it crosses them: in their plane, so its distance from the middle is how far out.)
  const rKm = Math.hypot(p.x + t * toSun.x, p.y + t * toSun.y, p.z + t * toSun.z);
  if (rKm < profile.innerKm || rKm > profile.outerKm) return null;
  // (Never quite 0, so the moons' share of the Sun can still be told from the rings': with
  // the Sun nearly edge-on to the B ring, e^−τ/μ underflows.)
  return { rKm, through: Math.max(1e-30, Math.exp(-ringTau(profile, rKm) / Math.abs(sz))) };
}

/** How much of the Sun's light gets through the rings to a point (0…1): see ringCrossing. */
export const sunThroughRings = (profile, p, toSun, pole) => ringCrossing(profile, p, toSun, pole)?.through ?? 1;

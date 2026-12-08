// Saturn's rings, close up: how thick they are at each distance from Saturn's middle,
// what's there (the C, B and A rings, the Cassini Division, the Encke and Keeler gaps,
// the F ring), and what they do to the sunlight: the shadow they cast, on Saturn's
// clouds and on you.
//
// How thick they are is from the Cassini spacecraft's radio occultation profile (see
// tools/fetch-saturn-rings.mjs and data/saturn-rings.json): their normal optical depth,
// τ, every 10 km. Looking straight through them, a share e^−τ of the light gets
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

/** The part of the rings at `rKm` from Saturn's middle (one of RING_PARTS), or null in a gap. */
export const ringPartAt = (rKm) => RING_PARTS.find((p) => rKm >= p.from && rKm < p.to) ?? null;

/** What's there, `rKm` from Saturn's middle: the colour of a thick slab of it (see RING_PARTS), blending at the edges. */
export function ringLook(rKm) {
  const edge = 300; // (km: they blend into each other over this much)
  const weights = RING_PARTS.map((p) => {
    const inside = Math.min(rKm - p.from, p.to - rKm) / edge;
    return Math.max(0, Math.min(1, 0.5 + inside));
  });
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return [0, 0, 0];
  return [0, 1, 2].map((c) => RING_PARTS.reduce((sum, p, i) => sum + p.look[c] * weights[i], 0) / total);
}

/** The profile from data/saturn-rings.json: { fromKm, stepKm, tau } (τ for each step out). */
export function ringProfile(json) {
  return { fromKm: json.fromKm, stepKm: json.stepKm, tau: Float32Array.from(json.tauThousandths, (t) => t / 1000) };
}

/**
 * The rings' optical depth `rKm` from Saturn's middle, from `profile` (see ringProfile):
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
 * start (n + 1 of them), four numbers: the sum so far of e^−τ (how much light gets
 * straight through), and of the colour of what's there (see ringLook) times 1 − e^−τ
 * (how much of it there is), each step counting 1.
 */
export function ringSums(profile) {
  const { fromKm, stepKm, tau } = profile;
  const out = new Float32Array((tau.length + 1) * 4);
  const sum = [0, 0, 0, 0];
  for (let i = 0; i < tau.length; i++) {
    const clear = Math.exp(-tau[i]);
    const look = ringLook(fromKm + (i + 0.5) * stepKm);
    sum[0] += clear;
    for (let c = 0; c < 3; c++) sum[c + 1] += look[c] * (1 - clear);
    out.set(sum, (i + 1) * 4);
  }
  return out;
}

/**
 * Where a point's line to the Sun crosses the rings, if it does: { rKm (how far out from
 * Saturn's middle), through (how much of the light gets through, 0…1) }, or null. `p`
 * is the point from Saturn's middle (km), `toSun` a unit vector towards the Sun, and
 * `pole` Saturn's north pole (a unit vector), all in the same frame. It crosses them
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
  if (rKm < RINGS_INNER_KM - 1000 || rKm > RINGS_OUTER_KM) return null;
  // (Never quite 0, so the moons' share of the Sun can still be told from the rings': with
  // the Sun nearly edge-on to the B ring, e^−τ/μ underflows.)
  return { rKm, through: Math.max(1e-30, Math.exp(-ringTau(profile, rKm) / Math.abs(sz))) };
}

/** How much of the Sun's light gets through the rings to a point (0…1): see ringCrossing. */
export const sunThroughRings = (profile, p, toSun, pole) => ringCrossing(profile, p, toSun, pole)?.through ?? 1;

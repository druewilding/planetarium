// Enceladus's jets: about a hundred of them, spraying water vapour and grains of ice out of
// the four tiger stripes round its south pole, hundreds of km up into space. Each stripe's
// jets make a curtain over it, fanning out as it rises, and together they fade into a
// broad, faint plume.
//
// It's lit by the Sun, and its grains, a few thousandths of a mm across, send light on
// forwards far more than back: Cassini saw it brightest looking towards the Sun, and from
// the Sun's side it all but vanishes. It's strongest when Enceladus is furthest from
// Saturn, three or four times as strong as when it's nearest, as Saturn's pull squeezes it
// less and the stripes open wider (Hedman and others, 2013).
//
// How bright it is is set by eye, to look as it does in Cassini's pictures, not measured:
// a curtain seen side on, looking towards the Sun, sends back about a hundredth of what a
// white surface would, at its foot. The same sums are in GLSL in scene/jets.js: change
// both together.

import { AU_KM } from "./astro.js";
import { ENCELADUS_RADIUS_KM } from "./constants.js";
import { ENCELADUS_SITES } from "./enceladus.js";
import { moonOffset, SATELLITES } from "./satellites.js";

const D2R = Math.PI / 180;

/**
 * The jets, tuned (see above): each is `footKm` wide at its foot, widening by `fan` km for
 * every km up, and leaning across its stripe by up to `lean` km for every km up, some one
 * way, some the other; they thin out with height `jetHeightKm`, and are about
 * `jetSpacingKm` apart along the stripes. The broad plume, where they blur together, is
 * `plumeKm` wide at the foot, widening by `plumeFan`, and thins out with height
 * `plumeHeightKm`. `jets` and `plume` are how much of each there is, and `g` how strongly
 * they send light on forwards (see phase).
 */
export const PLUME = {
  footKm: 7,
  fan: 0.15,
  lean: 0.25,
  jetHeightKm: 40,
  jetSpacingKm: 8,
  jets: 0.008,
  plumeKm: 60,
  plumeFan: 0.6,
  plumeHeightKm: 150,
  plume: 0.25,
  g: 0.8,
  // (Out to here, km above the ground: beyond, it's too faint to matter. The jets, out to
  // `jetsTopKm` up, and `jetsReachKm` from the pole: they're drawn with finer steps.)
  topKm: 1200,
  jetsTopKm: 200,
  jetsReachKm: 180,
};

/**
 * The four tiger stripes, from the IAU's gazetteer: their middles and lengths. They lie
 * side by side, about 35 km apart, so each runs square to the line through their middles.
 * Each is { id, centre: [x, y], along: [x, y], halfKm }: its middle and the way it runs,
 * seen from below the south pole (Enceladus's own axes, x towards Saturn, in its radii),
 * and half its length.
 */
export const TIGER_STRIPES = (() => {
  const stripes = ENCELADUS_SITES.filter((s) => s.kind === "stripe");
  const xy = (s) => {
    const c = (90 + s.lat) * D2R; // (from the south pole)
    return [Math.sin(c) * Math.cos(s.lon * D2R), Math.sin(c) * Math.sin(s.lon * D2R)];
  };
  // The line through their middles, from the outermost (Alexandria) to Damascus.
  const ends = ["alexandria", "damascus"].map((id) => xy(stripes.find((s) => s.id === id)));
  const across = [ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]];
  const k = Math.hypot(...across);
  const along = [across[1] / k, -across[0] / k];
  return stripes.map((s) => ({ id: s.id, centre: xy(s), along, halfKm: s.km / 2 }));
})();

/**
 * Where the point over `foot` (seen from below the south pole, as in TIGER_STRIPES, in
 * Enceladus's radii) is from a stripe, km: how far along it from its middle (`a`), how
 * far to one side (`across`, + or −), and how far past its end (`past`, 0 beside it).
 */
export function fromStripe(stripe, foot) {
  const R = ENCELADUS_RADIUS_KM;
  const dx = (foot[0] - stripe.centre[0]) * R;
  const dy = (foot[1] - stripe.centre[1]) * R;
  const [ux, uy] = stripe.along;
  const a = dx * ux + dy * uy;
  return { a, across: dy * ux - dx * uy, past: Math.max(0, Math.abs(a) - stripe.halfKm) };
}

// (How much of a jet's light there is on average along its stripe, bead by bead: see plumeDensity.)
const BEAD_MEAN = 924 / 4096; // (the average of ((1 + cos x) / 2)⁶)

/** How much of the jets' sunlight goes off at `angle` (radians) from the way it was going: 1 at 20°. */
export function phase(angle, g = PLUME.g) {
  const hg = (c) => (1 - g * g) / (1 + g * g - 2 * g * c) ** 1.5;
  return hg(Math.cos(angle)) / hg(Math.cos(20 * D2R));
}

/**
 * How much of the jets there is at `p` (Enceladus's own axes, in its radii, from its middle):
 * as the share of a white surface's light it'd send back, per km of the way through it,
 * looking towards the Sun 20° off (see phase). 0 over the northern half.
 */
export const plumeDensity = (p) => jetsDensity(p) + broadDensity(p);

/** The jets' part of plumeDensity: the curtains over the stripes. */
export function jetsDensity(p) {
  const r = Math.hypot(p[0], p[1], p[2]);
  const h = (r - 1) * ENCELADUS_RADIUS_KM;
  const R = ENCELADUS_RADIUS_KM;
  if (h < 0 || h > PLUME.jetsTopKm || p[2] >= 0 || Math.hypot(p[0], p[1]) * R > PLUME.jetsReachKm) return 0;
  const foot = [p[0] / r, p[1] / r];
  // The curtains of jets over the stripes: the jets one by one, each leaning its own way
  // across its stripe, blurring together as they rise and widen. (Taken together, each
  // curtain has as much in it, seen side on, as one √π times `jets` thick.)
  const w = PLUME.footKm + PLUME.fan * h;
  const blur = Math.min(1, w / (4 * PLUME.jetSpacingKm));
  const k = (2 * Math.PI) / PLUME.jetSpacingKm;
  let jets = 0;
  for (const [i, s] of TIGER_STRIPES.entries()) {
    const { a, across, past } = fromStripe(s, foot);
    const lean = PLUME.lean * Math.sin((k * a) / 3 + 2.3 * i) * h;
    const d = Math.hypot(past, across - lean);
    const bead = (0.5 + 0.5 * Math.cos(k * a + 1.7 * i)) ** 6;
    jets += (Math.exp(-((d / w) ** 2)) / w) * (blur + (1 - blur) * (0.1 + (0.9 * bead) / BEAD_MEAN));
  }
  return PLUME.jets * jets * Math.exp(-h / PLUME.jetHeightKm);
}

/** The broad plume's part of plumeDensity. */
export function broadDensity(p) {
  const r = Math.hypot(p[0], p[1], p[2]);
  const h = (r - 1) * ENCELADUS_RADIUS_KM;
  if (h < 0 || h > PLUME.topKm || p[2] >= 0) return 0;
  const foot = [p[0] / r, p[1] / r];
  // (Fading out towards the equator, softly: a hard edge would show, stepped through.)
  const z = Math.min(1, -p[2] / r / 0.5);
  const south = z * z * (3 - 2 * z);
  // The broad plume, round the pole, where they blur together, a little way up. (Straight
  // through its middle, there's as much of it as of a curtain √π times `plume` thick, over W.)
  const W = PLUME.plumeKm + PLUME.plumeFan * h;
  const rho = Math.hypot(foot[0], foot[1]) * ENCELADUS_RADIUS_KM;
  const plume = (Math.exp(-((rho / W) ** 2)) / (W * W)) * (1 - Math.exp(-h / 40));
  return PLUME.plume * plume * south * Math.exp(-h / PLUME.plumeHeightKm);
}

const enceladus = SATELLITES.find((m) => m.id === "Enceladus");
/**
 * How strong the jets are at `ms`, from 0.5, with Enceladus nearest Saturn, to 1.5,
 * furthest from it: about three times as strong.
 */
export function plumeStrength(ms) {
  const { a, e } = enceladus.orbit;
  const r = moonOffset("Enceladus", ms).pos.length() * AU_KM;
  return 0.5 + Math.max(0, Math.min(1, (r - a * (1 - e)) / (2 * a * e)));
}

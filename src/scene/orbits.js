// Orbits, seen in perspective from wherever you are: the Moon's round the Earth,
// and the Earth's and the planets' round the Sun.
//
// Each orbit is a ring of real positions (J2000 equator, AU, like space.js),
// worked out once and then seen from where you are every frame, as a smooth curve
// through them. A stretch that passes close by is split finer, so it still curves
// smoothly across the sky, and each point is drawn either just in front of the
// Earth or behind it, so the Earth hides the parts of an orbit on its far side (and
// so does the Moon close by it, or the planet you're over).
//
// To show how far away each part is, the line fades with distance: strongly
// along each orbit (the far side of Mars's is a ghost of its near side), and
// overall the further away the orbit is, on one scale for them all (see
// orbitFade). So where orbits cross on the sky, as the Moon's does Mercury's and
// Venus's seen from out by the Webb telescope, the near one stands out.

import * as THREE from "three";

import { A, AU_KM, Body, OUT_AU, PLANETS } from "../astro.js";
import { EARTH_RADIUS_KM, MOON_RADIUS_KM } from "../constants.js";
import { LIGHT_SPEED_KM_S } from "../space.js";
import { lines } from "./lines.js";

const DAY = 86400000;
const YEAR = 365.25 * DAY;
const EARTH_RADIUS_AU = EARTH_RADIUS_KM / AU_KM;
const MOON_RADIUS_AU = MOON_RADIUS_KM / AU_KM;
const IN_FRONT = 870; // the Earth is drawn at 920, a planet with moons at 915, and the Moon or another world below you at 910 (see earth.js)
const BEHIND = 960;
const MAX_STEP = (1.5 * Math.PI) / 180; // longest piece of line, as an angle on the sky
const MAX_BEND = (0.05 * Math.PI) / 180; // split a piece that bends more than this
const MAX_SPLITS = 14;
// Nearer a planet than this (AU: from Callisto, Jupiter's 0.013 AU away), its orbit beside it
// is drawn from finer samples (see localRing): LOCAL_SPAN of the ring's, each split LOCAL_SPLIT times.
const NEAR_PLANET = 0.02;
const LOCAL_SPAN = 3;
const LOCAL_SPLIT = 48;
const FADE_FROM = 0.01; // AU (1.5 million km): orbits nearer than this are drawn at full strength
const FADE_POWER = 0.22; // then fainter by about two fifths for every ten times further away
const FADE_LEAST = 0.15;

/**
 * How strongly to draw an orbit whose nearest point is `near` AU away (0…1),
 * on one scale for all of them: the Moon's (or the Earth's, which you're on)
 * fully, the planets' fainter the further out they are.
 */
export function orbitFade(near) {
  return Math.min(1, Math.max(FADE_LEAST, (FADE_FROM / near) ** FADE_POWER));
}

/** Sidereal periods, in days. */
const PERIOD = {
  Mercury: 87.969,
  Venus: 224.701,
  Earth: 365.256,
  Mars: 686.98,
  Jupiter: 4332.59,
  Saturn: 10759.22,
  Uranus: 30688.5,
  Neptune: 60182,
  Pluto: 90560,
};
const MOON_MONTH = 27.3217; // days
const MOON_STEP = 2 * 3600000; // between the Moon's positions

/**
 * How long ago (ms) the light you see the Earth by left it, from `heightAU` away, for
 * drawing the Moon's orbit round it. Far off (from another planet, say) you see the
 * Earth, and the Moon, where they were then, as computeSky places them. Close by,
 * none: the light from the near side of the orbit is with you at once, and one shift
 * for the whole ring would move it off the Moon.
 */
export const earthSeenDelayMs = (heightAU) => (heightAU > OUT_AU ? (heightAU * AU_KM * 1000) / LIGHT_SPEED_KM_S : 0);

export const ORBIT_COLORS = {
  moon: "#c9d6ff",
  earth: "#6fd3ff",
  Mercury: "#c2b8ad",
  Venus: "#f2dc9b",
  Mars: "#ff8a65",
  Jupiter: "#e6b98c",
  Saturn: "#d8c070",
  Uranus: "#8fe3e6",
  Neptune: "#7d96ff",
  Pluto: "#c9a98f",
};

/**
 * Positions at `n` evenly spaced times from `epoch` (ms), `step` ms apart: a closed
 * ring (one whole period) unless `open`.
 */
function sample(epoch, step, n, at, open = false) {
  const pts = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = at(epoch + i * step);
    pts.set([v.x, v.y, v.z], i * 3);
  }
  return { epoch, step, n, pts, open, fix: null };
}
const helio = (body) => (t) => A.HelioVector(body, new Date(t));

/** Where along a ring (in samples, possibly fractional) a time falls. */
function indexAt(c, ms) {
  const s = (ms - c.epoch) / c.step;
  return c.open ? s : ((s % c.n) + c.n) % c.n;
}

/**
 * The position at sample index `s`, on a smooth curve through the samples (a
 * Catmull–Rom spline). `fix` nudges the curve near one point so it passes exactly
 * through where a body really is right now.
 */
function pointAt(c, s, out) {
  const { pts, n } = c;
  const i = Math.floor(s);
  const f = s - i;
  const idx = (k) => (c.open ? Math.min(n - 1, Math.max(0, k)) : ((k % n) + n) % n) * 3;
  const [a, b, d, e] = [idx(i - 1), idx(i), idx(i + 1), idx(i + 2)];
  const f2 = f * f;
  const f3 = f2 * f;
  for (let k = 0; k < 3; k++) {
    const p0 = pts[a + k];
    const p1 = pts[b + k];
    const p2 = pts[d + k];
    const p3 = pts[e + k];
    out[k] = 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (3 * p1 - p0 - 3 * p2 + p3) * f3);
  }
  if (c.fix) {
    let ds = s - c.fix.s;
    if (!c.open) ds = ((ds + n * 1.5) % n) - n / 2;
    const w = Math.exp(-((ds / c.fix.width) ** 2));
    out[0] += c.fix.dx * w;
    out[1] += c.fix.dy * w;
    out[2] += c.fix.dz * w;
  }
  return out;
}

function lineMaterial(shared, color, opacity) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace) },
      uOpacity: { value: opacity },
      uRefract: shared.uRefract,
      uStereo: shared.uStereo,
      uProjScale: shared.uProjScale,
      uAspect: shared.uAspect,
    },
    vertexShader: /* glsl */ `
      ${shared.glsl.REFRACTION}
      ${shared.glsl.PROJECTION}
      attribute float aFade;
      varying float vFade;
      void main() {
        // The vertex's length is the depth to draw it at (in front of the Earth or behind it).
        vec3 d = refractDir(normalize(mat3(modelMatrix) * position));
        vFade = aFade;
        gl_Position = projectView(viewMatrix * vec4(d * length(position), 1.0));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      void main() { gl_FragColor = vec4(uColor, uOpacity * vFade); }
    `,
    transparent: true,
    depthWrite: false,
  });
}

/** A growable Float32Array buffer behind a geometry attribute. */
function setAttribute(geom, name, data, size, count) {
  let attr = geom.getAttribute(name);
  if (!attr || attr.array.length < count * size) {
    attr = new THREE.BufferAttribute(new Float32Array(Math.max(count * size, (attr?.array.length ?? 0) * 2)), size);
    geom.setAttribute(name, attr);
  }
  attr.array.set(data.subarray(0, count * size));
  attr.needsUpdate = true;
}

/** shared: the scene's shared uniforms; glsl: the shared shader snippets. */
export function createOrbits(shared, glsl) {
  const ctx = { ...shared, glsl };
  const group = new THREE.Group();
  const make = (key, opacity) => {
    const line = lines(new THREE.BufferGeometry(), lineMaterial(ctx, ORBIT_COLORS[key], opacity), 3);
    return { key, line, ring: null };
  };
  const moon = make("moon", 0.7);
  const earth = make("earth", 0.75);
  const planets = PLANETS.map((p) => ({ ...make(p.id, 0.9), name: p.name }));
  // (The Earth's with the other planets': one setting for them all.)
  const planetGroup = new THREE.Group();
  planetGroup.add(earth.line, ...planets.map((p) => p.line));
  group.add(moon.line, planetGroup);

  let months = { key: "", marks: [] };
  let names = [];

  // ---- Seeing a ring from you ----
  let pos = new Float32Array(8192);
  let dist = new Float32Array(4096);
  let count = 0;
  const vertex = (x, y, z, e) => {
    if (count * 3 + 3 > pos.length) {
      const p = new Float32Array(pos.length * 2);
      p.set(pos);
      pos = p;
      const d = new Float32Array(dist.length * 2);
      d.set(dist);
      dist = d;
    }
    const r = Math.hypot(x, y, z);
    const k = (behindEarth(x, y, z, e) ? BEHIND : IN_FRONT) / r;
    pos.set([x * k, y * k, z * k], count * 3);
    dist[count++] = r;
  };

  /**
   * Is a point (relative to you) hidden by the Earth (centre `e`, relative to you),
   * or by the Moon (`moonFromYou`, set by update: it hides things too, from close by it),
   * or by the planet you're over (`planetBelow`, set by update)?
   */
  let moonFromYou = null;
  let planetBelow = null; // { x, y, z: its centre from you (AU), radius (AU) }
  function behindEarth(x, y, z, e) {
    return (
      behind(x, y, z, e, EARTH_RADIUS_AU) ||
      (!!moonFromYou && behind(x, y, z, moonFromYou, MOON_RADIUS_AU)) ||
      (!!planetBelow && behind(x, y, z, planetBelow, planetBelow.radius))
    );
  }
  function behind(x, y, z, e, radius) {
    const d = Math.hypot(x, y, z);
    const along = (x * e.x + y * e.y + z * e.z) / d; // the ball's centre, along the line of sight
    if (along <= 0) return false;
    const miss2 = e.x * e.x + e.y * e.y + e.z * e.z - along * along;
    const r2 = radius * radius;
    return miss2 < r2 && d > along - Math.sqrt(r2 - miss2);
  }

  const angle = (a, b) => {
    const c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b));
    return Math.acos(Math.min(1, Math.max(-1, c)));
  };

  /** Draw ring `c` seen from `o` (same frame), with the Earth's centre at `e` (relative to you). */
  /** `close`: distances nearer than this (AU) all count as near, for the fade along it. */
  /** `local`: a finer ring for the stretch of `c` from sample `from`, `span` samples long (see localRing). */
  function draw(orbit, c, o, e, close = 0, local = null) {
    const relTo = (ring) => (s) => {
      const p = pointAt(ring, s, [0, 0, 0]);
      return [p[0] - o.x, p[1] - o.y, p[2] - o.z];
    };
    // Split a stretch of the curve until each piece is short, and straight, on the sky.
    const piece = (rel, s0, s1, a, b, depth) => {
      const sm = (s0 + s1) / 2;
      const m = rel(sm);
      const chord = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      if (depth < MAX_SPLITS && (angle(a, b) > MAX_STEP || angle(m, chord) > MAX_BEND)) {
        piece(rel, s0, sm, a, m, depth + 1);
        piece(rel, sm, s1, m, b, depth + 1);
        return;
      }
      vertex(...a, e);
      vertex(...b, e);
    };
    /** Samples `from` to `to` of `ring`, each piece split as it needs. */
    const stretch = (ring, from, to) => {
      const rel = relTo(ring);
      let a = rel(from);
      for (let i = from; i < to; i++) {
        const b = rel(i + 1);
        piece(rel, i, i + 1, a, b, 0);
        a = b;
      }
    };
    count = 0;
    const last = c.open ? c.n - 1 : c.n;
    if (!local) stretch(c, 0, last);
    else {
      // Round the ring from the end of the fine stretch back to its start, then the fine stretch.
      const end = local.from + local.span;
      stretch(c, end, end + last - local.span);
      stretch(local.ring, 0, local.ring.n - 1);
    }
    // Fainter the further away: against the nearest part of this orbit, and for
    // the whole orbit, the further away it is.
    let nearest = Infinity;
    for (let i = 0; i < count; i++) nearest = Math.min(nearest, dist[i]);
    const overall = orbitFade(nearest);
    const near = Math.max(nearest, close);
    for (let i = 0; i < count; i++) dist[i] = Math.max(0.1, Math.min(1, (near / dist[i]) ** 1.2)) * overall;
    const geom = orbit.line.geometry;
    setAttribute(geom, "position", pos, 3, count);
    setAttribute(geom, "aFade", dist, 1, count);
    geom.setDrawRange(0, count);
  }

  /**
   * The stretch of planet `p`'s orbit beside it at `ms`, from the sample of its ring
   * before it to two after, sampled LOCAL_SPLIT times finer from `at` (a time's
   * position), its ends on the ring's samples, so it joins up. The ring's smooth
   * curve is a few km off the true one between its samples: nothing from far off,
   * but from Phobos you can be a few hundred km from the line, where that bends it
   * into sharp corners. Kept until the planet moves on past a sample.
   */
  function localRing(p, ms, at) {
    const c = p.ring;
    const from = Math.floor(indexAt(c, ms)) - 1;
    if (p.local?.from === from && p.local.of === c) return p.local;
    const step = c.step / LOCAL_SPLIT;
    const ring = sample(c.epoch + from * c.step, step, LOCAL_SPAN * LOCAL_SPLIT + 1, at, true);
    // (Its ends on the ring's own samples: across where the ring closes, a year or more apart.)
    const wrap = (i) => (((i % c.n) + c.n) % c.n) * 3;
    ring.pts.set(c.pts.subarray(wrap(from), wrap(from) + 3), 0);
    ring.pts.set(c.pts.subarray(wrap(from + LOCAL_SPAN), wrap(from + LOCAL_SPAN) + 3), (ring.n - 1) * 3);
    return { ring, from, span: LOCAL_SPAN, of: c };
  }

  /**
   * Has the viewpoint `p` moved more than `tol` (AU) since `orbit` was last drawn
   * from it? Drawing an orbit is a lot of work, and seen from (nearly) the same
   * place it looks the same, so only then is it drawn again.
   */
  function moved(orbit, p, tol) {
    const d = orbit.drawnFrom;
    if (d && Math.hypot(p.x - d.x, p.y - d.y, p.z - d.z) < tol) return false;
    orbit.drawnFrom = { x: p.x, y: p.y, z: p.z };
    return true;
  }

  /** A direction from you to a point on a ring, for a label, or null when the Earth hides it. */
  function labelAt(c, s, o, e) {
    const [x, y, z] = pointAt(c, s, [0, 0, 0]).map((v, k) => v - [o.x, o.y, o.z][k]);
    if (behindEarth(x, y, z, e)) return null;
    const r = Math.hypot(x, y, z);
    return new THREE.Vector3(x / r, y / r, z / r);
  }

  /**
   * Bring the orbits that are switched on (`on`: moonOrbits for the Moon's,
   * planetOrbits for the Earth's and the other planets', and months for the marks) up to date, seen from `you` (J2000,
   * AU, from the Earth's centre) at `ms`. Each is drawn again only once you've
   * moved far enough, against the stars, to see it differently.
   */
  /**
   * `below`: up above a planet (Mercury, Venus, Mars, Jupiter), its centre from you (AU) and its
   * `radius` (AU, as its globe's drawn), for it to hide what's behind it; else null.
   * `fine`: how far (radians) the orbits round the Earth may shift on the sky before
   * they're drawn again: well under a pixel, zoomed right in on them from far off.
   */
  function update(ms, you, on, below = null, { fine = 0.002 } = {}) {
    const earthNow = A.HelioVector(Body.Earth, new Date(ms));
    const o = { x: earthNow.x + you.x, y: earthNow.y + you.y, z: earthNow.z + you.z }; // you, from the Sun
    const e = { x: -you.x, y: -you.y, z: -you.z }; // the Earth's centre, from you
    const height = Math.hypot(you.x, you.y, you.z); // from the Earth's centre
    const m = A.GeoMoon(A.MakeTime(new Date(ms)));
    const toMoon = { x: m.x - you.x, y: m.y - you.y, z: m.z - you.z };
    // (Only near it does it hide much: within a few of its own sizes. Then the orbits
    // must be drawn again as you move, as round the Earth.)
    const nearMoon = Math.hypot(toMoon.x, toMoon.y, toMoon.z) < 60 * MOON_RADIUS_AU;
    if (!!moonFromYou !== nearMoon) for (const orbit of [...planets, earth, moon]) orbit.drawnFrom = null;
    moonFromYou = nearMoon ? toMoon : null;
    // (Over a planet, as near the Moon: drawn again whenever it looks a different size or
    // is somewhere else in your sky, as you go up or down.)
    const reshaped =
      !!below !== !!planetBelow ||
      (below &&
        Math.hypot(below.x - planetBelow.x, below.y - planetBelow.y, below.z - planetBelow.z) >
          0.002 * Math.hypot(below.x, below.y, below.z));
    if (reshaped) {
      for (const orbit of [...planets, earth, moon]) orbit.drawnFrom = null;
      planetBelow = below && { ...below };
    }
    names = [];
    // (Switched off, it's drawn afresh when it's switched back on.)
    if (!on.planetOrbits) for (const p of [...planets, earth]) p.drawnFrom = null;
    if (!on.moonOrbits) moon.drawnFrom = null;

    if (on.planetOrbits) {
      for (const p of planets) {
        // An orbit barely changes over the years: work it out again only now and then.
        if (!p.ring || Math.abs(ms - p.ring.epoch) > 20 * YEAR) {
          p.ring = sample(ms, (PERIOD[p.key] * DAY) / 360, 360, helio(Body[p.key]));
          p.drawnFrom = null;
        }
        // Close by the planet (over it, or one of its moons), the stretch of its orbit beside it,
        // finer (see localRing), and drawn again as you move a much shorter way.
        const at = A.HelioVector(Body[p.key], new Date(ms));
        const near = Math.hypot(at.x - o.x, at.y - o.y, at.z - o.z);
        const local = near < NEAR_PLANET ? localRing(p, ms, helio(Body[p.key])) : null;
        if (!!local !== !!p.local) p.drawnFrom = null;
        p.local = local;
        // (Never nearer than about 0.3 AU for the fade: a few thousand km makes no difference.)
        if (moved(p, o, Math.min(2e-5, near * fine))) draw(p, p.ring, o, e, 0.3, local);
        // Name each orbit an eighth of the way round ahead of its planet.
        const dir = labelAt(p.ring, (indexAt(p.ring, ms) + 45) % 360, o, e);
        if (dir) names.push({ key: `orbit${p.key}`, text: `${p.name}’s orbit`, cls: `orbit ${p.key}`, dir });
      }
    }

    if (on.planetOrbits) {
      if (earth.ring && Math.abs(ms - earth.ring.epoch) > 2 * YEAR) earth.ring = earth.drawnFrom = null;
      const c = (earth.ring ??= sample(ms, (PERIOD.Earth * DAY) / 366, 366, helio(Body.Earth)));
      // It passes right by you (through the Earth), so it looks different sooner.
      if (moved(earth, o, height * fine)) {
        // You're right beside the Earth's orbit, so make the curve go exactly through the Earth.
        const s = indexAt(c, ms);
        const at = pointAt({ ...c, fix: null }, s, [0, 0, 0]);
        c.fix = { s, width: 1.5, dx: earthNow.x - at[0], dy: earthNow.y - at[1], dz: earthNow.z - at[2] };
        draw(earth, c, o, e, 0.3);
      }
    }
    if (on.planetOrbits) {
      // Named about a month ahead of the Earth.
      const dir = labelAt(earth.ring, (indexAt(earth.ring, ms) + 30) % 366, o, e);
      if (dir) names.push({ key: "orbitEarth", text: "Earth’s orbit", cls: "orbit earth", dir });
    }
    if (on.planetOrbits || on.months) updateMonths(ms);

    if (on.moonOrbits) {
      // Half a month either side of now (the Moon's orbit shifts a little each time round).
      const centre = Math.round(ms / DAY) * DAY;
      if (!moon.ring || moon.ring.centre !== centre) {
        const n = Math.round((MOON_MONTH * DAY) / MOON_STEP);
        moon.ring = sample(
          centre - (n / 2) * MOON_STEP,
          MOON_STEP,
          n + 1,
          (t) => A.GeoMoon(A.MakeTime(new Date(t))),
          true
        );
        moon.ring.centre = centre;
        moon.drawnFrom = null;
      }
      // Round the Earth where you see it: from far off (from another planet, say), where it
      // was when the light you see left it, as the Moon is drawn too (see earthSeenDelayMs).
      const then = A.HelioVector(Body.Earth, new Date(ms - earthSeenDelayMs(height)));
      const seen = { x: you.x + earthNow.x - then.x, y: you.y + earthNow.y - then.y, z: you.z + earthNow.z - then.z };
      const eSeen = { x: -seen.x, y: -seen.y, z: -seen.z };
      if (moved(moon, seen, height * fine)) draw(moon, moon.ring, seen, eSeen);
      const dir = labelAt(moon.ring, indexAt(moon.ring, ms + 4 * DAY), seen, eSeen);
      if (dir) names.push({ key: "orbitMoon", text: "Moon’s orbit", cls: "orbit moon", dir });
    }

    return { earthNow, o };
  }

  /** Where the Earth will be on the first of each of the next twelve months. */
  function updateMonths(ms) {
    const d = new Date(ms);
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (key === months.key) return;
    const marks = [];
    for (let i = 1; i <= 12; i++) {
      const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1);
      const v = A.HelioVector(Body.Earth, new Date(t));
      const text = new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
      marks.push({ key: `month${i}`, text, ms: t, pos: { x: v.x, y: v.y, z: v.z } });
    }
    months = { key, marks };
  }

  /**
   * The month marks along the Earth's orbit, as directions from you (J2000), each
   * with whether the Earth hides it.
   */
  function monthMarks(o, you) {
    const e = { x: -you.x, y: -you.y, z: -you.z };
    return months.marks.map((m) => {
      const x = m.pos.x - o.x;
      const y = m.pos.y - o.y;
      const z = m.pos.z - o.z;
      const r = Math.hypot(x, y, z);
      return { ...m, dir: new THREE.Vector3(x / r, y / r, z / r), hidden: behindEarth(x, y, z, e) };
    });
  }

  return {
    group,
    layers: { moonOrbits: moon.line, planetOrbits: planetGroup },
    update,
    monthMarks,
    /** The orbits' names, placed along them (J2000 directions from you), from the last update. */
    names: () => names,
  };
}

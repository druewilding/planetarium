// The moons' orbits round their planets: each the ellipse a moon is on right now
// (from where it is and how it's moving), drawn round its planet on the sky, true
// to size. Seen from far off (draw), the part behind the planet's disc is hidden,
// and the planet's rings (drawn after) pass in front of them. Seen from close by,
// up above the planet or one of its moons (drawNear), they're drawn in perspective,
// right round you, and the planet and the moons hide what's behind them.

import * as THREE from "three";

import { insideDisc, orbitEllipse, orbitPath } from "../satellites.js";
import { ORBIT_COLORS } from "./orbits.js";

const POINTS = 128;
const MAX_POINTS = 4096; // close by, split finer where they pass near you
const OPACITY = 0.45;
const RADIUS = 990; // (on the sky, just inside the moons' points)
// Close by: in front of the globes (the planet's at 915, the world below you at 910) and
// the ground (900), as the orbits in space are (see orbits.js): what's behind them is
// hidden by leaving it out instead.
const NEAR_RADIUS = 870;
const MAX_STEP = (1.5 * Math.PI) / 180; // longest piece of line close by, as an angle on the sky
const STEPS = 128; // to start with, then split finer
const MAX_SPLITS = 12;
const EDGE_SPLITS = 8; // where a line goes behind a globe, split this far to find the edge

/** `defs`: SATELLITES (and our Moon, `orbitColor` "moon", round the Earth seen from another planet). */
export function createMoonOrbits(sharedUniforms, glsl, defs) {
  const group = new THREE.Group();
  const lines = defs.map((def) => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_POINTS * 3), 3));
    geom.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(MAX_POINTS), 1));
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: {
          value: new THREE.Color().setStyle(ORBIT_COLORS[def.orbitColor ?? def.parent], THREE.LinearSRGBColorSpace),
        },
        uOpacity: { value: OPACITY },
        uRadius: { value: RADIUS },
        uRefract: sharedUniforms.uRefract,
        uStereo: sharedUniforms.uStereo,
        uProjScale: sharedUniforms.uProjScale,
        uAspect: sharedUniforms.uAspect,
      },
      vertexShader: /* glsl */ `
        ${glsl.REFRACTION}
        ${glsl.PROJECTION}
        uniform float uRadius;
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec3 d = refractDir(normalize(position));
          gl_Position = projectView(viewMatrix * vec4(d * uRadius, 1.0));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vAlpha;
        void main() { gl_FragColor = vec4(uColor, uOpacity * vAlpha); }
      `,
      transparent: true,
      depthWrite: false,
    });
    const line = new THREE.LineLoop(geom, material);
    line.frustumCulled = false;
    // After the planet's globe (5.2), before its rings (5.3) and the moons' points.
    line.renderOrder = 5.25;
    line.visible = false;
    group.add(line);
    return { def, line, geom, material };
  });
  const byId = new Map(lines.map((l) => [l.def.id, l]));
  const p = new THREE.Vector3();

  /**
   * Draw the orbits of `moons` (as moonsOf gives them, all of one planet's) round
   * `planet` (of the same sky), each faded by `fade(moon)` (0 to 1), with the
   * planet's pole `pole` and its PLANETS entry `def`. Every other orbit is hidden
   * (see hideAll) unless drawn again this frame.
   */
  function draw(planet, moons, pole, def, fade) {
    const look = planet.trueDir;
    const R = def.radiusKm / 149597870.7;
    const f = def.flattening ?? 0;
    for (const m of moons) {
      const l = byId.get(m.id);
      const a = fade(m);
      const path = a > 0.01 ? orbitPath(m.parent, m.offsetAU, m.velocity, POINTS) : null;
      l.line.visible = !!path;
      if (!path) continue;
      l.material.uniforms.uOpacity.value = OPACITY * a;
      l.material.uniforms.uRadius.value = RADIUS;
      const pos = l.geom.attributes.position;
      const alpha = l.geom.attributes.aAlpha;
      path.forEach((off, i) => {
        p.copy(planet.vecAU).add(off).normalize();
        pos.setXYZ(i, p.x, p.y, p.z);
        // Behind the planet: hidden by its disc.
        alpha.setX(i, off.dot(look) > 0 && insideDisc(off, look, pole, R, f) ? 0 : 1);
      });
      l.geom.setDrawRange(0, POINTS);
      pos.needsUpdate = true;
      alpha.needsUpdate = true;
    }
  }

  /**
   * Close by (up above the planet, or one of its moons): draw the orbits of `moons`
   * round `planet` in perspective, all faded by `fade` (0 to 1). `balls` hide what's
   * behind them: { centre (from you, AU), radius (AU), and for a squashed one, its
   * `pole` and `flattening` }.
   */
  function drawNear(planet, moons, balls, fade) {
    for (const m of moons) {
      const l = byId.get(m.id);
      const at = fade > 0.01 ? orbitEllipse(m.parent, m.offsetAU, m.velocity) : null;
      l.line.visible = !!at;
      if (!at) continue;
      l.material.uniforms.uOpacity.value = OPACITY * fade;
      l.material.uniforms.uRadius.value = NEAR_RADIUS;
      const n = nearRing(
        (E) => at(E).add(planet.vecAU),
        (q) => balls.some((b) => hides(b, q)),
        l.geom.attributes.position.array,
        l.geom.attributes.aAlpha.array
      );
      l.geom.setDrawRange(0, n);
      l.geom.attributes.position.needsUpdate = true;
      l.geom.attributes.aAlpha.needsUpdate = true;
    }
  }

  function hideAll() {
    for (const l of lines) l.line.visible = false;
  }

  return { group, draw, drawNear, hideAll };
}

/**
 * The points of a ring round you, `point(E)` (from you) for E from 0 to 2π, into
 * `pos` (directions) and `alpha` (0 where `hidden`): split finer wherever a piece
 * would be long on the sky (where it passes near you) or goes behind something.
 * Returns how many points.
 */
export function nearRing(point, hidden, pos, alpha) {
  const max = alpha.length;
  let n = 0;
  const piece = (E0, E1, a, b, ha, hb, depth) => {
    // (Leaving room for one point from each of the first pieces still to come.)
    const room = n < max - STEPS - 2;
    const long = depth < MAX_SPLITS && a.angleTo(b) > MAX_STEP;
    const edge = depth < EDGE_SPLITS && ha !== hb;
    if (room && (long || edge)) {
      const Em = (E0 + E1) / 2;
      const m = point(Em);
      const hm = hidden(m);
      piece(E0, Em, a, m, ha, hm, depth + 1);
      piece(Em, E1, m, b, hm, hb, depth + 1);
      return;
    }
    if (n >= max) return;
    const r = a.length();
    pos.set([a.x / r, a.y / r, a.z / r], n * 3);
    alpha[n++] = ha ? 0 : 1;
  };
  const first = point(0);
  let a = first;
  let ha = hidden(a);
  const hFirst = ha;
  for (let i = 1; i <= STEPS; i++) {
    const E = (i / STEPS) * 2 * Math.PI;
    const b = i === STEPS ? first : point(E);
    const hb = i === STEPS ? hFirst : hidden(b);
    piece(E - (2 * Math.PI) / STEPS, E, a, b, ha, hb, 0);
    a = b;
    ha = hb;
  }
  return n;
}

const q = new THREE.Vector3();
const c = new THREE.Vector3();
/**
 * Does `ball` hide the point `point` (both from you)? It does if the line of sight
 * to the point goes into it first. A squashed one is stretched round first, along
 * its pole, both it and the point.
 */
export function hides(ball, point) {
  q.copy(point);
  c.copy(ball.centre);
  if (ball.flattening) {
    const k = 1 / (1 - ball.flattening) - 1;
    q.addScaledVector(ball.pole, q.dot(ball.pole) * k);
    c.addScaledVector(ball.pole, c.dot(ball.pole) * k);
  }
  const d = q.length();
  const along = q.dot(c) / d; // the ball's centre, along the line of sight
  if (along <= 0) return false;
  const miss2 = c.lengthSq() - along * along;
  const r2 = ball.radius * ball.radius;
  return miss2 < r2 && d > along - Math.sqrt(r2 - miss2);
}

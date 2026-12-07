// The planets as discs. Most of the time a planet is far too small to be anything
// but a point of light (see points.js), but zoomed right in, Jupiter and Saturn
// are a few arcseconds across: then each one is drawn as a sphere lit from the
// Sun's true direction, so Venus and Mercury show their phases, Mars is gibbous,
// and Saturn has its rings, tilted the way they are this year, with the globe's
// shadow across them and theirs across the globe. As the disc grows it takes over
// from the point.

import * as THREE from "three";

import { AU_KM, planetPole, SUN_ILLUMINANCE, SUN_RADIUS_KM } from "../astro.js";
import { SUN_LUMINANCE } from "./bodies.js";

const PLANET_DISTANCE = 985; // behind the Moon, so it can pass in front of them
// (A moon crossing in front of the planet whose globe fills your sky, from Phobos or
// Io: in front of that globe, drawn at 915, and of the moon's own below you, at 910,
// and behind the ground, at 900.)
const FRONT_DISTANCE = 905;

// What's in front of what is decided by drawing order rather than depth: at these
// sizes, the globe and the far side of Saturn's rings are too close together for
// the depth buffer to tell apart. The Sun is drawn at 6: a planet nearer than the
// Sun and close to it on the sky (a transit) goes after it, any other before it.
const BEHIND_SUN = 5.2;
const IN_FRONT_OF_SUN = 6.2;
const NEAR_SUN = 0.05; // radians

// Saturn's rings, in Saturn radii: the faint C ring, the bright B ring, the Cassini
// division, and the A ring. [inner edge, opacity, brightness]
const RINGS = [
  [1.24, 0.12, 0.25],
  [1.53, 0.9, 0.62],
  [1.95, 0.12, 0.25],
  [2.03, 0.6, 0.5],
];
const RING_OUTER = 2.27;

/**
 * A lumpy moon's radii over its mean radius, along its own x (towards its planet), y
 * (its orbit's pole) and z (along its orbit); a round one's 1, 1, 1.
 */
const shapeOf = (def) => (def.shapeKm ? [0, 2, 1].map((i) => def.shapeKm[i] / def.radiusKm) : [1, 1, 1]);

/** How far out a planet's drawing reaches, in its own radii (Saturn's rings reach well beyond its globe). */
export const discExtent = (def) => (def.rings ? RING_OUTER : 1);

/** Disc radius in pixels at which a planet starts to show as a disc, and where the point has gone. */
const FADE_FROM = 1.2;
const FADE_TO = 2.5;

/**
 * How far a body this big on the sky (its angular radius, radians) has turned from
 * a point of light into a disc, 0 to 1, with the screen's pixels per radian.
 */
export const discFade = (angR, pxPerRad) => THREE.MathUtils.smoothstep(angR * pxPerRad, FADE_FROM, FADE_TO);

const VERT = (glsl) => /* glsl */ `
  ${glsl.PROJECTION}
  varying vec3 vLocal;
  varying vec3 vPos;
  void main() {
    vLocal = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPos = wp.xyz;
    gl_Position = projectView(viewMatrix * wp);
  }
`;

// In the planet's own frame (y up its axis, in planet radii): sunlight let through
// by the rings, for a point p on the globe. 1 where they're not in the way.
const RING_SHADOW = /* glsl */ `
  uniform float uRings;
  float ringOpacity(float r) {
    ${RINGS.map(([r0, op], i) => `if (r < ${(RINGS[i + 1]?.[0] ?? RING_OUTER).toFixed(2)}) return r < ${r0.toFixed(2)} ? 0.0 : ${op.toFixed(2)};`).join("\n    ")}
    return 0.0;
  }
  float ringBrightness(float r) {
    ${RINGS.map(([, , b], i) => `if (r < ${(RINGS[i + 1]?.[0] ?? RING_OUTER).toFixed(2)}) return ${b.toFixed(2)};`).join("\n    ")}
    return 0.0;
  }
  float throughRings(vec3 p, vec3 s) {
    if (uRings < 0.5 || abs(s.y) < 1e-4) return 1.0;
    // (With the Sun nearly edge-on to the rings their shadow is a hairline, which
    // would only break up into specks: let it fade in.)
    float strength = smoothstep(0.02, 0.08, abs(s.y));
    float t = -p.y / s.y;
    if (t <= 0.0) return 1.0;
    vec3 q = p + t * s;
    return 1.0 - strength * ringOpacity(length(q.xz));
  }
`;

// Moons near a planet, in its own frame: their shadows on its clouds, and the moons
// themselves when they cross in front of it. How much of the Sun a moon hides
// from a point on the globe is the area two overlapping discs share (as with
// sunVisibleFraction in astro.js).
const MAX_CASTERS = 8; // (Jupiter has eight moons here)
const CASTERS = /* glsl */ `
  uniform vec4 uCasters[${MAX_CASTERS}];    // centre (planet radii), radius
  uniform vec4 uCasterLook[${MAX_CASTERS}]; // colour × brightness next to the planet's; w: 1 if there
  uniform float uSunAngle;                  // the Sun's angular radius, from the planet
  float sunVisible(float rs, float rm, float d) {
    if (d >= rs + rm) return 1.0;
    if (d <= rm - rs) return 0.0;
    if (d <= rs - rm) return 1.0 - (rm * rm) / (rs * rs);
    float a1 = rs * rs * acos(clamp((d * d + rs * rs - rm * rm) / (2.0 * d * rs), -1.0, 1.0));
    float a2 = rm * rm * acos(clamp((d * d + rm * rm - rs * rs) / (2.0 * d * rm), -1.0, 1.0));
    float a3 = 0.5 * sqrt(max(0.0, (-d + rs + rm) * (d + rs - rm) * (d - rs + rm) * (d + rs + rm)));
    return 1.0 - (a1 + a2 - a3) / (3.14159265 * rs * rs);
  }
  // Sunlight left at p once the moons' shadows are taken out.
  float moonShadows(vec3 p, vec3 s) {
    float light = 1.0;
    for (int i = 0; i < ${MAX_CASTERS}; i++) {
      if (uCasterLook[i].w < 0.5) continue;
      vec3 v = uCasters[i].xyz - p;
      float along = dot(v, s);
      if (along <= 0.0) continue;
      float dist = length(v);
      float rm = asin(min(1.0, uCasters[i].w / dist));
      float d = atan(length(cross(v, s)), along);
      light *= sunVisible(uSunAngle, rm, d);
    }
    return light;
  }
  // A moon between you and p: its sunlit surface (rgb, with a = 1), or a = 0.
  vec4 moonInFront(vec3 p, vec3 s, vec3 view) {
    for (int i = 0; i < ${MAX_CASTERS}; i++) {
      if (uCasterLook[i].w < 0.5) continue;
      vec3 v = uCasters[i].xyz - p;
      float t = dot(v, view);
      float r = uCasters[i].w;
      float miss = dot(v, v) - t * t;
      if (t <= 0.0 || miss >= r * r) continue;
      // (The side facing you: from p, the ray leaves the moon there.)
      vec3 n = (view * (t + sqrt(r * r - miss)) - v) / r;
      float ci = max(dot(n, s), 0.0);
      float ce = max(dot(n, view), 0.0);
      // Rocky, so flat when full, like the Moon.
      return vec4(uCasterLook[i].rgb * 2.0 * ci / (ci + ce + 1e-4), 1.0);
    }
    return vec4(0.0);
  }
`;

const COMMON = /* glsl */ `
  uniform vec3 uSunLocal;  // towards the Sun, in the planet's frame
  uniform vec3 uViewLocal; // towards you, in the planet's frame
  uniform vec3 uSurface;   // colour, at a luminance of 1 (albedo is in uLit)
  uniform float uLit;      // luminance of a face square-on to the Sun, cd/m²
  uniform vec3 uTransmit;
  uniform float uPlanetExposure;
  uniform float uFade;
`;

export function createPlanetDiscs(shared, glsl, defs) {
  const group = new THREE.Group();
  const sphere = new THREE.SphereGeometry(1, 48, 24);
  // The rings lie in the planet's equator (its local xz plane).
  const ringGeometry = new THREE.RingGeometry(RINGS[0][0], RING_OUTER, 128, 1).rotateX(-Math.PI / 2);

  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const discs = defs.map((def) => {
    const uniforms = {
      ...shared,
      uSunLocal: { value: new THREE.Vector3() },
      uViewLocal: { value: new THREE.Vector3() },
      uSurface: { value: new THREE.Vector3(...def.surface).multiplyScalar(1 / lum(def.surface)) },
      uLit: { value: 0 },
      uTransmit: { value: new THREE.Vector3(1, 1, 1) },
      uPlanetExposure: { value: 1 },
      uFade: { value: 0 },
      uBands: { value: def.bands ?? 0 },
      uRocky: { value: def.rocky ? 1 : 0 },
      uRings: { value: def.rings ? 1 : 0 },
      uFlattening: { value: def.flattening ?? 0 },
      // (A lumpy moon, as an ellipsoid: its radii over its mean radius, along its own x, y, z.)
      uShape: { value: new THREE.Vector3(...shapeOf(def)) },
      uSkyExposure: { value: 1 },
      uSunSkyExposure: { value: 1 },
      uSunWorld: { value: new THREE.Vector3(0, 1, 0) }, // towards the Sun, and how far out its disc reaches (its cosine)
      uSunCos: { value: 1 },
      uCasters: { value: Array.from({ length: MAX_CASTERS }, () => new THREE.Vector4()) },
      uCasterLook: { value: Array.from({ length: MAX_CASTERS }, () => new THREE.Vector4()) },
      uSunAngle: { value: 0 },
    };
    const globe = new THREE.Mesh(
      sphere,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERT(glsl),
        fragmentShader: /* glsl */ `
          ${glsl.DISPLAY}
          ${glsl.SKY_LOOKUP}
          ${COMMON}
          ${RING_SHADOW}
          ${CASTERS}
          uniform float uFlattening;
          uniform vec3 uShape;
          uniform float uBands;
          uniform float uRocky;
          uniform float uSkyExposure; // for the sky in front of it
          uniform float uSunSkyExposure; // and where it's in front of the Sun's disc (dimmer)
          uniform vec3 uSunWorld;
          uniform float uSunCos;
          varying vec3 vLocal;
          varying vec3 vPos;
          void main() {
            vec3 n = normalize(vLocal / uShape);
            float ci = max(dot(n, uSunLocal), 0.0);
            float ce = max(dot(n, uViewLocal), 0.0);
            // Rocky worlds look flat when full (like the Moon); cloudy ones are
            // brightest in the middle, and darken towards the edge.
            float lit = mix(ci * (0.6 + 0.4 * ce), 2.0 * ci / (ci + ce + 1e-4), uRocky);
            lit *= throughRings(n, uSunLocal);
            // (The true surface point, squashed at the poles.)
            vec3 p = n * vec3(1.0, 1.0 - uFlattening, 1.0);
            lit *= moonShadows(p, uSunLocal);
            // Dark belts either side of the bright equator, fainter ones further out,
            // and duskier poles (latitude in degrees).
            float la = abs(degrees(asin(clamp(n.y, -1.0, 1.0))));
            float belt = smoothstep(6.0, 9.0, la) * (1.0 - smoothstep(17.0, 21.0, la))
              + 0.5 * smoothstep(25.0, 28.0, la) * (1.0 - smoothstep(33.0, 36.0, la))
              + 0.6 * smoothstep(45.0, 70.0, la);
            vec3 tint = mix(vec3(1.0), vec3(0.72, 0.56, 0.42), uBands * belt * 0.6);
            vec3 x = uSurface * tint * uTransmit * uLit * lit * uPlanetExposure;
            vec4 moon = moonInFront(p, uSunLocal, uViewLocal);
            if (moon.a > 0.0) x = moon.rgb * uTransmit * uLit * uPlanetExposure;
            // (Against the Sun's disc, it's seen as the disc is, so it's black. Beside it, the
            // air in front of it glows as the sky does: a moon close by, as from Mars, is
            // beyond all the air, so its dark side is lost in the glow round the Sun.)
            vec3 dir = normalize(vPos);
            vec3 sky = skyAt(dir) * (dot(dir, uSunWorld) > uSunCos ? uSunSkyExposure : uSkyExposure);
            gl_FragColor = vec4(linearToSrgb(acesFilm(x + sky)) * uFade, uFade);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      })
    );
    globe.matrixAutoUpdate = false;
    globe.frustumCulled = false;
    globe.visible = false;
    group.add(globe);

    let ring = null;
    if (def.rings) {
      ring = new THREE.Mesh(
        ringGeometry,
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: VERT(glsl),
          fragmentShader: /* glsl */ `
            ${glsl.DISPLAY}
            ${COMMON}
            ${RING_SHADOW}
            uniform float uFlattening;
            varying vec3 vLocal;
            varying vec3 vPos;
            void main() {
              float r = length(vLocal.xz);
              float op = ringOpacity(r);
              if (op <= 0.0) discard;
              // Hidden behind the globe? (Does the way towards you pass through it?
              // The globe is squashed at the poles: stretch it back to a sphere.)
              vec3 v = normalize(uViewLocal * vec3(1.0, 1.0 / (1.0 - uFlattening), 1.0));
              float bv = dot(vLocal, v);
              if (bv < 0.0 && bv * bv > dot(vLocal, vLocal) - 1.0) discard;
              vec3 s = uSunLocal;
              // Lit from above or below; seen from the other side, only what shines through.
              float lit = smoothstep(0.0, 0.05, abs(s.y)) * mix(0.25, 1.0, step(0.0, s.y * uViewLocal.y));
              // The globe's shadow: does the way to the Sun pass through it?
              float b = dot(vLocal, s);
              float c = dot(vLocal, vLocal) - 1.0;
              if (b < 0.0 && b * b > c) lit = 0.0;
              vec3 x = uSurface * uTransmit * uLit * ringBrightness(r) * lit * uPlanetExposure;
              float a = op * uFade;
              gl_FragColor = vec4(linearToSrgb(acesFilm(x)) * a, a);
            }
          `,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        })
      );
      ring.matrixAutoUpdate = false;
      ring.frustumCulled = false;
      ring.visible = false;
      group.add(ring);
    }
    return { def, uniforms, globe, ring };
  });

  const basis = new THREE.Matrix4();
  const toLocal = new THREE.Matrix4();
  const x = new THREE.Vector3();
  const z = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const toSun = new THREE.Vector3();
  const local = new THREE.Vector3();

  /**
   * planets: computeSky().planets, of `sky` (or anything drawn like them: a lumpy moon
   * comes with `axes`, { x, y }, its own x and y as world directions; see shapeOf). scale: how much bigger than true size to draw
   * them (see eyeScale), pxPerRad: the screen's pixels per radian. light(p):
   * { transmit: RGB, shown: bool, casters?: [moons], front?: in front of a planet's globe
   * filling the sky, dim?: the share of sunlight reaching it
   * (a moon in its planet's shadow) } for a planet, where each moon is
   * { offsetAU (from the planet, world frame), def: { radiusKm, albedo, color } }. Returns how far each one has
   * turned from a point into a disc (0 to 1), for fading the points out.
   */
  function update(planets, sky, { scale: k, pxPerRad, exposure, light }) {
    return planets.map((p, i) => {
      const d = discs[i];
      const angR = p.angularRadius * k;
      const fade = discFade(angR, pxPerRad);
      const { shown, transmit, casters = [], dim = 1, front = false } = fade > 0 ? light(p) : { shown: false };
      d.globe.visible = shown;
      if (d.ring) d.ring.visible = shown;
      if (!shown) return 0;

      // A frame with y up the planet's axis.
      if (p.axes) {
        x.copy(p.axes.x);
        pole.copy(p.axes.y);
      } else {
        planetPole(p.id, sky, pole);
        x.crossVectors(pole, p.dir);
        if (x.lengthSq() < 1e-8) x.set(1, 0, 0).cross(pole);
        x.normalize();
      }
      z.crossVectors(x, pole);
      basis.makeBasis(x, pole, z);
      toLocal.copy(basis).transpose();
      const at = front ? FRONT_DISTANCE : PLANET_DISTANCE;
      const r = Math.tan(angR) * at;
      pos.copy(p.dir).multiplyScalar(at);
      const [sx, sy, sz] = shapeOf(d.def);
      scale.set(r * sx, r * sy * (1 - (d.def.flattening ?? 0)), r * sz);
      d.globe.matrix.copy(basis).scale(scale).setPosition(pos);
      d.globe.matrixWorldNeedsUpdate = true;
      if (d.ring) {
        d.ring.matrix
          .copy(basis)
          .scale(scale.set(r, r, r))
          .setPosition(pos);
        d.ring.matrixWorldNeedsUpdate = true;
      }
      const transit = p.dist < sky.sun.dist && p.dir.angleTo(sky.sun.dir) < NEAR_SUN;
      d.globe.renderOrder = transit ? IN_FRONT_OF_SUN : BEHIND_SUN;
      if (d.ring) d.ring.renderOrder = d.globe.renderOrder + 0.1;

      const u = d.uniforms;
      toSun.copy(sky.sun.vecAU).sub(p.vecAU);
      const sunDist = toSun.length();
      u.uSunLocal.value.copy(toSun).divideScalar(sunDist).applyMatrix4(toLocal);
      u.uViewLocal.value.copy(p.dir).negate().applyMatrix4(toLocal);
      // A face square-on to the Sun: albedo × sunlight there ÷ π.
      const L = (d.def.albedo * SUN_ILLUMINANCE) / (sunDist * sunDist) / Math.PI;
      u.uLit.value = L * dim;
      u.uTransmit.value.fromArray(transmit);
      // As with the Moon, the eye adapts to the bright disc it's looking at.
      u.uPlanetExposure.value = Math.min(exposure, 0.9 / L);
      u.uFade.value = fade;
      u.uSunAngle.value = SUN_RADIUS_KM / (sunDist * AU_KM);
      const planetAU = d.def.radiusKm / AU_KM;
      const lumOf = (c) => lum(c) || 1;
      for (let j = 0; j < MAX_CASTERS; j++) {
        const m = casters[j];
        const look = u.uCasterLook.value[j];
        if (!m) {
          look.w = 0;
          continue;
        }
        const c = local.copy(m.offsetAU).applyMatrix4(toLocal).divideScalar(planetAU);
        u.uCasters.value[j].set(c.x, c.y, c.z, m.def.radiusKm / d.def.radiusKm);
        // Its colour, as bright next to the planet's as its albedo is.
        const k = m.def.albedo / d.def.albedo / lumOf(m.def.color);
        look.set(m.def.color[0] * k, m.def.color[1] * k, m.def.color[2] * k, 1);
      }
      // In front of the Sun, it's seen against the dazzling disc (exposed as in createSun), so it's black.
      u.uSkyExposure.value = exposure;
      u.uSunSkyExposure.value = transit ? Math.min(exposure, 4 / SUN_LUMINANCE) : exposure;
      u.uSunWorld.value.copy(sky.sun.dir);
      u.uSunCos.value = Math.cos(sky.sun.angularRadius * k);
      return fade;
    });
  }

  return { group, update };
}

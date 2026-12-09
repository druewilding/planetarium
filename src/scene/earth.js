// The Earth seen from above (or from the Moon), and the other worlds seen from above them:
// drawn into the sky like everything else, so the stars, the labels and the
// lines all stay where they are as you rise.
//
// It's a shell around the viewer (in front of the sky, the Sun and the Moon),
// and each pixel works out where its line of sight meets the Earth: exactly, so
// the horizon stays smooth however low you are. Brightness is in cd/m² like the
// rest of the sky, so the eye adapts to it the same way.

import * as THREE from "three";

import { EARTH_RADIUS_KM, SUN_RADIUS_KM } from "../constants.js";
import { patchFor, patchLayers } from "../earthpatch.js";
import { RING_AIR, RING_AUREOLE, RING_BEND, RING_GRAZING } from "../eclipses.js";
import { equatorKm, globeRadiusKm, WORLDS } from "../worlds.js";
import { SUN_LUMINANCE } from "./bodies.js";
import { createEarthPatch } from "./earthpatch.js";
import { RING_LOOKUP, RING_UNIFORMS } from "./rings.js";

// In front of the Sun (990), the Moon (980) and the stars, behind the ground (900).
// The Moon's is nearer: up above it, it's in front of the Earth. So is any moon you
// can stand on: up above Phobos or Io, it's in front of Mars or Jupiter, which are
// further back (915), except Charon up above Pluto's far side, moved out to 917 in
// main.js (BEHIND_PLANET_SHELL). (Any other world's is the Moon's: no other is ever
// drawn with another beyond it.)
const shellOrder = (world) => (world === "earth" ? 920 : WORLDS[world].moons ? 915 : 910);
// The Moon's lit surface, as in bodies.js: the full Moon's average luminance, in full sunlight.
const FULL_MOON_LUMINANCE = 2500;
const SUNLIGHT = 127000; // lux at 1 AU
// How much brighter the Moon's earthlit side looks than it is, beside its sunlit side
// (see the shader).
const EARTHSHINE_SEEN = 400;
// The haze over a world's clouds: its colour (as bright as white), how bright it is
// where you see the most of it (a share of the sunlight a white surface would send
// back), how thick it is (km, as if it were all at its densest), how fast it thins
// above them (km, by e), and how high it shows above their edge (km). Over Venus's,
// a bright haze of tiny droplets, a little yellow; over Jupiter's, a thin, dim one.
const HAZES = {
  venus: { colour: "vec3(1.0, 0.96, 0.86)", bright: 0.3, km: 6, scale: 4.5, reach: 60 },
  jupiter: { colour: "vec3(0.96, 0.93, 0.86)", bright: 0.06, km: 3, scale: 20, reach: 250 },
  // (Over Saturn's, thicker and yellower, and spread higher in its weaker pull.)
  saturn: { colour: "vec3(1.0, 0.93, 0.78)", bright: 0.1, km: 6, scale: 40, reach: 450 },
  // (Over Uranus's, a thin, pale blue-green one: its clouds are hardly marked, so the
  // billows close up are fainter too.)
  uranus: { colour: "vec3(0.85, 0.96, 1.0)", bright: 0.06, km: 3, scale: 26, reach: 250, billows: 0.1 },
  // (Over Neptune's, much the same, a little bluer: its few bright clouds come and go.)
  neptune: { colour: "vec3(0.82, 0.92, 1.0)", bright: 0.06, km: 3, scale: 20, reach: 250, billows: 0.12 },
  // (Over Titan's, the top of its own haze, thinning slowly in its weak pull, with a bluer
  // layer high above it: see titanair.js.)
  titan: { colour: "vec3(0.85, 0.82, 0.8)", bright: 0.15, km: 30, scale: 60, reach: 500 },
};
// The moons whose shadows can fall on it (Jupiter's big four: see setCasters).
const CASTERS = 4;

// The Sun's face (cd/m², GLSL): `mu`, the cosine of how far from straight down you're
// looking at it (1 in the middle of its face, 0 at its edge), darker and redder towards the
// edge (as measured, more so in blue); and its granules, cells of hot gas welling up, about
// 1,300 km across, bright in the middle and dark in the lanes between, at a point q on it
// (in its radii), a share to brighten or darken it by: fading in once they're a few
// pixels across (`kmPx`: how many km a pixel spans there), with the faint, broad
// mottling of bigger cells (about 30,000 km across) under them.
const GLOWING = /* glsl */ `
  vec3 sunFace(float mu) {
    // (A little warm: shown beside the screen's own white, pure white would look grey.)
    return ${SUN_LUMINANCE.toExponential(4)} * vec3(1.0, 0.94, 0.84) * (vec3(0.45, 0.33, 0.2) + vec3(0.55, 0.67, 0.8) * mu);
  }
  vec3 cellHash(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453);
  }
  float granulation(vec3 q, float kmPx) {
    vec3 x = q * ${(SUN_RADIUS_KM / 1300).toFixed(2)};
    vec3 i = floor(x);
    vec3 f = fract(x);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int a = -1; a <= 1; a++)
      for (int b = -1; b <= 1; b++)
        for (int c = -1; c <= 1; c++) {
          vec3 o = vec3(float(a), float(b), float(c));
          vec3 r = o + cellHash(i + o) - f;
          float dd = dot(r, r);
          if (dd < d1) {
            d2 = d1;
            d1 = dd;
          } else if (dd < d2) d2 = dd;
        }
    float lane = smoothstep(0.0, 0.12, sqrt(d2) - sqrt(d1)); // (0 in the dark lanes)
    float cell = mix(-0.35, 0.2 - 0.4 * d1, lane);
    float seen = 1.0 - smoothstep(0.12, 0.45, kmPx / 1300.0);
    float broad = noise3(q * ${(SUN_RADIUS_KM / 30000).toFixed(2)}) - 0.5;
    return seen * cell + 0.06 * broad * (1.0 - smoothstep(0.2, 0.6, kmPx / 30000.0));
  }
`;

/**
 * `world`: "earth", or another ("moon", "mercury", "venus", "mars", "phobos", "deimos", "jupiter", "io", "europa", "ganymede", "callisto", "saturn", or one of its moons, "uranus", or one of its moons, "neptune", "triton", "pluto", "charon", or "sun", glowing with its own light), drawn plainly from
 * one map, with no air of its own (pass it `map` and its `mapMean`, as for the Moon in
 * bodies.js, or later, with setMap). Venus, Jupiter and Saturn are drawn as the top of their
 * clouds, and Titan as the top of its haze, the globe you see from above them. (Mars's thin, dusty air isn't drawn from above yet.)
 */
export function createEarth(shared, glsl, { world = "earth", map = null, mapMean = 1 } = {}) {
  // (Only the Earth's air is drawn here, with its own maps.)
  const airless = world !== "earth";
  const { companion } = WORLDS[world];
  // (Venus and Jupiter: the globe is the top of the clouds, with a haze over them. See the limb, below.)
  const cloudy = !!WORLDS[world].clouds;
  const haze = HAZES[world] ?? HAZES.venus;
  // (Its size across the equator: Jupiter, squashed by its turning, is narrower through
  // its poles by `squash`. Lit as a ball of gas, darker towards its edge, and with its
  // moons' shadows on it.)
  const radiusKm = equatorKm(world);
  const squash = WORLDS[world].poleKm ? WORLDS[world].poleKm / radiusKm : 1;
  const giant = squash < 1;
  // (Saturn and Uranus: their rings' shadow falls across their clouds. See scene/rings.js.
  // And, near their equinoxes, across some of their moons: see setRingsOf in satellites.js.)
  const ringed = !!WORLDS[world].rings;
  const ringedPlanet = !!WORLDS[WORLDS[world].orbits?.toLowerCase()]?.rings;
  // (The Sun: it shines with its own light, granulated, darker and redder towards its
  // edge, with the faint corona round it. See glowing, below.)
  const glowing = !!WORLDS[world].star;
  // What can cover the Sun from it: the Moon from the Earth, the Earth from the Moon,
  // Mars from Phobos and Deimos, Jupiter from Io (its clouds' top, not its core). (Nothing
  // from Mercury: it has no moon.)
  const shade = WORLDS[world].orbits ?? companion;
  const otherKm = shade ? globeRadiusKm(shade.toLowerCase()) : 0;
  const uniforms = {
    ...shared,
    ...(ringed ? RING_UNIFORMS[WORLDS[world].planet] : ringedPlanet ? RING_UNIFORMS[WORLDS[world].orbits] : {}),
    uRingAxes: { value: new THREE.Matrix3() }, // (a ringed planet's moon) world frame → the planet's own axes
    uDay: { value: null },
    uNight: { value: null },
    uOcean: { value: null },
    uReady: { value: 0 },
    uEarthDir: { value: new THREE.Vector3(0, -1, 0) }, // from you to the Earth's centre
    uHeight: { value: 0 }, // above the ground, in Earth radii
    uToEarth: { value: new THREE.Matrix3() }, // view frame → the Earth's own axes
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunE: { value: 0 }, // sunlight on the Earth, lux
    uSunFull: { value: 0 }, // the same, with nothing in front of the Sun (for the red ring)
    uTrueHeight: { value: 0 }, // how high you really are, in its radii (it may be drawn bigger)
    uSunDist: { value: 23455 }, // to the Sun, in Earth radii
    uMoonPos: { value: new THREE.Vector3(0, 0, 60) }, // the other one (Moon or Earth), from this one's centre, in its radii
    uAirGlow: { value: 1 }, // 1 while you're in the air and the sky glows around you, 0 in space
    uAirless: { value: airless ? 1 : 0 },
    uTexScale: { value: 1 / mapMean },
    uMapSize: { value: new THREE.Vector2(2048, 1024) },
    uEarthshine: { value: 0 }, // light from the Earth on the Moon's night side, lux (or Mars's, on its moons)
    // Where that light comes from (world frame): none, and it's taken as from you, as the
    // Earth's nearly is, seen from near it.
    uShineDir: { value: new THREE.Vector3() },
    // How much brighter it's shown than it is (see EARTHSHINE_SEEN): Mars's light on its
    // moons is bright enough to show as it is.
    uShineSeen: { value: EARTHSHINE_SEEN },
    uStarlit: { value: 0 }, // how bright its night side is, lit by the stars (cd/m², as seen: Venus's clouds)
    // The eye adapts to a bright globe in a dark sky, as to the Moon from the Earth:
    // how much to dim it by (1, when it's what the eye's adapted to anyway).
    uLocal: { value: 1 },
    // Fading in (0…1): a world you're flying to, taking over from its point of light.
    uAlpha: { value: 1 },
    // The sharp patch close up (see earthpatch.js): its top-left tile, how many across,
    // and how many tiles round the world at its zoom.
    uPatchDay: { value: null },
    uPatchNight: { value: null },
    uPatch: { value: new THREE.Vector4(0, 0, 8, 256) },
    uPatchOn: { value: 0 },
    // Moons that can shade it: each one's centre from its own (world frame, in its radii),
    // and its radius (the same), or a radius of 0 for none.
    uCasters: { value: Array.from({ length: CASTERS }, () => new THREE.Vector4()) },
  };
  if (glowing) uniforms.uReady.value = 1; // (no map to wait for)
  if (map) {
    uniforms.uDay.value = map;
    uniforms.uReady.value = 1;
    uniforms.uMapSize.value.set(map.image.width, map.image.height);
  }
  // What the Earth and the glow of the air above its edge (see limb, below) share:
  // the uniforms, and each pixel's line of sight.
  const HEAD = /* glsl */ `
      ${glsl.DISPLAY}
      ${glsl.SKY_LOOKUP}
      uniform sampler2D uDay;
      uniform sampler2D uNight;
      uniform sampler2D uOcean;
      uniform float uReady;
      uniform vec3 uEarthDir;
      uniform float uHeight;
      uniform mat3 uToEarth;
      uniform vec3 uSunDir;
      uniform float uSunE;
      uniform float uSunFull;
      uniform float uTrueHeight;
      uniform float uSunDist;
      uniform vec3 uMoonPos;
      uniform float uAirless;
      uniform float uTexScale;
      uniform vec2 uMapSize;
      uniform float uEarthshine;
      uniform vec3 uShineDir;
      uniform float uShineSeen;
      uniform float uStarlit;
      uniform float uLocal;
      uniform float uAlpha;
      uniform vec4 uCasters[${CASTERS}];

      // How much of the Sun shows from a point p on the Earth (in Earth radii, from
      // its centre): where the Moon covers it, that's the Moon's shadow. The
      // overlap of the two discs, as in astro.js sunVisibleFraction.
      float sunPast(vec3 p, vec3 other, float radius) {
        vec3 s = uSunDir * uSunDist - p;
        vec3 m = other - p;
        if (dot(s, m) <= 0.0) return 1.0;
        float rs = ${(SUN_RADIUS_KM / radiusKm).toFixed(4)} / length(s);
        float rm = radius / length(m);
        float d = atan(length(cross(s, m)), dot(s, m)); // (keeps its precision at small angles)
        if (d >= rs + rm) return 1.0;
        if (d <= rm - rs) return 0.0; // total
        if (d <= rs - rm) return 1.0 - (rm * rm) / (rs * rs); // annular
        float a1 = rs * rs * acos(clamp((d * d + rs * rs - rm * rm) / (2.0 * d * rs), -1.0, 1.0));
        float a2 = rm * rm * acos(clamp((d * d + rm * rm - rs * rs) / (2.0 * d * rm), -1.0, 1.0));
        float a3 = 0.5 * sqrt(max(0.0, (-d + rs + rm) * (d + rs - rm) * (d - rs + rm) * (d + rs + rm)));
        return 1.0 - (a1 + a2 - a3) / (3.14159265 * rs * rs);
      }
      ${ringed || ringedPlanet ? RING_LOOKUP : ""}
      uniform mat3 uRingAxes;
      float sunShowing(vec3 p) {
        float shown = sunPast(p, uMoonPos, ${(otherKm / radiusKm).toFixed(6)});
        ${
          ringed
            ? `// Under the rings' shadow: the light that gets through them, slantwise (e^-tau/mu).
        // (Averaged over however much of them a pixel's shadow spans.)
        vec3 pl = uToEarth * p;
        vec3 sl = uToEarth * uSunDir;
        float mu0 = max(abs(sl.z), 1e-4);
        float t = -pl.z / (sl.z == 0.0 ? 1e-9 : sl.z);
        float r = length(pl.xy + t * sl.xy) * ${radiusKm.toFixed(1)};
        float span = min(fwidth(r), 20000.0);
        if (t > 0.0) {
          vec3 look;
          shown *= pow(ringsOver(r - 0.5 * span, r + 0.5 * span, look), 1.0 / mu0);
        }`
            : ""
        }
        ${
          ringedPlanet
            ? `// Its planet's rings' shadow: as on Saturn's clouds, above, from the planet's middle
        // (uMoonPos) and along its pole.
        vec3 pl = uRingAxes * (p - uMoonPos) * ${radiusKm.toFixed(1)};
        vec3 sl = uRingAxes * uSunDir;
        float mu0 = max(abs(sl.z), 1e-4);
        float t = -pl.z / (sl.z == 0.0 ? 1e-9 : sl.z);
        float r = length(pl.xy + t * sl.xy);
        float span = min(fwidth(r), 20000.0);
        if (t > 0.0) {
          vec3 look;
          shown *= pow(ringsOver(r - 0.5 * span, r + 0.5 * span, look), 1.0 / mu0);
        }`
            : ""
        }
        ${
          giant
            ? `for (int i = 0; i < ${CASTERS}; i++)
          if (uCasters[i].w > 0.0) shown *= sunPast(p, uCasters[i].xyz, uCasters[i].w);`
            : ""
        }
        return shown;
      }
      uniform float uAirGlow;
      ${glsl.LINE_OF_SIGHT}

      const float PI = 3.14159265359;
      const vec3 HAZE = ${haze.colour};

      // A squashed globe (Jupiter): the line of sight d, from you, \`k\` of its equator's
      // radius from its centre, in its own axes, stretched along its pole so the globe's a
      // ball of radius 1 (and so are the shells of air over it, near enough). Returns how
      // far along d (in its radii) it comes closest to the centre, and that closest
      // point; or, with \`hitIt\`, where it first meets the globe (-1 if it misses).
      vec3 stretched(vec3 v) { return vec3(v.xy, v.z / ${squash.toFixed(6)}); }
      // Smooth noise in 3D, from 0 to 1 (value noise, from a hash of each cell's corners).
      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
          f.z);
      }
      // Cloud finer than the map, at a point q on the globe (in its radii): a share to
      // brighten or darken it by. Waves from 400 km down to a few km, each fading in as it
      // grows past a few pixels (\`kmPx\`: how many km a pixel spans there), and all of it
      // gone once the map's own pixels are smaller than the screen's.
      float billows(vec3 q, float kmPx) {
        float sum = 0.0;
        float wave = 400.0;
        float amp = 1.0;
        for (int i = 0; i < 5; i++) {
          float seen = 1.0 - smoothstep(0.15, 0.5, kmPx / wave);
          if (seen > 0.0) sum += seen * amp * (noise3(q * (${radiusKm.toFixed(1)} / wave) + float(i) * 7.13) - 0.5);
          wave /= 2.6;
          amp *= 0.7;
        }
        return ${(haze.billows ?? 0.3).toFixed(2)} * sum * (1.0 - smoothstep(30.0, 80.0, kmPx));
      }
      vec3 unstretched(vec3 v) { return vec3(v.xy, v.z * ${squash.toFixed(6)}); }
      ${glowing ? GLOWING : ""}
      float alongTo(vec3 d, float k, bool hitIt, out vec3 at) {
        vec3 o = stretched(uToEarth * (-uEarthDir * k));
        vec3 v = stretched(uToEarth * d);
        float a = dot(v, v);
        float b = dot(o, v) / a;
        if (!hitIt) {
          at = o - v * b;
          return -b;
        }
        float c = (dot(o, o) - 1.0) / a;
        float disc = b * b - c;
        at = vec3(0.0);
        if (disc <= 0.0 || b >= 0.0) return -1.0;
        float t = -b - sqrt(max(disc, 0.0));
        at = o + v * t; // (on the unit ball)
        return t;
      }
  `;
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      ${glsl.PROJECTION}
      varying vec3 vClip;
      void main() {
        gl_Position = projectView(modelViewMatrix * vec4(position, 1.0));
        vClip = gl_Position.xyw;
      }
    `,
    fragmentShader: /* glsl */ `
      ${HEAD}
      // Close up, one pixel of a map covers many of the screen, and plain (bilinear)
      // filtering shows them as squares, which the city lights make worse. There,
      // a smooth (cubic B-spline) filter instead, from four bilinear lookups (only
      // there: it's four times the work). gx, gy: uv's gradients across the screen.
      vec4 smoothly(sampler2D map, vec2 uv, vec2 gx, vec2 gy) {
        vec2 MAP = uMapSize;
        vec2 st = uv * MAP - 0.5;
        vec2 i = floor(st);
        vec2 f = st - i;
        vec2 f2 = f * f;
        vec2 f3 = f2 * f;
        vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
        vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
        vec2 w3 = f3 / 6.0;
        vec2 g0 = w0 + w1;
        vec2 g1 = 1.0 - g0;
        vec2 h0 = (i - 0.5 + w1 / g0) / MAP;
        vec2 h1 = (i + 1.5 + w3 / g1) / MAP;
        return g0.y * (g0.x * textureGrad(map, vec2(h0.x, h0.y), gx, gy) + g1.x * textureGrad(map, vec2(h1.x, h0.y), gx, gy))
             + g1.y * (g0.x * textureGrad(map, vec2(h0.x, h1.y), gx, gy) + g1.x * textureGrad(map, vec2(h1.x, h1.y), gx, gy));
      }
      // How fast a map's position changes across a pixel, at most \`most\`. Right at
      // the Earth's edge the next pixel over isn't on it at all, and the change comes
      // out huge: the blurriest mipmap, the whole map's average (dark, mostly sea),
      // would show as dark specks all along the edge.
      vec2 capped(vec2 g, float most) {
        float l = length(g);
        return l > most ? g * (most / l) : g;
      }
      // The city lights in Black Marble: the warm glow of lamps, without the faint
      // moonlit blue of the land, ice and sea behind them (in which blue is always well
      // above red; in the lights, red is at least as strong).
      float lightsIn(vec3 c) {
        return max(0.0, c.r - 0.62 * c.b) / 0.45;
      }
      uniform sampler2D uPatchDay;
      uniform sampler2D uPatchNight;
      uniform vec4 uPatch;
      uniform float uPatchOn;
      vec4 mapAt(sampler2D map, vec2 uv, vec2 gx, vec2 gy, bool close) {
        return close ? smoothly(map, uv, gx, gy) : textureGrad(map, uv, gx, gy);
      }
      // The whole map's average (its smallest mipmap).
      vec4 average(sampler2D map) {
        return textureLod(map, vec2(0.5), 20.0);
      }
      void main() {
        vec3 d = lineOfSight();
        // Where the line of sight meets a sphere of radius 1, centred 1 + h away.
        // (c is written as h(2 + h), not k² − 1, to keep precision close to the ground.)
        float k = 1.0 + uHeight;
        float b = dot(d, uEarthDir) * k;
        float c = uHeight * (2.0 + uHeight);
        float disc = b * b - c;
        if (disc <= 0.0 || b <= 0.0) discard;
        // (Clamped: a pixel just off the edge still works this out for its neighbours'
        // derivatives, and the square root of a negative number would spoil them,
        // speckling the edge.)
        float hit = b - sqrt(max(disc, 0.0));
        vec3 n = normalize(d * hit - uEarthDir * k);
        // (On the map, latitudes are from its centre: on a squashed globe, not square to its surface.)
        vec3 p = uToEarth * n;
        ${
          giant
            ? `vec3 ball;
        hit = alongTo(d, k, true, ball);
        if (hit < 0.0) discard;
        vec3 q = unstretched(ball);
        p = normalize(q);
        n = normalize(vec3(q.xy, q.z / ${(squash * squash).toFixed(6)}) * uToEarth); // (its surface's slope, to the world frame)`
            : ""
        }

        ${
          glowing
            ? `// The Sun's face: as bright as it is, darker and redder towards its edge, with its
        // granules close up.
        float mu = max(dot(n, -d), 0.0);
        vec3 S = sunFace(mu) * (1.0 + granulation(p, length(fwidth(p)) * ${radiusKm.toFixed(1)}));
        gl_FragColor = vec4(display(S * uLocal).rgb, uAlpha);
        return;`
            : ""
        }
        // On the maps: 180° W at the left edge, the North Pole at the top. Where the
        // edges meet the longitude jumps, which smears a seam; shifting it half a turn
        // moves the jump elsewhere, so use whichever doesn't jump at this pixel.
        float u = 0.5 + atan(p.y, p.x) / (2.0 * PI);
        float u2 = fract(u + 0.5) - 0.5;
        if (fwidth(u2) < fwidth(u) - 0.001) u = u2;
        vec2 uv = vec2(u, 0.5 + asin(clamp(p.z, -1.0, 1.0)) / PI);

        // Where this is on the sharp patch, if it's on it: in Web Mercator, as its
        // tiles are, faded in from its edges.
        float lat = asin(clamp(p.z, -1.0, 1.0));
        float zs = uPatch.w;
        float dx = mod((atan(p.y, p.x) / (2.0 * PI) + 0.5) * zs - uPatch.x, zs);
        float dy = (0.5 - log(tan(PI / 4.0 + clamp(lat, -1.49, 1.49) / 2.0)) / (2.0 * PI)) * zs - uPatch.y;
        vec2 pu = vec2(dx, uPatch.z - dy) / uPatch.z;
        vec2 pgx = capped(dFdx(pu), 0.02);
        vec2 pgy = capped(dFdy(pu), 0.02);
        float edge = min(min(dx, uPatch.z - dx), min(dy, uPatch.z - dy)) / uPatch.z;
        float inPatch = uPatchOn * step(abs(lat), 1.4835) * smoothstep(0.0, 0.06, edge);

        // Low down, a pixel of the map spans far more than a pixel of screen: blur it
        // (a coarser mipmap) rather than show its squares.
        float km = uHeight * ${radiusKm.toFixed(1)};
        float blur = clamp(6.0 - log2(max(km, 0.01) / 2.0), 0.0, 9.0);
        // Lower still, the maps (about 20 km a pixel) just smear into blotches: the
        // land, and the city lights (later, being starker), only come in once you're
        // high enough to see them as a whole. Until then, the Earth's average colour.
        // (With the patch up close, the rest of the view is round towards the horizon,
        // where the map's squashed and no longer looks blotchy.)
        float detail = max(smoothstep(200.0, 2500.0, km), uPatchOn);
        float cities = max(smoothstep(1000.0, 5000.0, km), uPatchOn);
        // (Worked out here, where every pixel does it, for the lookups below, which
        // only some pixels need.)
        vec2 gx = capped(dFdx(uv), 0.01) * exp2(blur);
        vec2 gy = capped(dFdy(uv), 0.01) * exp2(blur);
        bool close = max(length(gx * uMapSize), length(gy * uMapSize)) < 0.5; // a map pixel over two or more of the screen's

        float sun = dot(n, uSunDir);
        if (uAirless > 0.5) {
          // The Moon: grey rock with no air, lit as in bodies.js (Lommel–Seeliger, so
          // the full Moon looks flat), under the Earth's shadow in an eclipse, and
          // faintly by the Earth on its night side.
          vec3 rock = mapAt(uDay, uv, gx, gy, close).rgb;
          rock = rock * rock * uTexScale;
          ${
            giant
              ? `// Close up, finer than the map (about 110 km a pixel): billowing cloud, a few sizes
          // of it, each fading in once it's big enough on the screen to see.
          rock *= 1.0 + billows(q, length(fwidth(q)) * ${radiusKm.toFixed(1)});`
              : ""
          }
          float ci = max(sun, 0.0);
          float ce = max(dot(n, -d), 0.0);
          ${
            giant
              ? `// (A ball of gas and haze: darker towards its edge, as Minnaert's law has it, k = 0.9.)
          float ls = pow(ci, 0.9) * pow(max(ce, 0.02), -0.1);`
              : "float ls = 2.0 * ci / (ci + ce + 1e-4);"
          }
          float cm = dot(uShineDir, uShineDir) > 0.5 ? max(dot(n, uShineDir), 0.0) : ce; // (facing the Earth, or Mars)
          // (The earthshine as the eye sees it, beside the sunlit part: the eye adapts to the
          // two separately, as it does seeing the dark side of a crescent Moon from home,
          // so it's a faint glow wherever the Moon is in the view.)
          vec3 M = rock * ${(FULL_MOON_LUMINANCE / SUNLIGHT).toExponential()} * (uSunE * ls * sunShowing(${giant ? "q * uToEarth" : "n"}) + uEarthshine * cm * uShineSeen);
          // (By starlight, on the night side: as faint as the dark sky, whatever the eye's adapted to.)
          vec3 tone = rock / max(dot(rock, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
          vec3 N = tone * uStarlit * (1.0 - smoothstep(-0.1, 0.05, sun));
          vec3 C = M * uLocal + N;
          ${
            cloudy
              ? `// Venus: a haze of tiny droplets lies over its clouds. Towards the edge you see the
          // clouds through more and more of it, and they fade into it (as bright as the haze
          // just above the edge: see the limb), so the edge is soft.
          float graze = 1.0 - smoothstep(0.0, 0.25, ce);
          C = mix(C, HAZE * uSunE / PI * ${haze.bright.toFixed(2)} * smoothstep(-0.15, 0.1, sun) * uLocal, graze * graze);
          // And close above them, the far floor fades into the haze along the horizon, as the
          // sky's own: the more of it the line of sight crosses (all of it, low and far).
          float dist = hit * ${radiusKm.toFixed(1)}; // km to the clouds
          float slant = ${haze.km.toFixed(1)} / max(dot(n, -d), 0.02); // km of haze above that spot, along the line of sight
          float haze = (1.0 - exp(-min(dist, slant) / 25.0)) * uAirGlow;
          C = mix(C, skyAt(normalize(vec3(d.x, 0.003, d.z))), haze);`
              : ""
          }
          gl_FragColor = vec4(display(C).rgb, uAlpha);
          return;
        }
        // Under the Moon's shadow, less: squared, so the soft outer shadow (where the
        // Sun is partly covered) reads as clearly as it does in photos from space.
        float shown = sunShowing(n);
        shown *= shown;
        float lit = smoothstep(-0.1, 0.2, sun);
        vec3 day = average(uDay).rgb;
        if (detail > 0.0 && sun > -0.1) day = mix(day, mapAt(uDay, uv, gx, gy, close).rgb, detail);
        if (inPatch > 0.0 && sun > -0.1) {
          // (Premultiplied: where a tile hasn't come, it's see-through.)
          vec4 t = textureGrad(uPatchDay, pu, pgx, pgy);
          day = mix(day, t.rgb / max(t.a, 1e-3), inPatch * t.a);
        }
        // (Blue Marble's colours are stretched to look good on screen: close up, scaled
        // back so the Sahara, the brightest land, sends back about two fifths of the
        // light. From far off, brighter, for the clouds it doesn't show, which make the
        // real Earth a bright thing in the Moon's sky.)
        float far = smoothstep(2000.0, 20000.0, km);
        vec3 albedo = pow(day, vec3(2.2)) * mix(0.55, 0.9, far);
        // The sea, which Blue Marble shows almost black: deep water sends back a little
        // dark blue.
        float ocean = average(uOcean).r;
        if (detail > 0.0) ocean = mix(ocean, mapAt(uOcean, uv, gx, gy, close).r, detail);
        albedo += ocean * vec3(0.012, 0.028, 0.055);
        vec3 L = albedo * uSunE / PI * max(sun, 0.0) * lit * shown;
        // The Sun's reflection off the sea.
        vec3 r = reflect(-uSunDir, n);
        float glint = pow(max(dot(r, -d), 0.0), 80.0) * lit;
        if (glint > 0.0) L += ocean * glint * uSunE * 0.004 * shown;
        // City lights where it's dark, without the map's dim blue land behind them.
        float dark = 1.0 - smoothstep(-0.12, 0.04, sun);
        float cityLight = 0.0; // how much of what's seen here is city lights
        if (dark > 0.0) {
          float lights = cities > 0.0 ? lightsIn(mapAt(uNight, uv, gx, gy, close).rgb) * cities : 0.0;
          if (inPatch > 0.0) {
            vec4 t = textureGrad(uPatchNight, pu, pgx, pgy);
            lights = mix(lights, lightsIn(t.rgb / max(t.a, 1e-3)), inPatch * t.a);
          }
          // As the eye sees them: the brightest city centres well up the scale, whatever
          // it's adapted to (with a sunlit crescent in view, the lights at their true
          // brightness would vanish; in the dark, they'd glare as flat blobs).
          float glow = 0.65 / max(uExposure, 1e-6);
          vec3 city = pow(min(lights, 1.2), 2.2) * vec3(1.0, 0.72, 0.42) * glow * dark;
          cityLight = dot(city, vec3(1.0)) / max(dot(L + city, vec3(1.0)), 1e-9);
          L += city;
        }
        // The air: blue haze, strongest towards the edge on the day side.
        float rim = pow(1.0 - max(dot(n, -d), 0.0), 4.0);
        L += vec3(0.25, 0.45, 1.0) * uSunE / PI * mix(0.015, 0.04, far) * (0.2 + 1.5 * rim) * smoothstep(-0.2, 0.3, sun) * shown;
        L = mix(vec3(0.02, 0.025, 0.04) * uSunE / PI * 0.05, L, uReady);
        // Looking through the air: the land fades into the haze along the horizon,
        // the more air the line of sight crosses (all of it near the ground; from
        // space, just the layer near the surface, thicker towards the edge).
        float dist = hit * ${radiusKm.toFixed(1)}; // km to the ground
        float slant = 8.0 / max(dot(n, -d), 0.03); // km of dense air above that spot, along the line of sight
        float haze = (1.0 - exp(-min(dist, slant) / 150.0)) * uAirGlow;
        L = mix(L, skyAt(normalize(vec3(d.x, 0.003, d.z))), haze);
        gl_FragColor = vec4(display(L * uLocal, uScotopic * (1.0 - cityLight)).rgb, uAlpha);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });
  material.extensions = { derivatives: true };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(shellOrder(world), 96, 48), material);
  mesh.renderOrder = -5; // after the sky, before everything it hides
  mesh.frustumCulled = false;
  mesh.visible = false;

  // ---- The air above the Earth's edge ----
  // From space the air shows as a thin glowing band along the edge: bright and pale
  // right down by the ground, where the line of sight crosses the most air, deepening
  // to blue and fading out within a few tens of kilometres (the air thins by about e
  // every 8 km). Orange where the line of sight passes over the sunset, and on the
  // night side only the faint green airglow, about 95 km up. It's added over
  // whatever's behind, as light, so the stars still show through.
  if (cloudy) {
    // ---- The haze above Venus's clouds ----
    // Seen from outside, a soft, bright band along the edge: right by the clouds' top the
    // line of sight skims through so much haze that it's as bright as it gets, and it
    // fades out within a few tens of kilometres (the haze thins by about e every 4.5 km).
    // Warmer where it passes over the sunset; nothing on the night side.
    const limb = new THREE.Mesh(
      mesh.geometry,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: material.vertexShader,
        fragmentShader: /* glsl */ `
          ${HEAD}
          void main() {
            vec3 d = lineOfSight();
            float k = 1.0 + uHeight;
            float b = dot(d, uEarthDir) * k;
            if (b <= 0.0${giant ? "" : " || b * b > uHeight * (2.0 + uHeight)"}) discard; // (behind you, or on it)
            float above = (sqrt(max(k * k - b * b, 0.0)) - 1.0) * ${radiusKm.toFixed(1)}; // km over the clouds, at its lowest
            vec3 under = normalize(d * b - uEarthDir * k);
            ${
              giant
                ? `// (Over a squashed globe: its height over the stretched ball, near enough.)
            vec3 low;
            alongTo(d, k, false, low);
            above = (length(low) - 1.0) * ${radiusKm.toFixed(1)};
            under = normalize(unstretched(low) * uToEarth);
            if (above <= 0.0) discard; // (on it)`
                : ""
            }
            if (above > ${haze.reach.toFixed(1)}) discard;
            float sunUp = dot(under, uSunDir);
            float tau = 20.0 * exp(-above / ${haze.scale.toFixed(1)}); // how much haze it skims through
            vec3 colour = mix(vec3(1.0, 0.72, 0.42), HAZE, smoothstep(0.0, 0.2, sunUp));
            vec3 L = colour * uSunE / PI * ${haze.bright.toFixed(2)} * (1.0 - exp(-tau)) * smoothstep(-0.15, 0.1, sunUp);
            // (Close above the clouds, in the haze yourself, the sky's glow is all around: none of this.)
            gl_FragColor = vec4(display(L * uLocal * (1.0 - uAirGlow)).rgb, uAlpha);
          }
        `,
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    limb.material.extensions = { derivatives: true };
    limb.renderOrder = -4.9;
    limb.frustumCulled = false;
    mesh.add(limb);
  }
  if (glowing) {
    // ---- The corona ----
    // The Sun's thin outer air, lit by it: about a millionth as bright as its face right by
    // its edge, fading fast further out (Baumbach's sums, along the line of sight, by how
    // close it passes the Sun's middle). Next to its face, the eye never sees it; looking
    // away, from close by, it's a faint glow all round. Added over whatever's behind.
    const limb = new THREE.Mesh(
      mesh.geometry,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: material.vertexShader,
        fragmentShader: /* glsl */ `
          ${HEAD}
          void main() {
            vec3 d = lineOfSight();
            float k = 1.0 + uHeight;
            float along = dot(d, uEarthDir) * k; // how far ahead it comes closest to the middle (radii)
            float rho = sqrt(max(k * k - along * along, 0.0)); // and how close
            if (along > 0.0 && rho < 1.0) discard; // (on its face)
            // (Looking away from it, the near half of that path is behind you: less of it.)
            float ahead = along > 0.0 ? 1.0 : 0.5 + 0.5 * tanh(1.5 * along / max(rho, 1.0));
            rho = max(rho, 1.0);
            float B = 1e-6 * (0.0532 * pow(rho, -2.5) + 1.425 * pow(rho, -7.0) + 2.565 * pow(rho, -17.0));
            vec3 L = vec3(1.0, 0.97, 0.92) * ${(SUN_LUMINANCE * 0.83).toExponential(4)} * B * ahead;
            gl_FragColor = vec4(display(L * uLocal).rgb, uAlpha);
          }
        `,
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    limb.material.extensions = { derivatives: true };
    limb.renderOrder = -4.9;
    limb.frustumCulled = false;
    mesh.add(limb);
  }
  if (!airless) {
    // The red ring: sunlight bent round the Earth's edge through its air, when the
    // Sun's behind it (from the Moon in a lunar eclipse). See eclipses.js, ringLight.
    // Worked out at the Earth's true size (from the Moon it's drawn bigger), for the
    // pixel at `above` km, `w` km of height across. The ring's far thinner than a pixel
    // (a few km; from the Moon, a hundredth of one), so its light is added up and
    // spread out as a bright star's is.
    const f = (x) => x.toExponential(4);
    const RING = /* glsl */ `
      vec3 ringTransmission(float h) {
        vec3 tau = vec3(${RING_AIR.rayleigh.map(f).join(", ")}) * ${f(RING_GRAZING)} * exp(-h / ${f(RING_AIR.scaleKm)})
          + ${f(RING_AIR.haze)} * exp(-h / ${f(RING_AIR.hazeScaleKm)});
        return exp(-tau);
      }
      // The ring's light from height h (bent by \`bend\`), per unit of bend, as a share of
      // the Sun's face: \`dist\` km away, the Sun \`sn\`, \`st\` off the line grazing the ground
      // (across it and along the edge), \`rs\` across.
      vec3 ringAt(float h, float bend, float dist, float sn, float st, float rs) {
        // Where its light comes from: this far across from the line grazing the ground.
        float p = h / dist - bend;
        float r2 = ((p - sn) * (p - sn) + st * st) / (rs * rs);
        if (r2 > ${(RING_AUREOLE.reach ** 2).toFixed(1)}) return vec3(0.0);
        // The Sun's face, darker towards its edge as it is, and the haze's glow round it.
        float face = r2 < 1.0 ? 1.0 - 0.6 * (1.0 - sqrt(1.0 - r2)) : ${f(RING_AUREOLE.glow)} * min(1.0, ${f(RING_AIR.haze)} * exp(-h / ${f(RING_AIR.hazeScaleKm)})) / r2;
        return ringTransmission(h) * face * ${f(RING_BEND.scaleKm)} / bend; // (dh/dbend)
      }
      vec3 bentSun(vec3 d, float above, float w) {
        if (uSunFull <= 0.0) return vec3(0.0);
        float k = 1.0 + uTrueHeight;
        if (k <= 1.0) return vec3(0.0); // (on the ground: no edge to see past)
        vec3 side = d - uEarthDir * dot(d, uEarthDir);
        if (dot(side, side) < 1e-12) return vec3(0.0);
        side = normalize(side);
        // The line of sight just grazing the ground, at true size, and across it, away from the Earth.
        float s = 1.0 / k;
        float c = sqrt(1.0 - s * s);
        vec3 dt = uEarthDir * c + side * s;
        vec3 n = side * c - uEarthDir * s;
        vec3 t = cross(dt, n);
        float dist = k * c * ${EARTH_RADIUS_KM.toFixed(1)}; // km to where it grazes
        // The Sun from you (not from the Earth's centre: from the Moon, that's half its width off).
        vec3 toSun = uSunDir * uSunDist + uEarthDir * k;
        float rs = ${(SUN_RADIUS_KM / EARTH_RADIUS_KM).toFixed(4)} / length(toSun);
        toSun = normalize(toSun);
        if (dot(toSun, dt) < cos(${f(RING_BEND.atGround)} + ${RING_AUREOLE.reach.toFixed(1)} * rs + 60.0 / dist)) return vec3(0.0);
        float sn = dot(toSun, n);
        float st = dot(toSun, t);
        // (Stepping evenly through how far each height bends the light, not through the
        // heights themselves: it all happens in the lowest few km.)
        float bendAt0 = ${f(RING_BEND.atGround)};
        // All the ring's light here, from the ground up to 60 km.
        float a0 = bendAt0;
        float a1 = bendAt0 * exp(-60.0 / ${f(RING_BEND.scaleKm)});
        vec3 total = vec3(0.0);
        for (int i = 0; i < 32; i++) {
          float bend = mix(a0, a1, (float(i) + 0.5) / 32.0);
          float h = -${f(RING_BEND.scaleKm)} * log(bend / bendAt0);
          vec3 light = ringAt(h, bend, dist, sn, st, rs);
          total += light;
        }
        // (As bright as the Sun's face: its light over its size, on average 0.8 of the middle's.)
        float sunL = uSunFull / (PI * rs * rs * 0.8);
        total *= (a0 - a1) / 32.0 * sunL;
        // Spread over a core about a pixel wide, with soft tails, from where each height
        // is: from orbit, the ring's several pixels deep. Squeezed first, by how bright the
        // line is all told (beyond what makes a one-pixel core as bright as the screen
        // shows), so where it's far brighter it looks a little wider, not a wide, flat band.
        float core = 0.7 * max(w, 1e-3);
        float most = 0.6 * PI * core / 2.0;
        float m = max(total.r, max(total.g, total.b)) * uExposure * uLocal;
        if (m < 1e-4 * most) return vec3(0.0); // (nothing to see)
        float squeeze = m > most ? most * (1.0 + log(m / most)) / m : 1.0;
        float spread = 5.0 * core;
        float h0 = max(above - spread, 0.0);
        float h1 = min(above + spread, 60.0);
        if (h1 <= h0) return vec3(0.0);
        float b0 = bendAt0 * exp(-h0 / ${f(RING_BEND.scaleKm)});
        float b1 = bendAt0 * exp(-h1 / ${f(RING_BEND.scaleKm)});
        vec3 sum = vec3(0.0);
        for (int i = 0; i < 32; i++) {
          float bend = mix(b0, b1, (float(i) + 0.5) / 32.0);
          float h = -${f(RING_BEND.scaleKm)} * log(bend / bendAt0);
          vec3 light = ringAt(h, bend, dist, sn, st, rs);
          float x = (h - above) / core;
          sum += light * 2.0 / (PI * core * (1.0 + x * x) * (1.0 + x * x));
        }
        return sum * (b0 - b1) / 32.0 * sunL * squeeze;
      }
    `;
    const limb = new THREE.Mesh(
      mesh.geometry,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: material.vertexShader,
        fragmentShader: /* glsl */ `
          ${HEAD}
          ${RING}
          void main() {
            vec3 d = lineOfSight();
            float k = 1.0 + uHeight;
            float b = dot(d, uEarthDir) * k; // how far along the line of sight it comes closest
            if (b <= 0.0) discard; // (behind you)
            float above = (sqrt(max(k * k - b * b, 0.0)) - 1.0) * ${EARTH_RADIUS_KM.toFixed(1)}; // km, at its lowest
            float w = fwidth(above); // (how many km of height this pixel spans)
            // (On the Earth itself, only the red ring's glow, spilling over its edge as glare does.)
            if (above > max(140.0, 60.0 + 5.0 * w) || above < -1.5 * w) discard;
            vec3 ring = bentSun(d, above, w);
            // It's as bright as the low Sun, far more than the screen can show, and the
            // display would roll it into white, as film does. The eye sees a bright deep
            // red light as red, though: keep it to as bright as the screen shows red.
            float over = max(ring.r, max(ring.g, ring.b)) * uExposure * uLocal;
            if (over > 0.6) ring *= 0.6 / over;
            if (above < 0.0 && over <= 0.0) discard;
            vec3 L = vec3(0.0);
            if (above >= 0.0) {
              vec3 under = normalize(d * b - uEarthDir * k);
              float sunUp = dot(under, uSunDir);
              float lit = smoothstep(-0.12, 0.1, sunUp) * sunShowing(under);
              float air = 4.0 * exp(-above / 8.0); // how much air it crosses, about
              vec3 colour = mix(vec3(0.12, 0.3, 1.0), vec3(0.85, 0.92, 1.0), 1.0 - exp(-0.4 * air));
              colour = mix(colour, vec3(1.0, 0.45, 0.15), 1.0 - smoothstep(0.0, 0.25, sunUp));
              L += colour * uSunE / PI * 0.06 * (1.0 - exp(-air)) * lit;
              L += vec3(0.35, 1.0, 0.45) * 0.015 * exp(-pow((above - 95.0) / 6.0, 2.0)) * (1.0 - lit);
            }
            // (In the air yourself, the sky's own glow is all around: none of this.
            // The ring's a bright light in the dark, so it keeps its colour.)
            vec3 c = display(L * uLocal * (1.0 - uAirGlow)).rgb;
            if (over > 0.0) c += display(ring * uLocal * (1.0 - uAirGlow), 0.0).rgb;
            gl_FragColor = vec4(c, uAlpha);
          }
        `,
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    limb.material.extensions = { derivatives: true };
    limb.renderOrder = -4.9;
    limb.frustumCulled = false;
    mesh.add(limb);
  }

  /**
   * Load the maps (the first time you rise). If they don't come (offline, say),
   * the Earth stays plain, and the next time you rise they're tried again.
   */
  let loading = null;
  let patch = null; // the sharp maps close up (see earthpatch.js), once the maps are loading
  function load(loadTextures, renderer) {
    if (!airless && !patch) {
      patch = createEarthPatch(renderer);
      uniforms.uPatchDay.value = patch.day;
      uniforms.uPatchNight.value = patch.night;
    }
    loading ??= loadTextures()
      .then((maps) => {
        for (const t of maps) {
          t.colorSpace = THREE.NoColorSpace;
          t.wrapS = THREE.RepeatWrapping; // see the seam note in the shader
          t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        }
        [uniforms.uDay.value, uniforms.uNight.value, uniforms.uOcean.value] = maps;
        uniforms.uMapSize.value.set(maps[0].image.width, maps[0].image.height);
        uniforms.uReady.value = 1;
        if (!airless) albedo = albedoGrid(maps[0].image);
      })
      .catch((err) => {
        console.warn("Couldn't load the Earth's maps", err);
        loading = null;
      });
    return loading;
  }

  /**
   * Its map, for another world, once it's loaded (see createEarth). `brightness`: how
   * much more light it sends back than the Moon does (its albedo over the Moon's).
   */
  function setMap(texture, mean, brightness = 1) {
    uniforms.uDay.value = texture;
    uniforms.uTexScale.value = brightness / mean;
    uniforms.uMapSize.value.set(texture.image.width, texture.image.height);
    uniforms.uReady.value = 1;
  }

  /**
   * earthDir: world direction to its centre; heightRadii: how high you are, in its
   * radii; toEarth: Matrix3 from the world frame to its own axes; sunDir, sunE;
   * sunFull: sunE with nothing in front of the Sun, and trueHeight: how high you really
   * are, when it's drawn bigger (both for the red ring round the Earth);
   * sunDist: to the Sun, and moonPos: the other one (the Moon, or the Earth) from
   * its centre (world frame), both in its radii. earthshine: on the Moon, lux (Mars's light,
   * on its moons, coming from `shineDir`, world frame). starlit: its
   * night side by starlight (cd/m², as seen).
   * alpha: how far it's faded in (a world you're flying to: see arriving in main.js).
   * look: the middle of your view (a world direction), pxRad: how much of it a
   * pixel of the screen spans and halfFov: half the view's height (radians), for
   * the sharp patch close up (leave them out for none). casters: moons whose shadows
   * fall on it (Jupiter's), each { pos (from its centre, world frame), radius }, both
   * in its radii (its equator's). ringAxes: for a ringed planet's moon, Matrix3 from the
   * world frame to the planet's own axes (z up its pole), for its rings' shadow.
   */
  function update({
    earthDir,
    heightRadii,
    toEarth,
    sunDir,
    sunE,
    sunFull = sunE,
    trueHeight = heightRadii,
    airGlow = 0,
    sunDist,
    moonPos,
    earthshine = 0,
    shineDir = null,
    shineSeen = EARTHSHINE_SEEN,
    starlit = 0,
    local = 1,
    alpha = 1,
    look = null,
    pxRad = 0,
    halfFov = Math.PI / 4,
    casters = [],
    ringAxes = null,
  }) {
    if (ringAxes) uniforms.uRingAxes.value.copy(ringAxes);
    uniforms.uEarthshine.value = earthshine;
    uniforms.uShineSeen.value = shineSeen;
    if (shineDir) uniforms.uShineDir.value.copy(shineDir);
    else uniforms.uShineDir.value.set(0, 0, 0);
    uniforms.uStarlit.value = starlit;
    uniforms.uLocal.value = local;
    uniforms.uAlpha.value = alpha;
    // (Only blended while it fades in, and then it doesn't hide what's behind it either,
    // so the point of light it takes over from shows through: otherwise it hides it outright.)
    material.transparent = alpha < 1;
    material.depthWrite = alpha >= 1;
    if (sunDist) uniforms.uSunDist.value = sunDist;
    if (moonPos) uniforms.uMoonPos.value.copy(moonPos);
    uniforms.uAirGlow.value = airGlow;
    uniforms.uEarthDir.value.copy(earthDir);
    uniforms.uHeight.value = heightRadii;
    heightKm = heightRadii * radiusKm;
    uniforms.uToEarth.value.copy(toEarth);
    uniforms.uSunDir.value.copy(sunDir);
    uniforms.uSunE.value = sunE;
    uniforms.uSunFull.value = sunFull;
    uniforms.uTrueHeight.value = trueHeight;
    for (let i = 0; i < CASTERS; i++) {
      const c = casters[i];
      if (c) uniforms.uCasters.value[i].set(c.pos.x, c.pos.y, c.pos.z, c.radius);
      else uniforms.uCasters.value[i].set(0, 0, 0, 0);
    }
    if (patch) {
      if (!look) lookingAt = null;
      const w = look ? patchWanted(earthDir, heightRadii, toEarth, look, pxRad, halfFov, sunDir) : null;
      const on = patch.update(w?.patch ?? null, w?.needs);
      uniforms.uPatchOn.value = on ? 1 : 0;
      const p = patch.current;
      if (p) uniforms.uPatch.value.set(p.x0, p.y0, p.n, 2 ** p.z);
    }
  }

  /**
   * How much light the ground sends back (0…1), averaged over each degree of
   * latitude and longitude, from the day map, as the shader reckons it: for the eye
   * to adapt to what's in view. (Read through a canvas, which Brave adds a little
   * noise to: no matter, averaged like this.)
   */
  let albedo = null;
  function albedoGrid(image) {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, 360, 180);
    const px = ctx.getImageData(0, 0, 360, 180).data;
    const grid = new Float32Array(360 * 180);
    const lin = (v) => (v / 255) ** 2.2; // (scaled for your height in albedoInView, as in the shader)
    for (let i = 0; i < grid.length; i++)
      grid[i] = 0.2126 * lin(px[i * 4]) + 0.7152 * lin(px[i * 4 + 1]) + 0.0722 * lin(px[i * 4 + 2]);
    return grid;
  }
  // [{ lat, lon }]: where the middle of the view meets the Earth (or its edge nearest
  // it), and the ground straight below you.
  let lookingAt = null;
  let heightKm = 0;

  /**
   * The patch for where the middle of your view meets the Earth (or, looking past
   * it, the point on its edge nearest your line of sight), on the Earth's own axes.
   */
  const you = new THREE.Vector3();
  const sight = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const up = new THREE.Vector3();
  const across = new THREE.Vector3();
  const sun = new THREE.Vector3();
  function patchWanted(earthDir, heightRadii, toEarth, look, pxRad, halfFov, sunDir) {
    you
      .copy(earthDir)
      .negate()
      .applyMatrix3(toEarth)
      .multiplyScalar(1 + heightRadii);
    sight.copy(look).applyMatrix3(toEarth).normalize();
    const r = you.length();
    up.copy(you).divideScalar(r);
    // (Straight below you: looking out towards the horizon, the eye takes in the ground
    // in front of you too.)
    const below = {
      lat: (Math.asin(Math.max(-1, Math.min(1, up.z))) * 180) / Math.PI,
      lon: (Math.atan2(up.y, up.x) * 180) / Math.PI,
    };
    const b = you.dot(sight);
    const disc = b * b - (r * r - 1);
    if (disc > 0 && -b - Math.sqrt(disc) > 0) {
      // The middle of the view is on the Earth: there.
      spot
        .copy(you)
        .addScaledVector(sight, -b - Math.sqrt(disc))
        .normalize();
    } else {
      // Past its edge: none at all if the Earth's out of view, else its edge nearest
      // the middle of the view (round from below you towards where you're looking).
      const angle = Math.acos(Math.max(-1, Math.min(1, -sight.dot(up))));
      if (angle > Math.asin(1 / r) + halfFov * 1.5) {
        lookingAt = [below];
        return null;
      }
      across.copy(sight).addScaledVector(up, -sight.dot(up));
      if (across.lengthSq() < 1e-12) across.set(1, 0, 0).addScaledVector(up, -up.x);
      across.normalize();
      const reach = Math.acos(1 / r); // the horizon's this far round from below you
      spot.copy(up).multiplyScalar(Math.cos(reach)).addScaledVector(across, Math.sin(reach));
    }
    const slantKm = spot.distanceTo(you) * radiusKm;
    const lat = (Math.asin(Math.max(-1, Math.min(1, spot.z))) * 180) / Math.PI;
    const lon = (Math.atan2(spot.y, spot.x) * 180) / Math.PI;
    lookingAt = [{ lat, lon }, below];
    const want = patchFor(lat, lon, slantKm, pxRad);
    if (!want) return null;
    // (By day, not the city lights; by night, not the day map.)
    sun.copy(sunDir).applyMatrix3(toEarth).normalize();
    return { patch: want, needs: patchLayers(Math.asin(Math.max(-1, Math.min(1, spot.dot(sun)))), want) };
  }

  /**
   * How much light the ground you're looking at sends back (0…1): in the middle of
   * the view and straight below you, each averaged over a few degrees, leaning
   * towards the brighter (as the eye does: see the sky's adaptation in main.js).
   * Null before the maps are in (or with no view of it to go on).
   */
  function albedoInView() {
    if (!albedo || !lookingAt) return null;
    const near = lookingAt.map(({ lat, lon }) => {
      const row = Math.min(179, Math.max(0, Math.floor(90 - lat)));
      const col = Math.floor(lon + 180);
      let sum = 0;
      let n = 0;
      for (let dr = -2; dr <= 2; dr++)
        for (let dc = -2; dc <= 2; dc++) {
          const r = row + dr;
          if (r < 0 || r > 179) continue;
          sum += albedo[r * 360 + ((((col + dc) % 360) + 360) % 360)];
          n++;
        }
      return sum / n;
    });
    const mean = near.reduce((a, b) => a + b, 0) / near.length;
    const t = Math.min(1, Math.max(0, (heightKm - 2000) / 18000));
    const scale = 0.55 + (0.9 - 0.55) * t * t * (3 - 2 * t); // (the shader's smoothstep)
    return (0.4 * mean + 0.6 * Math.max(...near)) * scale;
  }

  /** Whether its map's in (until then it's plain, or for an airless world, black). */
  const ready = () => uniforms.uReady.value > 0;

  return { mesh, load, setMap, update, albedoInView, ready };
}

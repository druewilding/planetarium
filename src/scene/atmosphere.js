// Physically based single-scattering atmosphere.
//
// The sky is rendered each frame into a small HDR texture (azimuth × altitude)
// holding luminance in cd/m², times the atmosphere's `store` (see skyAt in glsl.js). Everything else samples it: the sky dome, stars
// (to know how bright the sky behind them is), the Moon and the ground haze.
//
// The same model runs in JavaScript at a handful of points so the "eye" can
// adapt its exposure, and to colour the Sun and Moon by atmospheric extinction.
// Units: kilometres, scattering coefficients per km, light in lux.

import * as THREE from "three";

import { CLOUDS } from "../clouds.js";
import {
  EARTH_RADIUS_KM,
  JUPITER_RADIUS_KM,
  MARS_RADIUS_KM,
  NEPTUNE_RADIUS_KM,
  SATURN_RADIUS_KM,
  TITAN_RADIUS_KM,
  URANUS_RADIUS_KM,
  VENUS_RADIUS_KM,
} from "../constants.js";
import { BELOW_HORIZON_FADE, GLOW_AZ, GLOW_ROWS, glowAt } from "../lightpollution.js";
import { HAZE } from "../titanair.js";

export const ATMOSPHERES = {
  earth: {
    planetRadius: EARTH_RADIUS_KM,
    height: 100,
    observerHeight: 0.01,
    // Coefficients at wavelengths near the sRGB primaries (≈610, 550, 465 nm) rather
    // than the usual 680/550/440, so three colour channels give a blue twilight
    // zenith (ozone absorbs orange–red light) and a less over-saturated noon sky.
    rayleigh: [8.97e-3, 13.558e-3, 26.5e-3],
    rayleighScale: 8.0,
    mie: [2.5e-3, 2.5e-3, 2.5e-3], // fairly clear air
    // How much more light the haze takes out than it scatters (a number, or one for
    // each colour), and how much it scatters forwards (the same).
    mieExtinction: 1.11,
    mieScale: 1.2,
    mieG: 0.76,
    ozone: [2.4e-3, 1.881e-3, 0.2e-3],
    ozoneCenter: 25,
    ozoneWidth: 15,
    // Natural night-sky glow (airglow + zodiacal + starlight) ≈ 21.6 mag/arcsec².
    nightGlow: [2.1e-4, 2.5e-4, 3.2e-4],
    extinctionK: 0.2, // magnitudes per airmass, V band
    // Under (or in) cloud: the overcast's luminance overhead (cd/m², RGB), and its
    // `overcastShape` (0: as bright every way, as in fog; 1: three times as bright
    // overhead as at the horizon). None on the Earth: see clouds.js.
    overcast: [0, 0, 0],
    overcastShape: 1,
  },
};

// The thin air above Venus's clouds, drawn as the Earth's is, from their top: its
// "ground" is the top of the clouds (the globe below you, drawn in earth.js). By
// then it's as thin as the Earth's 25 km up, but it's carbon dioxide, which scatters
// more, and it's cold, so it thins quickly (by e every 5 km). Over it, a high haze of
// tiny droplets whitens the sky round the Sun. Below the top, see clouds.js.
const venusThinning = 0.106; // its scattering at the cloud tops, as a share of the Earth's at sea level
ATMOSPHERES.venus = {
  ...ATMOSPHERES.earth,
  planetRadius: VENUS_RADIUS_KM + CLOUDS.top,
  height: 40,
  observerHeight: 5,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * venusThinning),
  rayleighScale: 4.9,
  mie: [0.05, 0.05, 0.05],
  mieScale: 4,
  mieG: 0.7,
  ozone: [0, 0, 0],
  extinctionK: 0.25,
};

// Mars: carbon dioxide a hundredth as thick as the Earth's air, which hardly scatters
// at all, and fine dust, always in the air, which does almost all of it. The dust
// takes in blue light (it's rusty), so the sky's butterscotch, and its grains, a few
// thousandths of a millimetre across, send blue light on forwards more than red, so
// round the Sun, and at sunset, the sky goes blue. A typical day, when the dust's
// optical depth is about a half (in a dust storm it can be ten times that).
const marsThinning = 0.02; // its scattering at the ground, as a share of the Earth's at sea level
const marsDust = { depth: 0.5, scaleKm: 11, albedo: [0.97, 0.92, 0.75], g: [0.72, 0.78, 0.88] };
ATMOSPHERES.mars = {
  ...ATMOSPHERES.earth,
  planetRadius: MARS_RADIUS_KM,
  height: 100,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * marsThinning),
  rayleighScale: 11.1,
  mie: marsDust.albedo.map((a) => (a * marsDust.depth) / marsDust.scaleKm),
  mieExtinction: marsDust.albedo.map((a) => 1 / a),
  mieScale: marsDust.scaleKm,
  mieG: marsDust.g,
  ozone: [0, 0, 0],
  extinctionK: 0.55,
  // (The glow round the Sun is so much brighter than the rest of the sky that it sets the
  // eye: see averageSkyLuminance.)
  sunGlowSetsEye: true,
  // Stored in the sky texture as an eighth of it: the glow round the Sun reaches about
  // 200,000 cd/m², past the most a half float holds (65,504), which drew black blocks.
  store: 1 / 8,
};

// Jupiter's clear air above its clouds: hydrogen and helium. Each molecule scatters
// far less than the Earth's air, but they're light and Jupiter pulls hard, so a bar of
// it holds five times as many: at the cloud tops, where the pressure's the same as at
// home, it scatters about two fifths as much in each km as the Earth's air at sea
// level, thinning by e every 24 km, as cold as it is. Overhead that's about as much air
// to see through as at home, so the sky's blue. A thin haze high above it takes in
// blue light, so it's yellowish round the Sun. Its "ground" is the top of the clouds
// (the globe below you, in earth.js); below that, see jupiterair.js.
const jupiterThinning = 0.38;
ATMOSPHERES.jupiter = {
  ...ATMOSPHERES.earth,
  planetRadius: JUPITER_RADIUS_KM,
  height: 150,
  observerHeight: 60,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * jupiterThinning),
  rayleighScale: 24,
  mie: [0.004, 0.004, 0.004],
  mieExtinction: [1.15, 1.3, 1.7],
  mieScale: 25,
  mieG: 0.7,
  ozone: [0, 0, 0],
  extinctionK: 0.15,
};

// Saturn's clear air above its clouds: hydrogen and helium, as Jupiter's, but colder,
// and Saturn pulls less than half as hard, so a bar of it is more than twice as much air,
// spread higher: at the cloud tops it scatters about half as much in each km as the
// Earth's air at sea level, thinning by e every 45 km, so from the clouds there's three
// times as much air to see through overhead as at home. A thicker haze than Jupiter's
// lies over it, taking in blue light, so the sky's paler, and yellower round the Sun.
// Its "ground" is the top of the clouds (the globe below you, in earth.js); below that,
// see saturnair.js.
const saturnThinning = 0.47;
ATMOSPHERES.saturn = {
  ...ATMOSPHERES.earth,
  planetRadius: SATURN_RADIUS_KM,
  height: 300,
  observerHeight: 100,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * saturnThinning),
  rayleighScale: 45,
  mie: [0.006, 0.006, 0.006],
  mieExtinction: [1.15, 1.4, 2.0],
  mieScale: 50,
  mieG: 0.7,
  ozone: [0, 0, 0],
  extinctionK: 0.12,
};

// Uranus's clear air above its clouds: hydrogen and helium, as Saturn's, with a little
// methane, and colder still, so at the cloud tops each km of it is denser: it scatters
// about four fifths as much as the Earth's air at sea level, thinning by e every 26 km,
// so from the clouds there's two and a half times as much air to see through overhead as
// at home. The methane takes in red light (here, as `ozone` does on the Earth, in a layer
// over the clouds), so the sky's a deeper blue-green, and the Sun a little blue-green as
// it sets. Its haze is thin. Its "ground" is the top of the clouds (the globe below you,
// in earth.js); below that, see uranusair.js.
const uranusThinning = 0.82;
ATMOSPHERES.uranus = {
  ...ATMOSPHERES.earth,
  planetRadius: URANUS_RADIUS_KM,
  height: 250,
  observerHeight: 100,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * uranusThinning),
  rayleighScale: 26,
  mie: [0.003, 0.003, 0.003],
  mieExtinction: 1.1,
  mieScale: 30,
  mieG: 0.7,
  ozone: [3e-3, 0.6e-3, 0.05e-3],
  ozoneCenter: 0,
  ozoneWidth: 60,
  extinctionK: 0.15,
};

// Neptune's clear air above its clouds: as Uranus's, but in Neptune's stronger pull it
// thins faster, by e every 20 km, so there's less of it over the clouds to see through:
// about twice as much as at home, overhead. Its methane takes in red light as Uranus's
// does, a little more strongly, so the sky's a deeper blue. Its haze is thin. Its
// "ground" is the top of the clouds (the globe below you, in earth.js); below that, see
// neptuneair.js.
const neptuneThinning = 0.82;
ATMOSPHERES.neptune = {
  ...ATMOSPHERES.uranus,
  planetRadius: NEPTUNE_RADIUS_KM,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * neptuneThinning),
  rayleighScale: 20,
  mieScale: 24,
  ozone: [3.5e-3, 0.7e-3, 0.05e-3],
  extinctionK: 0.13,
};

// Titan, above its haze: what's left of the air up there is very thin, with a faint,
// thin layer of haze high over the main one, which shows as a bluish rim round Titan
// seen from outside. Its "ground" is the top of the haze (the globe below you, in
// earth.js); in and below the haze, see titanair.js.
ATMOSPHERES.titan = {
  ...ATMOSPHERES.earth,
  planetRadius: TITAN_RADIUS_KM + HAZE.top,
  height: 300,
  observerHeight: 50,
  rayleigh: ATMOSPHERES.earth.rayleigh.map((b) => b * 0.005),
  rayleighScale: 40,
  mie: [0.0002, 0.0002, 0.0002],
  mieExtinction: [1.3, 1.5, 1.9],
  mieScale: 60,
  mieG: 0.65,
  ozone: [0, 0, 0],
  extinctionK: 0.1,
};

/** A setting given as one number or one for each colour, as three. */
const perColour = (v) => (Array.isArray(v) ? v : [v, v, v]);

export const NONE = {
  ...ATMOSPHERES.earth,
  rayleigh: [0, 0, 0],
  mie: [0, 0, 0],
  ozone: [0, 0, 0],
  extinctionK: 0,
};

const PRIMARY_STEPS = 24;
const LIGHT_STEPS = 8;

const GEN_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec3 uLightDir[2];
uniform float uLightE[2];
uniform float uRp;
uniform float uHa;
uniform float uH0;
uniform vec3 uBetaR;
uniform float uHR;
uniform vec3 uBetaM;
uniform vec3 uMieExt;
uniform float uHM;
uniform vec3 uG;
uniform vec3 uBetaO;
uniform float uOzoneC;
uniform float uOzoneW;
uniform vec3 uGlow;
uniform float uAmbient; // lux of skylight, re-scattered isotropically (cheap multiple scattering)
uniform vec3 uOvercast; // in or under cloud (see ATMOSPHERES.earth.overcast)
uniform float uOvercastShape;
uniform sampler2D uCity; // light pollution: the glow of towns (see lightpollution.js), in mcd/m²
uniform float uCityScale;
uniform float uStore; // how much of the sky the texture holds (half floats top out at 65,504)

const int N = ${PRIMARY_STEPS};
const int M = ${LIGHT_STEPS};
const float PI = 3.14159265359;

float ozone(float h) { return max(0.0, 1.0 - abs(h - uOzoneC) / uOzoneW); }

// Length of ray from height h (radius r = Rp + h) in direction with cosine mu to the top of the atmosphere.
float toTop(float r, float h, float mu) {
  float c = (h - uHa) * (2.0 * uRp + h + uHa);
  return -r * mu + sqrt(max(0.0, r * r * mu * mu - c));
}

void main() {
  float az = vUv.x * 2.0 * PI;
  float t = vUv.y * 2.0 - 1.0;
  float alt = sign(t) * t * t * 0.5 * PI;
  vec3 dir = vec3(cos(alt) * sin(az), sin(alt), -cos(alt) * cos(az));

  float r0 = uRp + uH0;
  float mu = dir.y;
  float tMax = toTop(r0, uH0, mu);
  if (mu < 0.0) {
    float disc = r0 * r0 * mu * mu - uH0 * (2.0 * uRp + uH0);
    if (disc >= 0.0) tMax = min(tMax, -r0 * mu - sqrt(disc));
  }

  vec3 total = vec3(0.0);
  vec3 od = vec3(0.0); // optical depth so far: rayleigh, mie, ozone (as density·km)
  float prev = 0.0;
  float phR[2];
  vec3 phM[2];
  for (int k = 0; k < 2; k++) {
    float c = dot(dir, uLightDir[k]);
    phR[k] = 3.0 / (16.0 * PI) * (1.0 + c * c);
    vec3 g2 = uG * uG;
    phM[k] = 3.0 / (8.0 * PI) * ((1.0 - g2) * (1.0 + c * c)) / ((2.0 + g2) * pow(1.0 + g2 - 2.0 * uG * c, vec3(1.5)));
  }

  for (int i = 0; i < N; i++) {
    float f1 = float(i + 1) / float(N);
    float s1 = tMax * f1 * f1;
    float ds = s1 - prev;
    float s = prev + 0.5 * ds;
    prev = s1;

    vec3 p = vec3(0.0, r0, 0.0) + dir * s;
    float r = length(p);
    float h = r - uRp;
    vec3 d = vec3(exp(-h / uHR), exp(-h / uHM), ozone(h)) * ds;
    vec3 odMid = od + 0.5 * d;
    od += d;

    // Multiple scattering, approximated: skylight scattered once more toward the eye.
    vec3 tauView = uBetaR * odMid.x + uBetaM * uMieExt * odMid.y + uBetaO * odMid.z;
    total += uAmbient / (4.0 * PI) * exp(-tauView) * (uBetaR * d.x + uBetaM * d.y);

    for (int k = 0; k < 2; k++) {
      if (uLightE[k] <= 0.0) continue;
      float ml = dot(p, uLightDir[k]) / r;
      // In the planet's shadow?
      if (ml < 0.0 && h * (2.0 * uRp + h) < r * r * ml * ml) continue;
      float tl = toTop(r, h, ml);
      float stepL = tl / float(M);
      vec3 odl = vec3(0.0);
      for (int j = 0; j < M; j++) {
        vec3 q = p + uLightDir[k] * (stepL * (float(j) + 0.5));
        float hl = length(q) - uRp;
        odl += vec3(exp(-hl / uHR), exp(-hl / uHM), ozone(hl));
      }
      odl *= stepL;
      vec3 o = odMid + odl;
      vec3 tau = uBetaR * o.x + uBetaM * uMieExt * o.y + uBetaO * o.z;
      vec3 att = exp(-tau);
      total += uLightE[k] * att * (uBetaR * phR[k] * d.x + uBetaM * phM[k] * d.y);
    }
  }
  // Light pollution, by azimuth and altitude (rows spaced like this texture's, above
  // the horizon; below it, seen from up high, fading a little way down).
  vec3 city = uCityScale > 0.0
    ? uCityScale * texture2D(uCity, vec2(vUv.x + 0.5 / ${GLOW_AZ}.0, sqrt(max(alt, 0.0) / (0.5 * PI)))).rgb
      * exp(min(alt, 0.0) / ${((BELOW_HORIZON_FADE * Math.PI) / 180).toFixed(5)})
    : vec3(0.0);
  float over = mix(1.0, (1.0 + 2.0 * max(sin(alt), 0.0)) / 3.0, uOvercastShape);
  gl_FragColor = vec4((total + uGlow + city + uOvercast * over) * uStore, 1.0);
}
`;

const DOME_VERT = (glsl) => /* glsl */ `
${glsl.PROJECTION}
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectView(modelViewMatrix * vec4(position, 1.0));
  // Always at the back: the far plane in perspective, just inside it otherwise.
  gl_Position = uStereo > 0.0 ? vec4(p.xy, p.z > 1.5 ? 2.0 : 0.999, 1.0) : p.xyww;
}
`;

export function createAtmosphere(renderer, { coarse = false } = {}) {
  const width = coarse ? 256 : 512;
  const height = coarse ? 128 : 256;
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    generateMipmaps: false,
  });

  const genUniforms = {
    uLightDir: { value: [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)] },
    uLightE: { value: [0, 0] },
    uRp: { value: 0 },
    uHa: { value: 0 },
    uH0: { value: 0 },
    uBetaR: { value: new THREE.Vector3() },
    uHR: { value: 1 },
    uBetaM: { value: new THREE.Vector3() },
    uMieExt: { value: new THREE.Vector3(1, 1, 1) },
    uHM: { value: 1 },
    uG: { value: new THREE.Vector3(0.8, 0.8, 0.8) },
    uBetaO: { value: new THREE.Vector3() },
    uOzoneC: { value: 25 },
    uOzoneW: { value: 15 },
    uGlow: { value: new THREE.Vector3() },
    uAmbient: { value: 0 },
    uOvercast: { value: new THREE.Vector3() },
    uOvercastShape: { value: 1 },
    uCity: { value: null },
    uCityScale: { value: 0 },
    uStore: { value: 1 },
  };
  // What to multiply the texture by to get the sky back: for every shader, through `shared`.
  const unstore = { value: 1 };
  // Light pollution's glow, kept in mcd/m² so half floats hold it well.
  const city = new THREE.DataTexture(
    new Uint16Array(GLOW_AZ * GLOW_ROWS * 4),
    GLOW_AZ,
    GLOW_ROWS,
    THREE.RGBAFormat,
    THREE.HalfFloatType
  );
  city.wrapS = THREE.RepeatWrapping;
  city.wrapT = THREE.ClampToEdgeWrapping;
  city.magFilter = city.minFilter = THREE.LinearFilter;
  genUniforms.uCity.value = city;
  let cityTable = null;
  const genMaterial = new THREE.ShaderMaterial({
    uniforms: genUniforms,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: GEN_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const genScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), genMaterial);
  quad.frustumCulled = false;
  genScene.add(quad);
  const genCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function setParams(p) {
    genUniforms.uRp.value = p.planetRadius;
    genUniforms.uHa.value = p.height;
    genUniforms.uH0.value = p.observerHeight;
    genUniforms.uBetaR.value.fromArray(p.rayleigh);
    genUniforms.uHR.value = p.rayleighScale;
    genUniforms.uBetaM.value.fromArray(p.mie);
    genUniforms.uMieExt.value.fromArray(perColour(p.mieExtinction));
    genUniforms.uHM.value = p.mieScale;
    genUniforms.uG.value.fromArray(perColour(p.mieG));
    genUniforms.uBetaO.value.fromArray(p.ozone);
    genUniforms.uOzoneC.value = p.ozoneCenter;
    genUniforms.uOzoneW.value = p.ozoneWidth;
    genUniforms.uGlow.value.fromArray(p.nightGlow);
    genUniforms.uOvercast.value.fromArray(p.overcast ?? [0, 0, 0]);
    genUniforms.uOvercastShape.value = p.overcastShape ?? 1;
    genUniforms.uStore.value = p.store ?? 1;
    unstore.value = 1 / genUniforms.uStore.value;
    genUniforms.uCityScale.value = p.cityGlow && p.cityGlow.table === cityTable ? 1e-3 * p.cityGlow.strength : 0;
  }

  /** Load a light-pollution table (see lightpollution.js) into the sky. */
  function setCityGlow(table) {
    if (!table || table === cityTable) return;
    cityTable = table;
    const data = city.image.data;
    for (let i = 0; i < GLOW_AZ * GLOW_ROWS; i++) {
      for (let c = 0; c < 3; c++) data[i * 4 + c] = THREE.DataUtils.toHalfFloat(1e3 * table.rgb[i * 3 + c]);
      data[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
    }
    city.needsUpdate = true;
  }

  function render(sunDir, sunE, moonDir, moonE, ambient = 0) {
    genUniforms.uAmbient.value = ambient;
    genUniforms.uLightDir.value[0].copy(sunDir);
    genUniforms.uLightDir.value[1].copy(moonDir);
    genUniforms.uLightE.value[0] = sunE;
    genUniforms.uLightE.value[1] = moonE;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(genScene, genCamera);
    renderer.setRenderTarget(prev);
  }

  return { texture: target.texture, unstore, setParams, setCityGlow, render };
}

/** The visible sky dome: samples the sky texture and tone maps it. */
export function createSkyDome(sharedUniforms, glsl) {
  const material = new THREE.ShaderMaterial({
    uniforms: sharedUniforms,
    vertexShader: DOME_VERT(glsl),
    fragmentShader: /* glsl */ `
      ${glsl.DISPLAY}
      ${glsl.SKY_LOOKUP}
      ${glsl.LAND}
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        // Below see-through land: always the dark of night, as if through the earth.
        gl_FragColor = display(mix(skyAt(d), THROUGH_EARTH_SKY, throughEarth(d)));
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

// ---------------------------------------------------------------------------
// JavaScript twin of the shader, for a few samples per frame.

function ozoneDensity(p, h) {
  return Math.max(0, 1 - Math.abs(h - p.ozoneCenter) / p.ozoneWidth);
}

function toTop(p, r, h, mu) {
  const c = (h - p.height) * (2 * p.planetRadius + h + p.height);
  return -r * mu + Math.sqrt(Math.max(0, r * r * mu * mu - c));
}

/** Optical depths (rayleigh, mie, ozone) from the observer along a direction. */
function opticalDepth(p, dir, steps = 32) {
  const r0 = p.planetRadius + p.observerHeight;
  const t = toTop(p, r0, p.observerHeight, dir.y);
  const out = [0, 0, 0];
  let prev = 0;
  for (let i = 0; i < steps; i++) {
    const f = (i + 1) / steps;
    const s1 = t * f * f;
    const ds = s1 - prev;
    const s = prev + ds / 2;
    prev = s1;
    const x = dir.x * s;
    const y = r0 + dir.y * s;
    const z = dir.z * s;
    const h = Math.hypot(x, y, z) - p.planetRadius;
    out[0] += Math.exp(-h / p.rayleighScale) * ds;
    out[1] += Math.exp(-h / p.mieScale) * ds;
    out[2] += ozoneDensity(p, h) * ds;
  }
  return out;
}

/** RGB transmittance from the observer to space along a direction (light from a body there). */
export function transmittance(p, dir) {
  // Below the geometric horizon the path grazes the ground; clamp to a tiny altitude.
  const d = dir.y < -0.02 ? { x: dir.x, y: -0.02, z: dir.z } : dir;
  const od = opticalDepth(p, d);
  const ext = perColour(p.mieExtinction);
  return [0, 1, 2].map((i) => Math.exp(-(p.rayleigh[i] * od[0] + p.mie[i] * ext[i] * od[1] + p.ozone[i] * od[2])));
}

const LUMA = [0.2126, 0.7152, 0.0722];
export const luminance = (c) => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];

/** Sky luminance (RGB, cd/m²) in a direction. lights: [{dir, e}] */
export function skyRadiance(p, dir, lights, n = 12, m = 6, ambient = 0) {
  const Rp = p.planetRadius;
  const r0 = Rp + p.observerHeight;
  let tMax = toTop(p, r0, p.observerHeight, dir.y);
  if (dir.y < 0) {
    const disc = r0 * r0 * dir.y * dir.y - p.observerHeight * (2 * Rp + p.observerHeight);
    if (disc >= 0) tMax = Math.min(tMax, -r0 * dir.y - Math.sqrt(disc));
  }
  const total = [...p.nightGlow];
  if (p.overcast) {
    const over = 1 + ((1 + 2 * Math.max(dir.y, 0)) / 3 - 1) * (p.overcastShape ?? 1);
    for (let c = 0; c < 3; c++) total[c] += p.overcast[c] * over;
  }
  if (p.cityGlow?.strength > 0) {
    const city = glowAt(p.cityGlow.table, dir);
    for (let c = 0; c < 3; c++) total[c] += p.cityGlow.strength * city[c];
  }
  const gs = perColour(p.mieG);
  const ext = perColour(p.mieExtinction);
  // (For each light: Rayleigh's, then the haze's for each colour.)
  const ph = lights.map((L) => {
    const c = dir.x * L.dir.x + dir.y * L.dir.y + dir.z * L.dir.z;
    return [
      (3 / (16 * Math.PI)) * (1 + c * c),
      gs.map(
        (g) => ((3 / (8 * Math.PI)) * ((1 - g * g) * (1 + c * c))) / ((2 + g * g) * (1 + g * g - 2 * g * c) ** 1.5)
      ),
    ];
  });
  const od = [0, 0, 0];
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const f = (i + 1) / n;
    const s1 = tMax * f * f;
    const ds = s1 - prev;
    const s = prev + ds / 2;
    prev = s1;
    const px = dir.x * s;
    const py = r0 + dir.y * s;
    const pz = dir.z * s;
    const r = Math.hypot(px, py, pz);
    const h = r - Rp;
    const d = [Math.exp(-h / p.rayleighScale) * ds, Math.exp(-h / p.mieScale) * ds, ozoneDensity(p, h) * ds];
    const mid = [od[0] + d[0] / 2, od[1] + d[1] / 2, od[2] + d[2] / 2];
    od[0] += d[0];
    od[1] += d[1];
    od[2] += d[2];
    if (ambient > 0) {
      for (let c = 0; c < 3; c++) {
        const tau = p.rayleigh[c] * mid[0] + p.mie[c] * ext[c] * mid[1] + p.ozone[c] * mid[2];
        total[c] += (ambient / (4 * Math.PI)) * Math.exp(-tau) * (p.rayleigh[c] * d[0] + p.mie[c] * d[1]);
      }
    }
    lights.forEach((L, k) => {
      if (L.e <= 0) return;
      const ml = (px * L.dir.x + py * L.dir.y + pz * L.dir.z) / r;
      if (ml < 0 && h * (2 * Rp + h) < r * r * ml * ml) return;
      const tl = toTop(p, r, h, ml);
      const st = tl / m;
      const ol = [0, 0, 0];
      for (let j = 0; j < m; j++) {
        const q = st * (j + 0.5);
        const hl = Math.hypot(px + L.dir.x * q, py + L.dir.y * q, pz + L.dir.z * q) - Rp;
        ol[0] += Math.exp(-hl / p.rayleighScale);
        ol[1] += Math.exp(-hl / p.mieScale);
        ol[2] += ozoneDensity(p, hl);
      }
      for (let c = 0; c < 3; c++) {
        const tau =
          p.rayleigh[c] * (mid[0] + ol[0] * st) +
          p.mie[c] * ext[c] * (mid[1] + ol[1] * st) +
          p.ozone[c] * (mid[2] + ol[2] * st);
        total[c] += L.e * Math.exp(-tau) * (p.rayleigh[c] * ph[k][0] * d[0] + p.mie[c] * ph[k][1][c] * d[1]);
      }
    });
  }
  return total;
}

// Sample directions for the eye's adaptation: zenith plus two rings for the
// average, and a low ring (weight 0) that only contributes to the peak.
const ADAPT_DIRS = [{ x: 0, y: 1, z: 0, w: 1 }];
for (const [alt, w] of [
  [12, 1.4],
  [40, 1.2],
  [3, 0],
]) {
  for (let i = 0; i < 8; i++) {
    const a = (alt * Math.PI) / 180;
    const z = (i * Math.PI) / 4;
    ADAPT_DIRS.push({ x: Math.cos(a) * Math.sin(z), y: Math.sin(a), z: -Math.cos(a) * Math.cos(z), w });
  }
}

/**
 * Weighted average sky luminance (cd/m²), the zenith luminance and the brightest
 * sample. In dusty air (Mars's: `sunGlowSetsEye`), the glow a few degrees round the
 * Sun counts for the brightest too, as it would for the eye, even with the Sun just
 * below the horizon.
 */
export function averageSkyLuminance(p, lights, ambient = 0) {
  let sum = 0;
  let wsum = 0;
  let zenith = 0;
  let peak = 0;
  for (const d of ADAPT_DIRS) {
    const L = luminance(skyRadiance(p, d, lights, 12, 6, ambient));
    if (d.y === 1) zenith = L;
    peak = Math.max(peak, L);
    sum += L * d.w;
    wsum += d.w;
  }
  const sun = lights[0];
  if (p.sunGlowSetsEye && sun?.e > 0) {
    for (const d of nearSun(sun.dir)) peak = Math.max(peak, luminance(skyRadiance(p, d, lights, 12, 6, ambient)));
  }
  return { average: sum / wsum, zenith, peak };
}

/** Points 5° and 10° above the Sun (above the horizon, if it's down), for averageSkyLuminance. */
function nearSun(sun) {
  const alt = Math.asin(Math.max(-1, Math.min(1, sun.y)));
  const flat = Math.hypot(sun.x, sun.z) || 1;
  return [5, 10].map((deg) => {
    const a = Math.max(alt, 0) + (deg * Math.PI) / 180;
    return { x: (sun.x / flat) * Math.cos(a), y: Math.sin(a), z: (sun.z / flat) * Math.cos(a) };
  });
}

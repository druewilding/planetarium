// The nine planets side by side at their true sizes (planets.html), drawn the way the
// planetarium draws them: the same maps, lit by the Sun off to the left and a little
// behind you, rocky worlds flat when full like the Moon, the giants darker towards
// their edges, Saturn with its rings (Cassini's profile, as in scene/rings.js) casting
// their shadow across it and it across them, and the Earth's city lights on its night
// side. Where each one goes is lineup.js's, at true sizes or on a logarithmic scale.

import * as THREE from "three";

import { cloudTopsMap } from "../clouds.js";
import { atThisScale, facts, layout, LINEUP, orientation } from "../lineup.js";
import { ringLook, ringProfile, RINGS_INNER_KM, RINGS_OUTER_KM } from "../rings.js";
import * as glsl from "./glsl.js";

// Towards the Sun, in the page's frame (x right, y up, z towards you): off to the left,
// where it is in the row, and a little behind you, so each one is nearly full.
const SUN = new THREE.Vector3(-0.62, 0.12, 0.78).normalize();
const EXPOSURE = 1.5;
// How bright each one's map is drawn, on average (a share of white, lit full on): the
// planetarium's eye adapts to whichever globe it's looking at, so each looks well lit.
const MAP_MEAN = 0.22;
// The rings' profile texture: a texel this many km across.
const RING_STEP_KM = 20;

const row = document.getElementById("row");
const canvas = document.getElementById("planets");
const labels = document.getElementById("labels");
const footnote = document.getElementById("scale-note");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setClearColor(0x000000, 1);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 40000);
camera.position.z = 20000;

/** A map's mean brightness (squared, as main.js's loadTexture reckons it: near enough linear). */
function meanOf(image) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 32;
  const ctx = c.getContext("2d");
  ctx.drawImage(image, 0, 0, 64, 32);
  const d = ctx.getImageData(0, 0, 64, 32).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const y = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    sum += y * y;
  }
  return sum / (d.length / 4);
}

const loader = new THREE.TextureLoader();
const loadMap = (url) =>
  loader.loadAsync(url).then((t) => {
    t.colorSpace = THREE.NoColorSpace; // (squared in the shader, as in scene/earth.js)
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return { texture: t, mean: meanOf(t.image) };
  });

function venusMap() {
  const tops = cloudTopsMap(512, 256);
  const texture = new THREE.DataTexture(tops.data, tops.width, tops.height);
  texture.wrapS = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return { texture, mean: tops.mean };
}

/**
 * Saturn's rings as a strip, from the inside out: each texel's colour (a thick slab of
 * it, as ringLook has it) and how much light it stops, looking straight through (1 − e^−τ).
 */
async function ringsMap() {
  const profile = ringProfile(await (await fetch("data/saturn-rings.json")).json());
  const width = Math.ceil((RINGS_OUTER_KM - RINGS_INNER_KM) / RING_STEP_KM);
  const data = new Uint8Array(width * 4);
  for (let i = 0; i < width; i++) {
    const from = RINGS_INNER_KM + i * RING_STEP_KM;
    let tau = 0;
    let n = 0;
    for (let r = from; r < from + RING_STEP_KM; r += profile.stepKm) {
      const j = Math.floor((r - profile.fromKm) / profile.stepKm);
      tau += profile.tau[j] ?? 0;
      n++;
    }
    const look = ringLook(from + RING_STEP_KM / 2);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(255 * Math.min(1, look[c] * 1.6));
    data[i * 4 + 3] = Math.round(255 * (1 - Math.exp(-tau / n)));
  }
  const texture = new THREE.DataTexture(data, width, 1);
  // (Averaged down where a pixel spans many texels, so the fine rings don't shimmer into specks.)
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// In the planet's own frame, in its equator's radii: how much sunlight gets through the
// rings to p (1 where they're not in the way).
const RING_SHADOW = /* glsl */ `
  uniform sampler2D uRingMap;
  uniform float uRinged;
  vec4 ringAt(float r) {
    float u = (r - ${(RINGS_INNER_KM / RINGS_OUTER_KM).toFixed(5)}) / ${(1 - RINGS_INNER_KM / RINGS_OUTER_KM).toFixed(5)};
    if (u < 0.0 || u > 1.0) return vec4(0.0);
    return texture2D(uRingMap, vec2(u, 0.5));
  }
  float throughRings(vec3 p, vec3 s) {
    if (uRinged < 0.5 || abs(s.y) < 1e-3) return 1.0;
    float t = -p.y / s.y;
    if (t <= 0.0) return 1.0;
    vec3 q = p + t * s;
    float stop = ringAt(length(q.xz) * uEquatorKm / ${RINGS_OUTER_KM.toFixed(1)}).a;
    return pow(1.0 - min(stop, 0.999), 1.0 / abs(s.y));
  }
`;

const HEAD = /* glsl */ `
  ${glsl.DISPLAY}
  uniform vec3 uSunLocal;  // towards the Sun, in its own frame
  uniform vec3 uViewLocal; // towards you, the same
  uniform float uEquatorKm;
  uniform float uSquash;   // pole over equator
  varying vec3 vLocal;
  varying vec2 vUv;
`;

const VERT = /* glsl */ `
  varying vec3 vLocal;
  varying vec2 vUv;
  void main() {
    vLocal = position;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function globeMaterial(planet, map, night, rings) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uExposure: { value: EXPOSURE },
      uScotopic: { value: 0 },
      uSunLocal: { value: new THREE.Vector3() },
      uViewLocal: { value: new THREE.Vector3() },
      uEquatorKm: { value: planet.equatorKm },
      uSquash: { value: planet.poleKm / planet.equatorKm },
      uMap: { value: map.texture },
      uGain: { value: MAP_MEAN / map.mean },
      uNight: { value: night?.texture ?? null },
      uRingMap: { value: rings },
      uRinged: { value: rings ? 1 : 0 },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      ${HEAD}
      ${RING_SHADOW}
      uniform sampler2D uMap;
      uniform float uGain;
      ${night ? "uniform sampler2D uNight;" : ""}
      void main() {
        // (A squashed globe: its normal, from the unit sphere it's stretched from.)
        vec3 n = normalize(vec3(vLocal.x, vLocal.y / uSquash, vLocal.z));
        float sun = dot(n, uSunLocal);
        float ci = max(sun, 0.0);
        float ce = max(dot(n, uViewLocal), 0.0);
        vec3 c = texture2D(uMap, vUv).rgb;
        c = c * c * uGain;
        ${
          planet.rocky
            ? "float lit = 2.0 * ci / (ci + ce + 1e-4); // (rocky: flat when full, like the Moon)"
            : "float lit = pow(ci, 0.9) * pow(max(ce, 0.02), -0.1); // (cloud: darker towards the edge, Minnaert's k = 0.9)"
        }
        lit *= throughRings(vLocal * vec3(1.0, uSquash, 1.0), uSunLocal);
        vec3 x = c * lit;
        ${
          night
            ? `// The Earth's night side: its cities' lights. And the thin blue of its air, round its edge.
        vec3 lights = texture2D(uNight, vUv).rgb;
        x += lights * lights * 0.6 * (1.0 - smoothstep(-0.15, 0.05, sun));
        float edge = pow(1.0 - ce, 3.0);
        x += vec3(0.25, 0.45, 1.0) * 0.5 * edge * smoothstep(-0.2, 0.3, sun);`
            : ""
        }
        gl_FragColor = display(x);
      }
    `,
  });
}

function ringMaterial(planet, rings) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uExposure: { value: EXPOSURE },
      uScotopic: { value: 0 },
      uSunLocal: { value: new THREE.Vector3() },
      uViewLocal: { value: new THREE.Vector3() },
      uEquatorKm: { value: planet.equatorKm },
      uSquash: { value: planet.poleKm / planet.equatorKm },
      uRingMap: { value: rings },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      ${HEAD}
      uniform sampler2D uRingMap;
      void main() {
        float r = length(vLocal.xz);
        float u = (r * uEquatorKm - ${RINGS_INNER_KM.toFixed(1)}) / ${(RINGS_OUTER_KM - RINGS_INNER_KM).toFixed(1)};
        vec4 ring = texture2D(uRingMap, vec2(clamp(u, 0.0, 1.0), 0.5));
        // Seen slantwise, through more of them.
        float mu = max(abs(uViewLocal.y), 0.02);
        float a = 1.0 - pow(1.0 - min(ring.a, 0.999), 1.0 / mu);
        if (a < 0.004) discard;
        vec3 s = uSunLocal;
        // Lit from your side, or only what shines through, seen from the other.
        float lit = s.y * uViewLocal.y > 0.0 ? 1.0 : 0.25 * (1.0 - ring.a);
        // Saturn's shadow: does the way to the Sun pass through it?
        vec3 p = vLocal * vec3(1.0, 1.0 / uSquash, 1.0);
        float b = dot(p, s);
        float c = dot(p, p) - 1.0;
        if (b < 0.0 && b * b > c) lit = 0.0;
        vec3 x = ring.rgb * ring.rgb * lit * abs(s.y) * 3.0;
        vec4 shown = display(x);
        gl_FragColor = vec4(shown.rgb, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

const globeGeometry = new THREE.SphereGeometry(1, 128, 64);

async function build() {
  const [rings, ...maps] = await Promise.all([
    ringsMap(),
    ...LINEUP.map((p) => (p.map ? loadMap(p.map) : Promise.resolve(venusMap()))),
  ]);
  const nightMap = await loadMap(LINEUP.find((p) => p.night).night);
  return LINEUP.map((planet, i) => {
    const turn = orientation(planet);
    const toLocal = turn.clone().invert();
    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    const globe = new THREE.Mesh(
      globeGeometry,
      globeMaterial(planet, maps[i], planet.night ? nightMap : null, planet.ringsKm ? rings : null)
    );
    globe.scale.set(1, planet.poleKm / planet.equatorKm, 1);
    group.add(globe);
    const materials = [globe.material];
    if (planet.ringsKm) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(RINGS_INNER_KM / planet.equatorKm, RINGS_OUTER_KM / planet.equatorKm, 256, 1).rotateX(
          -Math.PI / 2
        ),
        ringMaterial(planet, rings)
      );
      ring.renderOrder = 1;
      group.add(ring);
      materials.push(ring.material);
    }
    for (const m of materials) {
      m.uniforms.uSunLocal.value.copy(SUN).transformDirection(toLocal);
      m.uniforms.uViewLocal.value.set(0, 0, 1).transformDirection(toLocal);
    }
    scene.add(group);
    return { planet, group, turn };
  });
}

const grouped = (n) => Math.round(n).toLocaleString("en-GB");

/** The words under each planet, made once: place() moves them. */
function makeCards() {
  const cards = LINEUP.map((p) => {
    const card = document.createElement("section");
    card.className = "planet";
    const title = document.createElement("h2");
    title.textContent = p.name;
    card.append(title);
    if (p.note) {
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = p.note;
      card.append(note);
    }
    const list = document.createElement("dl");
    for (const [label, value] of facts(p)) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      list.append(dt, dd);
    }
    card.append(list);
    return card;
  });
  labels.replaceChildren(...cards);
  return cards;
}

/** The note along the bottom, for true sizes or the logarithmic scale. */
function scaleNote(plan, log) {
  if (log) {
    const across = (id) => {
      const p = plan.planets.find((q) => q.id === id);
      return p.equatorKm * p.pxPerKm;
    };
    const jupiter = LINEUP.find((p) => p.id === "jupiter");
    const pluto = LINEUP.find((p) => p.id === "pluto");
    const truly = Math.round(jupiter.equatorKm / pluto.equatorKm);
    const drawn = (across("jupiter") / across("pluto")).toFixed(1);
    return (
      "Sizes are on a logarithmic scale, so they keep their order but are closer together: " +
      `Jupiter is ${truly} times as wide as Pluto, but drawn only ${drawn} times as wide. Distances aren’t to scale.`
    );
  }
  const { sunPx, neptuneM } = atThisScale(plan.scale);
  return (
    `Sizes are to scale, distances aren’t. At this scale the Sun would be ${grouped(sunPx)} pixels across, ` +
    `and Neptune ${neptuneM >= 1000 ? `${(neptuneM / 1000).toFixed(1)} km` : `${grouped(neptuneM)} m`} away from it.`
  );
}

/** Lay out and draw the row, `log` of the way from true sizes to the logarithmic scale (0 to 1). */
function place(drawn, cards, log) {
  const height = window.innerHeight;
  const plan = layout(LINEUP, window.innerWidth, height, { log });
  row.style.width = `${plan.width}px`;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(plan.width, height);
  Object.assign(camera, { left: 0, right: plan.width, top: 0, bottom: -height });
  camera.updateProjectionMatrix();

  plan.planets.forEach((p, i) => {
    const { group, turn } = drawn[i];
    const k = p.equatorKm * p.pxPerKm;
    group.matrix
      .copy(turn)
      .scale(new THREE.Vector3(k, k, k))
      .setPosition(p.x, -plan.y, 0);
    group.matrixWorldNeedsUpdate = true;
    Object.assign(cards[i].style, {
      left: `${p.x}px`,
      top: `${plan.textTop}px`,
      width: `${Math.max(p.column, 112)}px`,
    });
  });
  if (log === 0 || log === 1) footnote.textContent = scaleNote(plan, log);
  renderer.render(scene, camera);
}

const drawn = await build();
const cards = makeCards();
const buttons = [...document.querySelectorAll("#scale-toggle button")];

// True sizes (0) or the logarithmic scale (1), kept in the address (#log) so a link or a
// reload keeps it.
let shown = location.hash === "#log" ? 1 : 0;
let target = shown;
let moving = 0;
const showChoice = () => {
  for (const b of buttons) b.setAttribute("aria-pressed", String(Number(b.dataset.log) === target));
};

/** Ease from where it is to `target`, redrawing as it goes. */
function moveTo(to) {
  target = to;
  showChoice();
  history.replaceState(null, "", to ? "#log" : location.pathname + location.search);
  cancelAnimationFrame(moving);
  const from = shown;
  const start = performance.now();
  const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;
  const step = (now) => {
    const t = ms ? Math.min(1, (now - start) / ms) : 1;
    const eased = t * t * (3 - 2 * t);
    shown = t === 1 ? to : from + (to - from) * eased;
    place(drawn, cards, shown);
    if (t < 1) moving = requestAnimationFrame(step);
  };
  moving = requestAnimationFrame(step);
}

for (const b of buttons) b.addEventListener("click", () => moveTo(Number(b.dataset.log)));
addEventListener("hashchange", () => moveTo(location.hash === "#log" ? 1 : 0));
showChoice();
place(drawn, cards, shown);
let pending = 0;
addEventListener("resize", () => {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => place(drawn, cards, shown));
});
document.body.classList.add("ready");

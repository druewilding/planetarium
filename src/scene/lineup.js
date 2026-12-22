// The nine planets side by side at their true sizes (planets.html), drawn the way the
// planetarium draws them: the same maps, lit by the Sun off to the left and a little
// behind you, rocky worlds flat when full like the Moon, the giants darker towards
// their edges, Saturn with its rings (Cassini's profile, as in scene/rings.js) casting
// their shadow across it and it across them, and the Earth's city lights on its night
// side. Where each one goes is lineup.js's, at true sizes or on a logarithmic scale, and
// above them, how far each is from the Sun, along a scale of its own (true or logarithmic too).

import * as THREE from "three";

import { cloudTopsMap } from "../clouds.js";
import {
  atThisScale,
  DISTANCE_TICKS,
  distanceX,
  facts,
  innerShare,
  layout,
  LINEUP,
  LOG_GAP_PX,
  orientation,
  SUN as THE_SUN,
} from "../lineup.js";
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
const header = document.querySelector("header");
const axis = document.getElementById("distances");
const SVG = "http://www.w3.org/2000/svg";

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

// The Sun: its own light, darker and redder towards its edge (as sunFace in scene/earth.js,
// shown far dimmer than it is: a screen can't dazzle).
function sunMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uExposure: { value: 1 }, uScotopic: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${glsl.DISPLAY}
      varying vec3 vNormal;
      void main() {
        float mu = max(normalize(vNormal).z, 0.0);
        vec3 face = 2.6 * vec3(1.0, 0.94, 0.84) * (vec3(0.45, 0.33, 0.2) + vec3(0.55, 0.67, 0.8) * mu);
        gl_FragColor = display(face);
      }
    `,
  });
}

const globeGeometry = new THREE.SphereGeometry(1, 128, 64);
/** Everything in the row, the Sun first: it's only there when it's turned on. */
const ALL = [THE_SUN, ...LINEUP];

async function build() {
  const [rings, ...maps] = await Promise.all([
    ringsMap(),
    ...LINEUP.map((p) => (p.map ? loadMap(p.map) : Promise.resolve(venusMap()))),
  ]);
  const nightMap = await loadMap(LINEUP.find((p) => p.night).night);
  const sun = new THREE.Group();
  sun.matrixAutoUpdate = false;
  sun.add(new THREE.Mesh(globeGeometry, sunMaterial()));
  scene.add(sun);
  const planets = LINEUP.map((planet, i) => {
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
  return [{ planet: THE_SUN, group: sun, turn: orientation(THE_SUN) }, ...planets];
}

const grouped = (n) => Math.round(n).toLocaleString("en-GB");

/** The words under each planet, made once: place() moves them. */
function makeCards() {
  const cards = ALL.map((p) => {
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

/** The note along the bottom, for the sizes and the distances as they're shown. */
function scaleNote(plan, sizesLog, distancesLog, withSun) {
  let sizes;
  if (sizesLog) {
    const across = (id) => {
      const p = plan.planets.find((q) => q.id === id);
      return p.equatorKm * p.pxPerKm;
    };
    const jupiter = LINEUP.find((p) => p.id === "jupiter");
    const pluto = LINEUP.find((p) => p.id === "pluto");
    const truly = Math.round(jupiter.equatorKm / pluto.equatorKm);
    const drawn = (across("jupiter") / across("pluto")).toFixed(1);
    sizes = `Sizes are on a logarithmic scale, so they keep their order but are closer together: Jupiter is ${truly} times as wide as Pluto, but drawn only ${drawn} times as wide.`;
  } else {
    const { sunPx, neptuneM } = atThisScale(plan.scale);
    const far = neptuneM >= 1000 ? `${(neptuneM / 1000).toFixed(1)} km` : `${grouped(neptuneM)} m`;
    sizes = withSun
      ? `Sizes are to scale, the Sun’s too: at this scale Neptune would be ${far} away from it.`
      : `Sizes are to scale: at this scale the Sun would be ${grouped(sunPx)} pixels across, and Neptune ${far} away from it.`;
  }
  const share = Math.round(innerShare() * 100);
  const distances = distancesLog
    ? `Distances along the top are on a logarithmic scale, each mark two or two and a half times further out than the last, so the inner planets get room of their own (truly, Mercury, Venus, Earth and Mars are all within the first ${share}% of the way to Pluto).`
    : `Distances along the top have a scale of their own: Mercury, Venus, Earth and Mars are all within the first ${share}% of the way to Pluto.`;
  return `${sizes} ${distances}`;
}

const svg = (name, attrs = {}, text = "") => {
  const el = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text) el.textContent = text;
  return el;
};

/**
 * The distance scale across the top, at `axisY`, from the Sun at `left` to `right`, `log`
 * of the way from true distances to logarithmic ones: its marks (each scale's own, one
 * fading in as the other fades out), a dot for each planet, and a line from each dot down
 * to its planet.
 */
function drawDistances(plan, axisY, left, right, log) {
  const at = (km) => distanceX(km, left, right, log);
  const parts = [];
  // The line itself (on the logarithmic scale, broken between the Sun and its start).
  parts.push(svg("line", { class: "axis", x1: left + LOG_GAP_PX * log, y1: axisY, x2: right, y2: axisY }));
  if (log > 0) {
    parts.push(svg("line", { class: "axis gap", x1: left, y1: axisY, x2: left + LOG_GAP_PX, y2: axisY, opacity: log }));
  }
  for (const [kind, opacity] of [
    ["true", 1 - log],
    ["log", log],
  ]) {
    if (opacity <= 0.01) continue;
    for (const { km, label } of DISTANCE_TICKS[kind]) {
      const x = at(km);
      const tick = svg("g", { opacity });
      tick.append(
        svg("line", { class: "tick", x1: x, y1: axisY - 4, x2: x, y2: axisY + 4 }),
        svg("text", { class: "tick-label", x, y: axisY - 10 }, label)
      );
      parts.push(tick);
    }
  }
  parts.push(
    svg("circle", { class: "sun", cx: left, cy: axisY, r: 7 }),
    svg("text", { class: "sun-label", x: left, y: axisY + 24 }, "Sun"),
    svg("text", { class: "caption", x: left, y: axisY - 32 }, "Distance from the Sun")
  );
  for (const p of plan.planets) {
    if (p.presence <= 0) continue;
    const x = at(p.au * 149597870.7);
    const top = plan.y - p.reach.y * plan.scale - 8;
    // (From the Sun's own mark, below its name.)
    const from = p.star ? axisY + 30 : axisY + 4;
    const bend = (top - from) / 2;
    parts.push(
      svg("path", {
        class: "leader",
        d: `M ${x} ${from} C ${x} ${from + bend}, ${p.x} ${top - bend}, ${p.x} ${top}`,
        opacity: p.presence,
      })
    );
    if (!p.star) parts.push(svg("circle", { class: "dot", cx: x, cy: axisY, r: 3.5 }));
    // (Too small to see, beside the Sun at true sizes: a faint ring shows where it is.)
    const across = 2 * p.equatorKm * p.pxPerKm;
    if (across < 2.5) {
      parts.push(
        svg("circle", {
          class: "marker",
          cx: p.x,
          cy: plan.y,
          r: 5,
          opacity: p.presence * Math.min(1, (2.5 - across) / 1.5),
        })
      );
    }
  }
  axis.replaceChildren(...parts);
}

/**
 * Lay out and draw the row: sizes `sizesLog` of the way from true to logarithmic,
 * distances `distancesLog` of the way, and the Sun `sun` of the way there (each 0 to 1).
 */
function place(drawn, cards, { sizes: sizesLog, distances: distancesLog, sun }) {
  const height = window.innerHeight;
  // The distance scale under the title, and the row below it.
  const axisY = header.getBoundingClientRect().bottom + 64;
  const plan = layout(ALL, window.innerWidth, height, {
    log: sizesLog,
    top: axisY + 40,
    // (Clear of the note along the bottom, however many lines it wraps to.)
    bottom: footnote.offsetHeight + 36,
    presence: { sun },
  });
  row.style.width = `${plan.width}px`;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(plan.width, height);
  Object.assign(camera, { left: 0, right: plan.width, top: 0, bottom: -height });
  camera.updateProjectionMatrix();
  axis.setAttribute("width", plan.width);
  axis.setAttribute("height", height);

  plan.planets.forEach((p, i) => {
    const { group, turn } = drawn[i];
    const k = p.equatorKm * p.pxPerKm;
    group.matrix
      .copy(turn)
      .scale(new THREE.Vector3(k, k, k))
      .setPosition(p.x, -plan.y, 0);
    group.matrixWorldNeedsUpdate = true;
    group.visible = p.presence > 0;
    Object.assign(cards[i].style, {
      left: `${p.x}px`,
      top: `${plan.textTop}px`,
      width: `${Math.max(p.column, 112)}px`,
      opacity: p.presence < 1 ? String(p.presence) : "",
      visibility: p.presence > 0 ? "" : "hidden",
    });
  });
  const shownNow = plan.planets.filter((p) => p.presence > 0);
  const first = shownNow[0];
  const last = shownNow.at(-1);
  drawDistances(plan, axisY, first.x - first.column / 2, last.x + last.column / 2, distancesLog);
  const settled = (t) => t === 0 || t === 1;
  if ([sizesLog, distancesLog, sun].every(settled)) {
    const before = footnote.offsetHeight;
    footnote.textContent = scaleNote(plan, sizesLog, distancesLog, sun === 1);
    // (A note of a different height moves the row: lay it out again, round it.)
    if (footnote.offsetHeight !== before) return place(drawn, cards, { sizes: sizesLog, distances: distancesLog, sun });
  }
  renderer.render(scene, camera);
}

const drawn = await build();
const cards = makeCards();

// Each scale, true (0) or logarithmic (1), and the Sun, off (0) or on (1), as shown
// (`shown`, part way while it moves) and as chosen (`target`), kept in the address
// (#sizes=log&distances=log&sun=on) so a link or a reload keeps it. (A bare #log is the
// sizes', as the first links had it.)
const CHOICES = { sizes: "log", distances: "log", sun: "on" };
const KINDS = Object.keys(CHOICES);
const fromAddress = () => {
  const hash = location.hash.slice(1);
  const params = new URLSearchParams(hash === "log" ? "sizes=log" : hash);
  return Object.fromEntries(KINDS.map((k) => [k, params.get(k) === CHOICES[k] ? 1 : 0]));
};
const shown = fromAddress();
const target = { ...shown };
const moving = { sizes: 0, distances: 0, sun: 0 };
const buttons = [...document.querySelectorAll(".toggle button")];

function showChoice() {
  for (const b of buttons) {
    const kind = b.closest(".toggle").dataset.kind;
    b.setAttribute("aria-pressed", String(Number(b.dataset.value) === target[kind]));
  }
  const params = new URLSearchParams();
  for (const k of KINDS) if (target[k]) params.set(k, CHOICES[k]);
  const hash = params.toString();
  history.replaceState(null, "", hash ? `#${hash}` : location.pathname + location.search);
}

/** Ease one scale from where it is to `to`, redrawing as it goes. */
function moveTo(kind, to) {
  target[kind] = to;
  showChoice();
  cancelAnimationFrame(moving[kind]);
  const from = shown[kind];
  const start = performance.now();
  const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;
  const step = (now) => {
    const t = ms ? Math.min(1, (now - start) / ms) : 1;
    const eased = t * t * (3 - 2 * t);
    shown[kind] = t === 1 ? to : from + (to - from) * eased;
    place(drawn, cards, shown);
    if (t < 1) moving[kind] = requestAnimationFrame(step);
  };
  moving[kind] = requestAnimationFrame(step);
}

for (const b of buttons) {
  b.addEventListener("click", () => moveTo(b.closest(".toggle").dataset.kind, Number(b.dataset.value)));
}
addEventListener("hashchange", () => {
  const wanted = fromAddress();
  for (const k of KINDS) if (wanted[k] !== target[k]) moveTo(k, wanted[k]);
});
showChoice();
place(drawn, cards, shown);
let pending = 0;
addEventListener("resize", () => {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => place(drawn, cards, shown));
});
document.body.classList.add("ready");

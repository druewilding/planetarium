import * as THREE from "three";

import {
  A,
  altAz,
  AU_KM,
  Body,
  computeSky,
  D2R,
  dirFromAltAz,
  eqVector,
  horizonFrame,
  planetPole,
  PLANETS,
  R2D,
  refract,
  setRefraction,
  SUN_ILLUMINANCE,
} from "./astro.js";
import { climb, GROUND_KM } from "./climb.js";
import { Clock } from "./clock.js";
import { cloudTopsMap } from "./clouds.js";
import { EARTH_RADIUS_KM, MOON_RADIUS_KM } from "./constants.js";
import { airmass, BINOCULARS, buildDeepSky, DARK_SKY, limitingMag, seeing } from "./deepsky.js";
import { jupiterDepthText, jupiterHeightNote, kmText, overJupiter } from "./jupiter.js";
import { createLightPollution } from "./lightpollution.js";
import { readLink, writeLink } from "./link.js";
import { earthFrom, earthshineLux, towardsBody } from "./lunar.js";
import { neptuneDepthText, neptuneHeightNote, overNeptune } from "./neptune.js";
import { PLACES } from "./places.js";
import { planetFrom, planetshineLux } from "./planetshine.js";
import { plumeStrength } from "./plume.js";
import { createProjection, eyeScale, groundGlare, telescopeGain } from "./projection.js";
import { approachPoint, approachShare, arrivalView, rideFrame } from "./ride.js";
import { ringCrossing, ringPartAt, ringProfile, uranusRingProfile } from "./rings.js";
import {
  ECLIPSE_SEEN,
  glare,
  MOON_REACH_KM,
  moonOffset,
  MOONS_OF,
  moonsOf,
  SATELLITES,
  setRingsOf,
  sunLeftByMoons,
} from "./satellites.js";
import { overSaturn, saturnDepthText, saturnHeightNote } from "./saturn.js";
import {
  ATMOSPHERES,
  averageSkyLuminance,
  createAtmosphere,
  createSkyDome,
  luminance,
  NONE,
  skyRadiance,
  transmittance,
} from "./scene/atmosphere.js";
import { createGround, createMoon, createSkylineTexture, createSun, SUN_LUMINANCE } from "./scene/bodies.js";
import { createDeepSky } from "./scene/deepsky.js";
import { createEarth } from "./scene/earth.js";
import * as glsl from "./scene/glsl.js";
import { createJets } from "./scene/jets.js";
import { setFade } from "./scene/lines.js";
import { createMilkyWay } from "./scene/milkyway.js";
import { createMoonOrbits } from "./scene/moonorbits.js";
import { createOrbits } from "./scene/orbits.js";
import { createOverlays } from "./scene/overlays.js";
import { createPlanetDiscs, discExtent } from "./scene/planets.js";
import { createPlanetPoints, createPointsMaterial, createStars } from "./scene/points.js";
import { createRings, setRingProfile } from "./scene/rings.js";
import { pathOn, towardsFrom } from "./sites.js";
import {
  craftAt,
  craftSeen,
  groundPosition,
  heightKm,
  knownAt,
  loadOrbits,
  pathOrbit,
  SPACECRAFT,
  sunFromEarth,
  theName,
} from "./spacecraft.js";
import { overSun, sunHeightNote, sunHeightText } from "./sun.js";
import {
  computeProfile,
  createTerrain,
  SAMPLES as SKYLINE_SAMPLES,
  skylineAt,
  thinWater,
  WATER_ROWS,
} from "./terrain.js";
import { formatDateFrom, formatDateTime, formatTime, startOfLocalDay } from "./timezone.js";
import { titanHeightNote } from "./titan.js";
import { hazeTopsMap } from "./titanair.js";
import { createTrail } from "./trail.js";
import { createCompass } from "./ui/compass.js";
import { createInfo } from "./ui/info.js";
import { createLabels } from "./ui/labels.js";
import { createLocation } from "./ui/location.js";
import { createLayersPanel, createSearch } from "./ui/panels.js";
import { createSensor, sensorSupported } from "./ui/sensor.js";
import { createTimebar } from "./ui/timebar.js";
import {
  createView,
  DEFAULT_FOV,
  driveGoesOn,
  lostSightText,
  MAX_FOV,
  MIN_FOV,
  nearMoonZoom,
  orbitFov,
  outOfSightView,
  overviewZoom,
  sunZoom,
} from "./ui/view.js";
import { overUranus, uranusDepthText, uranusHeightNote } from "./uranus.js";
import { heightNote } from "./venus.js";
import { changeOverRadii, enlargedOnArrival, glide, GLIDE_SECONDS, glideEndKm, leavingRate } from "./voyage.js";
import {
  alongGreatCircle,
  carriedRound,
  enlargedBesideSun,
  enlargesAnything,
  equatorKm,
  GIANTS,
  globeRadiusKm,
  hasAir,
  isPlanetWorld,
  isWorld,
  landFall,
  latLonOf,
  litPartInView,
  MOON_WORLDS,
  nextHeight,
  placeUnder,
  planetAbove,
  positionOn,
  risenPart,
  risenSun,
  surfaceDirection,
  surfaceFrame,
  surfaceLift,
  theWorld,
  trueSizeFrom,
  WORLDS,
  worldTurn,
} from "./worlds.js";

const $ = (id) => document.getElementById(id);

async function loadJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return res.json();
}

/** Load a texture and measure its mean (squared) brightness so the Moon's albedo can be normalised. */
function loadTexture(url) {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 32;
        const ctx = c.getContext("2d");
        ctx.drawImage(tex.image, 0, 0, 64, 32);
        const d = ctx.getImageData(0, 0, 64, 32).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) {
          const y = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
          sum += y * y;
        }
        resolve({ texture: tex, mean: sum / (d.length / 4) });
      },
      undefined,
      reject
    );
  });
}

// ---------------------------------------------------------------- Catalog

const GREEK = {
  α: 1,
  β: 1,
  γ: 1,
  δ: 1,
  ε: 1,
  ζ: 1,
  η: 1,
  θ: 1,
  ι: 1,
  κ: 1,
  λ: 1,
  μ: 1,
  ν: 1,
  ξ: 1,
  ο: 1,
  π: 1,
  ρ: 1,
  σ: 1,
  τ: 1,
  υ: 1,
  φ: 1,
  χ: 1,
  ψ: 1,
  ω: 1,
};

function buildCatalog(starData, constellations, deepSkyRows) {
  const gen = Object.fromEntries(constellations.map((c) => [c.id, c.gen]));
  const conName = Object.fromEntries(constellations.map((c) => [c.id, c.name]));
  const tmp = new THREE.Vector3();

  const positionOf = (ra, dec) => (sky) => {
    const d = refract(eqVector(ra, dec, tmp).applyMatrix4(sky.eqjToWorld).normalize());
    return { dir: d.clone(), ...altAz(d) };
  };

  const stars = starData.stars.map(([hip, ra, dec, mag, bv, plx, ePlx]) => {
    const [proper = "", desig = "", con = ""] = starData.names[hip] || [];
    const designation = desig && con ? `${desig} ${gen[con] || con}` : "";
    const label = proper || designation || `HIP ${hip}`;
    const bayer = desig && (GREEK[desig[0]] || /^\d/.test(desig));
    return {
      hip,
      ra,
      dec,
      mag,
      bv,
      plx, // parallax and its error (milliarcseconds), for the distance
      ePlx,
      con,
      proper,
      name: label,
      label: proper || (bayer ? designation : label),
      designation,
      conName: con && (conName[con] || con),
      subtitle: [proper && designation, con && `Star in ${conName[con] || con}`].filter(Boolean).join(" · ") || "Star",
      position: positionOf(ra, dec),
    };
  });

  const seen = new Set();
  const cons = constellations
    .filter((c) => (seen.has(c.id) ? false : seen.add(c.id)))
    .map((c) => ({ ...c, position: positionOf(c.label[0], c.label[1]) }));

  const deepSky = buildDeepSky(deepSkyRows, (ra, dec) => {
    const id = A.Constellation(ra / 15, dec).symbol;
    return { id, name: conName[id] || id };
  }).map((o) => ({ ...o, position: positionOf(o.ra, o.dec) }));

  return {
    stars,
    deepSky,
    named: stars.filter((s) => s.proper),
    constellations: cons,
    constellationLabels: constellations.map((c, i) => ({
      key: `con${i}`,
      name: c.name,
      constellation: cons.find((cc) => cc.id === c.id),
      ra: c.label[0],
      dec: c.label[1],
    })),
    starsIn: (id) => stars.filter((s) => s.con === id && s.mag < 4.5).sort((a, b) => a.mag - b.mag),
  };
}

// ---------------------------------------------------------------- App

async function main() {
  const canvas = $("sky");
  const [starData, constellationData, deepSkyData, cities, land, moonTex, milkyWayTex] = await Promise.all([
    loadJSON("data/stars.json"),
    loadJSON("data/constellations.json"),
    loadJSON("data/deepsky.json"),
    loadJSON("data/cities.json"),
    loadJSON("data/land.json"),
    loadTexture("textures/moon.jpg"),
    new THREE.TextureLoader().loadAsync("textures/milkyway.jpg"),
  ]);
  const catalog = buildCatalog(starData, constellationData, deepSkyData);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.5, 5000);

  const atmosphere = createAtmosphere(renderer, { coarse });
  const projection = createProjection(camera);
  const shared = {
    ...projection.uniforms,
    uSky: { value: atmosphere.texture },
    uSkyUnstore: atmosphere.unstore,
    uExposure: { value: 1 },
    uScotopic: { value: 0 },
    uRefract: { value: 1 },
    uExtK: { value: 0.2 },
    uBoost: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uSizeScale: { value: 1 },
    // The land's skyline, for every sky shader (see glsl.LAND).
    uHorizon: { value: createSkylineTexture() },
    uTerrain: { value: 0 },
    uSunk: { value: 0 }, // 1 while the land's sunk below you, rising: its skyline counts with no hills too
    uSeeThrough: { value: 0 },
  };

  scene.add(createSkyDome(shared, glsl));
  const overlays = createOverlays(shared, glsl, constellationData);
  scene.add(...overlays.groups);

  const starMaterial = createPointsMaterial(shared, glsl, 1000);
  const milkyWay = createMilkyWay(shared, glsl, milkyWayTex);
  overlays.eqj.add(milkyWay);
  const deepSky = createDeepSky(shared, glsl, catalog.deepSky);
  overlays.eqj.add(deepSky.mesh);
  overlays.eqj.add(createStars(starData, starMaterial));
  const planetPoints = createPlanetPoints(PLANETS, createPointsMaterial(shared, glsl, 1000));
  // Orbits (shown from up above the Earth), in the same J2000 frame as the stars.
  const orbits = createOrbits(shared, glsl);
  overlays.eqj.add(orbits.group);
  scene.add(planetPoints.points);
  const planetDiscs = createPlanetDiscs(shared, glsl, PLANETS);
  scene.add(planetDiscs.group);
  // From Mercury, the Earth and the Moon are lights in the sky too, drawn as the
  // planets are: points, and discs with phases zoomed right in (computeSky's `far`).
  const FAR = [
    {
      id: "Earth",
      name: "Earth",
      radiusKm: EARTH_RADIUS_KM,
      color: [0.82, 0.9, 1.0],
      surface: [0.6, 0.7, 0.9],
      albedo: 0.37,
    },
    {
      id: "Moon",
      name: "Moon",
      radiusKm: MOON_RADIUS_KM,
      color: [1.0, 0.97, 0.92],
      surface: [0.62, 0.6, 0.57],
      albedo: 0.12,
      rocky: true,
    },
  ];
  const farPoints = createPlanetPoints(FAR, planetPoints.points.material);
  const farDiscs = createPlanetDiscs(shared, glsl, FAR);
  scene.add(farPoints.points, farDiscs.group);
  // Standing on a planet with moons of its own (Mars), they're close overhead: Phobos
  // is a third as wide as the full Moon from home. Drawn as the lumpy potatoes they
  // are (see shapeOf in planets.js), over their points as they grow, as a planet is.
  // (And from one of them, the other: Deimos from Phobos.) Keyed by the planet.
  const nearDiscs = Object.fromEntries(
    Object.values(WORLDS)
      .filter((w) => w.moons)
      .map((w) => {
        const defs = w.moons.map((id) => SATELLITES.find((m) => m.id === id));
        const d = createPlanetDiscs(
          shared,
          glsl,
          defs.map((m) => ({ ...m, surface: m.color, rocky: true }))
        );
        scene.add(d.group);
        return [w.planet, d];
      })
  );
  // Moons of the planets: drawn after their discs, so the ones in front show.
  const satellitePoints = createPlanetPoints(SATELLITES, planetPoints.points.material);
  satellitePoints.points.renderOrder = 5.3;
  scene.add(satellitePoints.points);
  // (And our Moon's round the Earth, seen from another planet, where the Earth's a planet too.)
  const moonOrbits = createMoonOrbits(shared, glsl, [
    ...SATELLITES,
    { id: "Moon", parent: "Earth", orbitColor: "moon" },
  ]);
  const EARTH_DISC = { radiusKm: EARTH_RADIUS_KM, flattening: 0.00335 };
  scene.add(moonOrbits.group);
  // The spacecraft going round the Earth (the ISS and the others), once their orbits are in.
  const craftPoints = createPlanetPoints(SPACECRAFT, planetPoints.points.material);
  craftPoints.points.renderOrder = 5.4;
  scene.add(craftPoints.points);
  let craftOrbits = {};
  let pendingRide = null; // a spacecraft a link rides, waiting for its orbit
  const orbitsIn = (o) => {
    craftOrbits = { ...craftOrbits, ...o };
    groundSky = null; // (worked out again with them, even with the clock stopped)
    if (sky) info?.update(true);
  };
  const orbitsLoaded = Promise.allSettled([
    loadOrbits()
      .then(orbitsIn)
      .catch((err) => console.warn("Couldn’t load the spacecraft’s orbits", err)),
    // The Webb telescope's path, from Horizons, as it's flown and as it's planned.
    loadJSON("data/jwst.json")
      .then((d) => orbitsIn({ jwst: pathOrbit(d) }))
      .catch((err) => console.warn("Couldn’t load the Webb telescope’s path", err)),
  ]);
  // A link to a ride whose orbit never came (offline, the first time): say so, and
  // look round from the ground instead (the link's view was for up there).
  orbitsLoaded.then(() => {
    if (!pendingRide || craftOrbits[pendingRide]) return;
    const def = SPACECRAFT.find((d) => d.id === pendingRide);
    pendingRide = null;
    showToast(
      `Couldn’t get ${theName(def)}’s orbit (it needs a connection the first time), so you’re still on the ground.`,
      8000
    );
    if (sky) view.lookTo(defaultView(sky));
  });

  moonTex.texture.colorSpace = THREE.NoColorSpace;
  moonTex.texture.wrapS = THREE.RepeatWrapping;
  moonTex.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const moon = createMoon(shared, glsl, moonTex.texture, moonTex.mean);
  const sun = createSun(shared, glsl);
  const ground = createGround(shared, glsl);
  scene.add(moon.mesh, moon.glow, sun.mesh, ground.mesh);

  // The Earth seen from above (Lift off). Its maps load the first time you go up.
  const earth = createEarth(shared, glsl);
  scene.add(earth.mesh);
  // The Moon seen from above it (once you've gone there and lifted off).
  const moonGlobe = createEarth(shared, glsl, { world: "moon", map: moonTex.texture, mapMean: moonTex.mean });
  scene.add(moonGlobe.mesh);
  // Mercury, Mars and Pluto seen from above them. Each one's map loads the first time you go
  // there (and is tried again next time, if it didn't come).
  const mercuryGlobe = createEarth(shared, glsl, { world: "mercury" });
  scene.add(mercuryGlobe.mesh);
  const marsGlobe = createEarth(shared, glsl, { world: "mars" });
  scene.add(marsGlobe.mesh);
  const plutoGlobe = createEarth(shared, glsl, { world: "pluto" });
  scene.add(plutoGlobe.mesh);
  // The Sun seen from above it: its own light, with no map (see glowing in scene/earth.js).
  const sunGlobe = createEarth(shared, glsl, { world: "sun" });
  scene.add(sunGlobe.mesh);
  // The planets' moons you can stand on (Phobos and Deimos, taken as round, and Jupiter's big four)
  // seen from above them. (Standing on one, its planet is the globe in the sky, so its
  // map's wanted too.)
  const moonGlobes = Object.fromEntries(MOON_WORLDS.map((w) => [w, createEarth(shared, glsl, { world: w })]));
  for (const g of Object.values(moonGlobes)) scene.add(g.mesh);
  // Jupiter, Saturn, Uranus and Neptune seen from above: the tops of their clouds, from Hubble's maps.
  const giantGlobes = Object.fromEntries(GIANTS.map((w) => [w, createEarth(shared, glsl, { world: w })]));
  for (const g of Object.values(giantGlobes)) scene.add(g.mesh);
  // Saturn's and Uranus's rings close up (see scene/rings.js), and their profiles, once they're in.
  const ringMeshes = Object.fromEntries(
    GIANTS.filter((w) => WORLDS[w].rings).map((w) => [
      w,
      createRings(shared, glsl, {
        planet: WORLDS[w].planet,
        equatorKm: WORLDS[w].equatorKm,
        squash: WORLDS[w].poleKm / WORLDS[w].equatorKm,
      }),
    ])
  );
  for (const r of Object.values(ringMeshes)) scene.add(r.mesh);
  // Enceladus's jets (see scene/jets.js).
  const jets = createJets(shared, glsl);
  scene.add(jets.mesh);
  // Each ringed planet's profile (see ringProfile in rings.js), by its id ("Saturn"), once it's in.
  // (Uranus's is built from a table of its rings; Saturn's measured profile is fetched.)
  const ringProfiles = {};
  const addRings = (profile) => {
    ringProfiles[profile.planet] = profile;
    setRingProfile(profile);
    setRingsOf(profile.planet, profile); // (their shadow on its moons)
  };
  addRings(uranusRingProfile());
  fetch("data/saturn-rings.json")
    .then((r) => r.json())
    .then((json) => addRings(ringProfile(json)))
    .catch((err) => console.warn("Couldn’t load the profile of Saturn’s rings", err));
  const worldMaps = {}; // world → the promise of its map
  /** Load the map of a world whose map isn't in yet (Mercury's, Mars's…): any other, nothing. */
  function loadWorldMap(to) {
    if (planetAbove(to)) loadMapOf(planetAbove(to));
    // (And a moon drawn as its globe in its sky: Charon's, from Pluto.)
    for (const m of WORLDS[to]?.moons ?? []) if (WORLDS[m.toLowerCase()]?.globeInSky) loadMapOf(m.toLowerCase());
    loadMapOf(to);
  }
  /** Load just this world's map, if it isn't in yet. */
  function loadMapOf(to) {
    const g = {
      mercury: mercuryGlobe,
      mars: marsGlobe,
      pluto: plutoGlobe,
      ...giantGlobes,
      ...moonGlobes,
    }[to];
    // (Titan's, seen from above, is the top of its haze: see below.)
    if (!g || (WORLDS[to].clouds && WORLDS[to].orbits)) return;
    worldMaps[to] ??= loadTexture(PLACES[to].map)
      .then(({ texture, mean }) => {
        texture.colorSpace = THREE.NoColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        // (As bright next to the Moon's rock as its albedo is.)
        g.setMap(texture, mean, WORLDS[to].albedo / WORLDS.moon.albedo);
      })
      .catch((err) => {
        console.warn(`Couldn’t load the map of ${WORLDS[to].name}`, err);
        delete worldMaps[to];
      });
  }
  // Venus seen from above: the top of its clouds, almost featureless in visible light
  // (see cloudTopsMap), and far brighter than the Moon's rock.
  const venusGlobe = createEarth(shared, glsl, { world: "venus" });
  scene.add(venusGlobe.mesh);
  // And Titan: the top of its orange haze (see hazeTopsMap), hiding its ground.
  {
    const tops = hazeTopsMap();
    const texture = new THREE.DataTexture(tops.data, tops.width, tops.height);
    texture.colorSpace = THREE.NoColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    moonGlobes.titan.setMap(texture, tops.mean, WORLDS.titan.albedo / WORLDS.moon.albedo);
  }
  {
    const tops = cloudTopsMap();
    const texture = new THREE.DataTexture(tops.data, tops.width, tops.height);
    texture.colorSpace = THREE.NoColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    venusGlobe.setMap(texture, tops.mean, WORLDS.venus.albedo / WORLDS.moon.albedo);
  }
  const loadEarthMaps = () =>
    Promise.all(
      ["textures/earth-day.jpg", "textures/earth-night.jpg", "textures/earth-ocean.jpg"].map((url) =>
        new THREE.TextureLoader().loadAsync(url)
      )
    );

  // Hills and mountains on the horizon, loaded for wherever you're standing.
  const terrain = createTerrain({ onReady: () => info?.update(true) });
  let skyline = null; // the profile the ground is showing
  let skylineFade = 0;
  // The glow of towns and cities on the night sky, for wherever you're standing.
  const lightPollution = createLightPollution({ onReady: () => info?.update(true) });
  let cityGlow = null; // the table the sky is showing
  let cityFade = 0;
  /**
   * The glow over where you're standing, once it's worked out: not while gliding
   * to a new place, and not at all (nor its tiles fetched) with it turned off.
   */
  const cityGlowHere = () =>
    locTween || offEarth() || !layers.lightPollution || !layers.atmosphere ? null : lightPollution.glowFor(loc);
  function updateCityGlow(dt) {
    const want = cityGlowHere();
    // A new glow for much the same place (a step away, or worked out again) just
    // takes over; otherwise fade the old one out, swap, then fade the new one in.
    if (want && cityGlow && want !== cityGlow) cityGlow = want;
    if (want !== cityGlow) {
      cityFade = Math.max(0, cityFade - dt * 2);
      if (cityFade === 0) cityGlow = want;
    } else if (cityGlow) cityFade = Math.min(1, cityFade + dt);
  }
  let flight = null; // a flight across the land: skylines along the way (see flyTo)
  /** Altitude (degrees) of the land's skyline towards an azimuth; 0 for a flat horizon. */
  const skylineAlt = (az) => (skyline && skylineFade > 0.5 ? skylineAt(skyline, az) : 0);
  /** Is this direction behind solid ground (or the hills)? */
  function behindLand(dir, margin = 0.25) {
    // Up above it, the world itself is in the way.
    if (isAloft()) return aloft.belowRadius > 0 && dir.angleTo(aloft.belowDir) < aloft.belowRadius - margin * D2R;
    if (!layers.ground) return false;
    const { alt, az } = altAz(dir);
    return alt < skylineAlt(az) - margin;
  }
  function updateSkyline(dt) {
    if (flight) {
      // Flying: blend between the skylines worked out along the way.
      const n = flight.frames.length - 1;
      const x = (locTween ? locTween.k : 1) * n;
      const i = Math.min(n - 1, Math.floor(x));
      const f = x - i;
      const [a, b] = [flight.frames[i], flight.frames[i + 1]];
      const out = flight.view.altitude;
      for (let j = 0; j < out.length; j++) out[j] = a[j] + (b[j] - a[j]) * f;
      ground.setSkylineAltitudes(out, flight.top);
      const [wa, wb] = [flight.water[i], flight.water[i + 1]];
      const wet = flight.view.water;
      if (wa && wb) for (let j = 0; j < wet.length; j++) wet[j] = wa[j] + (wb[j] - wa[j]) * f;
      ground.setWater(wa && wb ? wet : null, SKYLINE_SAMPLES);
      skyline = flight.view;
      skylineFade = 1;
      if (!locTween) {
        skyline = flight.final; // landed
        ground.setSkyline(skyline);
        landSunk = false;
        flight = null;
      }
      return;
    }
    // (Other worlds' horizons are flat: there are no height maps for them here.)
    const want = layers.terrain && !locTween && !offEarth() ? terrain.profileFor(loc) : null;
    if (want !== skyline) {
      // Fade the old skyline out, swap, then fade the new one in.
      skylineFade = Math.max(0, skylineFade - dt * 4);
      if (skylineFade === 0) {
        skyline = want;
        ground.setSkyline(skyline);
        landSunk = false; // (sink it again, if you're up)
      }
    } else if (skyline) skylineFade = Math.min(1, skylineFade + dt * 2.5);
  }

  const labels = createLabels($("labels"));
  let info = null;

  // ---- State ----
  const clock = new Clock();
  let selection = null;
  let sky = null;
  let loc = null; // current (possibly mid-animation) location
  let locTween = null;
  let layers = {};
  let exposure = 1;
  let globalLimit = 6; // the faintest magnitude you can see, by eye
  // Zoomed in, as through binoculars or a telescope: fainter still (see telescopeGain).
  const zoomedLimit = () => globalLimit + shared.uBoost.value;
  // Up above the Earth (see Lift off, below).
  const aloft = {
    km: 0,
    frame: null, // Matrix4, J2000 → view, held still against the stars
    dir: null, // Vector3, where above the Earth you are (J2000, from its centre)
    startedAt: 0, // when you took off (performance.now())
    tipped: true, // tipped the view down towards the Earth since taking off? (see tipTowardEarth)
    tween: null, // { to, t (s), duration, and either curve (see climb.js; rise or landing) or from }
    before: null, // the view you had on the ground, to come back to
    takeoff: 0, // the moment you took off (clock time): with the place, it fixes where you are
    move: null, // gliding round the Earth to a new place: { from, to (frame quaternions), fromDir, toDir, t }
    turned: false, // moved round the Earth by hand since taking off (see grabEarth)
    spin: null, // still turning after you let go of the Earth: { axis (J2000), rate (rad/s) }
    belowDir: new THREE.Vector3(0, -1, 0), // from you to the centre of the world below you (view frame)
    belowRadius: 0, // its angular radius as you see it, radians
    voyage: null, // flying to another world (see goToWorld)
    ride: null, // riding a spacecraft (see rideCraft)
  };
  const isAloft = () => aloft.frame !== null;

  // ---- Which world you're on ----
  // The Earth, the Moon, a planet, or one of Mars's moons. `loc` is always your place on the Earth: the
  // clock keeps its time zone, and Go there on the Earth takes you back there.
  // Anywhere else, `worldSpot` is where you're standing, in that world's own
  // latitude and longitude.
  let world = "earth";
  let worldSpot = null; // { lat, lon, name }
  const onMoon = () => world === "moon";
  /** Anywhere but the Earth: no air, no hills or towns, no light pollution. */
  const offEarth = () => world !== "earth";
  /** No air where you are: the sky's black by day, with no twilight, and a sharp horizon. */
  const airless = () => !hasAir(world);
  /** Venus's clouds (see clouds.js), on a world wrapped in them, or null. */
  const clouds = () => WORLDS[world].clouds ?? null;
  /** A giant planet, with no ground (Jupiter, Saturn, Uranus, Neptune): heights over it are from its core, far below its clouds. */
  const giant = (w) => GIANTS.includes(w);
  /** Where you are over a giant planet, in words: "60 km above the clouds", "At the core". */
  const DEPTH_TEXT = {
    jupiter: jupiterDepthText,
    saturn: saturnDepthText,
    uranus: uranusDepthText,
    neptune: neptuneDepthText,
  };
  /** A place name for after "over": "the Great Red Spot", "the Hexagon", or as it is elsewhere. */
  const overPlace = (w, name) =>
    ({ jupiter: overJupiter, saturn: overSaturn, uranus: overUranus, neptune: overNeptune, sun: overSun })[w]?.(name) ??
    name;
  // Under Venus's clouds (0 out of them, 1 deep in): the sky's lines and names fade to
  // a ghost, and the stars' names go, so it feels like the overcast it is (see frame).
  let cloudVeil = 0;
  // The motor drive (see startDrive): { sel, since (performance.now()), last (its direction last frame) }.
  let drive = null;
  let lastVeil = -1;
  const SKY_LINES = ["ecliptic", "equator", "eqGrid"];
  /** Above the clouds, on a world with them (or anywhere, on one without): 0…1, fading over their top. */
  const overClouds = (km = isAloft() ? aloft.km : 0) =>
    clouds() ? THREE.MathUtils.smoothstep(km, clouds().top, clouds().top + 2) : 1;
  /** On a planet (Mercury, Venus, Mars, Jupiter), out among them: the Earth's one of the lights in the sky. */
  const onPlanet = () => isPlanetWorld(world);
  /** Where you stand (or float over) on the world you're on. */
  const here = () => (offEarth() ? worldSpot : loc);
  const worldRadius = () => WORLDS[world].radiusKm;
  /** How far up or down the world's surface is under you, from its mean size (km: see surfaceLift). */
  const liftHere = () => (aloft.dir ? surfaceLift(world, aloft.dir, clock.ms) : 0);
  /**
   * How far you are from the centre of the world below you, `km` up, in its globe's radii
   * (over Jupiter, the top of its clouds, not its core 60,000 km below them). On a squashed
   * world, the radii of the ball that fits its surface right under you, so you're always
   * above it, over the poles too.
   */
  const inGlobeRadii = (km = aloft.km) => {
    const lift = liftHere();
    return (worldRadius() + km + lift) / (globeRadiusKm(world) + lift);
  };
  /** A name for a place on the world you're on (not the Earth). */
  const placeName = (lat, lon, on = world) => PLACES[on].placeName(lat, lon);
  /** The view frame standing at `place` on the world you're on, at `ms` (as the sky's own, on the Earth). */
  const groundFrame = (place, ms, out = new THREE.Matrix4()) =>
    offEarth() ? surfaceFrame(world, place.lat, place.lon, ms, out) : horizonFrame(ms, place, out);
  /** Out through `place` from the centre of the world you're on (J2000). */
  const groundDir = (place, ms) => toVector3(surfaceDirection(world, place.lat, place.lon, ms));
  const EYE_KM = 0.002; // (no hills off the Earth here: eye height on flat ground)
  /** The world you'd stand on, for a planet's id ("Mercury" → "mercury"), if you can. */
  const worldOf = (planetId) => Object.keys(WORLDS).find((w) => WORLDS[w].planet === planetId) ?? null;
  /** Is this selection the world you're on (or up above)? */
  const isWorldBelow = (sel) =>
    sel?.type === "earth"
      ? world === "earth"
      : sel?.type === "moon"
        ? world === "moon"
        : sel?.type === "satellite"
          ? WORLDS[world].satellite === sel.id
          : sel?.type === "sun"
            ? world === "sun"
            : sel?.type === "planet" && worldOf(sel.id) === world;
  /** The world you're on, as a selection. */
  const selectWorld = () =>
    world === "earth"
      ? selectEarth()
      : world === "moon"
        ? selectMoon()
        : world === "sun"
          ? selectSun()
          : WORLDS[world].satellite
            ? selectSatellite(SATELLITES.find((m) => m.id === WORLDS[world].satellite))
            : selectPlanet(PLANETS.find((p) => p.id === WORLDS[world].planet));
  /** The world you'd stand on, for one of the planets' moons ("Phobos" → "phobos"), if you can. */
  const worldOfMoon = (id) => Object.keys(WORLDS).find((w) => WORLDS[w].satellite === id) ?? null;
  /** The planet whose moons are close by in your sky: the one you're on (Mars), or the one yours goes round. */
  const nearPlanet = () => (WORLDS[world].moons ? WORLDS[world].planet : (WORLDS[world].orbits ?? null));
  /** Standing on a planet's moon, the planet (as in a sky's planets), huge in its sky: drawn as its globe. */
  const isPlanetAbove = (p) => !!p?.id && p.id.toLowerCase() === planetAbove(world);
  /** A moon drawn as its own globe in the sky of the planet you're on: Charon, from Pluto, nearly 4° across. */
  const globeInSky = (id) => isWorld(id) && !!WORLDS[id].globeInSky && planetAbove(id) === world;
  /** Behind the planet your moon goes round (from Phobos, Mars hides a quarter of the sky)? Not its own middle. */
  function behindPlanetAbove(dir) {
    const p = planetAbove(world) && sky?.planets.find(isPlanetAbove);
    if (!p) return false;
    const a = dir.angleTo(p.dir);
    return a > 1e-6 && a < shownRadius(p); // (as drawn: true to size, see shownRadius)
  }
  /**
   * On a world whose moons can cover part of the Sun (Mars, or Phobos), take that out of
   * its light; and by Saturn, under its rings' shadow, what they take out of it.
   */
  function moonsOverSun(s) {
    const w = WORLDS[s.world];
    const planet = w?.moons ? w.planet : w?.orbits;
    if (planet) s.sun.visibleFraction *= sunLeftByMoons(s, planet);
    const p = planet && WORLDS[planet.toLowerCase()]?.rings ? s.planets.find((x) => x.id === planet) : null;
    const rings = planet && ringProfiles[planet];
    if (p && rings) {
      const you = p.vecAU.clone().multiplyScalar(-AU_KM);
      const crossing = ringCrossing(rings, you, s.sun.trueDir, planetPole(planet, s));
      // (For the Sun's card: which ring it's behind, and how much gets through.)
      if (crossing && crossing.through < 0.999) {
        s.sun.visibleFraction *= crossing.through;
        // (In running text: "the B ring", "ring 6".)
        s.sun.behindRings = {
          part: ringPartAt(crossing.rKm, planet)?.phrase ?? "the rings",
          through: crossing.through,
        };
      }
    }
    return s;
  }
  /** Standing on another world, for computeSky: where you are, and your horizon. */
  const worldGroundFrame = new THREE.Matrix4();
  function onWorldGround(ms = clock.ms, spot = worldSpot, km = EYE_KM) {
    return {
      posAU: positionOn(world, spot.lat, spot.lon, ms, km),
      eqjToWorld: surfaceFrame(world, spot.lat, spot.lon, ms, worldGroundFrame),
      air: 0,
      world,
    };
  }

  const location = createLocation({
    cities,
    land,
    getTime: () => clock.ms,
    onChange: (next, { animate } = {}) => setLocation(next, animate),
    // (On another world, the button opens its map, with its places.)
    getWorld: () => world,
    spot: {
      getSpot: () => (spotTween ? spotTween.to : worldSpot),
      onChange: (place) => setWorldSpot(place, true),
    },
  });

  /**
   * Stand at (or, up above the Earth, float over) `next`. `at`: up there, the
   * moment to float over it as it is then (default now). Returns where you'll be
   * up there ({frame, dir}), if you're up.
   */
  function setLocation(next, animate, { duration = 1.6, at = clock.ms } = {}) {
    // Mountains belong to where you were standing.
    if (selection?.type === "feature") select(null);
    location.set(next);
    // On another world: your home back on the Earth (its clock, and where you go back to).
    // (And on the way to another world, just where home is: the flight carries on.)
    if (offEarth() || aloft.voyage) {
      loc = { ...next };
      locTween = null;
      showPlace();
      return null;
    }
    // Up above the Earth: glide round it to float over the new place instead.
    let there = null;
    if (isAloft() && !aloft.tween?.landing) {
      stepOff();
      there = moveAloftOver(next, animate && !!loc, at);
      duration = MOVE_SECONDS;
    }
    if (!loc || !animate) {
      loc = { ...next };
      locTween = null;
      return there;
    }
    let dLon = next.lon - loc.lon;
    dLon = ((dLon + 540) % 360) - 180;
    // Crossing the equator: turn around, so you keep facing the Sun's side of the sky
    // (south in the north, north in the south) and its daily path still makes sense.
    if (!isAloft() && Math.sign(next.lat || 1) !== Math.sign(loc.lat || 1)) view.lookTo({ az: view.state.az + 180 });
    locTween = { from: { ...loc }, to: next, dLon, t: 0, k: 0, duration };
    return there;
  }

  /**
   * Stand at (or, up above it, float over) `next` on the world you're on (not the
   * Earth): { lat, lon, name }.
   * Animated, you glide across the ground to it.
   */
  let spotTween = null;
  function setWorldSpot(next, animate) {
    // (On the way there, it's where you'll come down: the flight carries on.)
    if (isAloft() && !aloft.tween?.landing && !aloft.voyage) {
      worldSpot = { ...next };
      moveAloftOver(next, animate);
    } else if (!animate || !worldSpot || aloft.voyage) {
      worldSpot = { ...next };
      spotTween = null;
    } else spotTween = { from: { ...worldSpot }, to: { ...next }, t: 0 };
    showPlace();
  }
  /**
   * The place on the button: your place on the Earth ("Copenhagen, Denmark"), or on the
   * world you're on, with the world's name the way a country follows a town
   * ("Beethoven Basin, Mercury"), so you can tell at a glance where you are.
   */
  function showPlace() {
    if (offEarth()) $("location-name").textContent = `${(spotTween?.to ?? worldSpot).name}, ${WORLDS[world].name}`;
    else location.set(locTween?.to ?? loc);
  }

  function updateLocationTween(dt) {
    if (spotTween) {
      const m = spotTween;
      m.t = Math.min(1, m.t + dt / 1.6);
      const k = m.t < 0.5 ? 2 * m.t ** 2 : 1 - (-2 * m.t + 2) ** 2 / 2;
      worldSpot = { ...m.to, ...alongGreatCircle(m.from, m.to, k) };
      if (m.t >= 1) {
        worldSpot = { ...m.to };
        spotTween = null;
      }
    }
    if (!locTween) return;
    locTween.t = Math.min(1, locTween.t + dt / locTween.duration);
    const k = locTween.t < 0.5 ? 2 * locTween.t ** 2 : 1 - (-2 * locTween.t + 2) ** 2 / 2;
    locTween.k = k;
    const lon = locTween.from.lon + locTween.dLon * k;
    loc = {
      ...locTween.to,
      lat: locTween.from.lat + (locTween.to.lat - locTween.from.lat) * k,
      lon: ((((lon + 180) % 360) + 360) % 360) - 180,
    };
    if (locTween.t >= 1) {
      loc = { ...locTween.to };
      locTween = null;
    }
  }

  // A shared link says where and when; otherwise it's here and now.
  const link = readLink(window.location.hash);
  if (link?.place) setLocation(location.fromLink(link.place.lat, link.place.lon, link.place.tz), false);
  else {
    setLocation(location.initialGuess(), false);
    location.requestGeolocation();
  }
  if (link?.time != null) clock.set(link.time, { animate: false });

  // ---- View ----
  /** Altitude to look at so the horizon sits just above the time controls. */
  function horizonAltitude(fov) {
    const h = window.innerHeight;
    const barTop = document.querySelector(".timebar").getBoundingClientRect().top;
    const y = Math.min(h * 0.85, barTop - 24); // horizon's screen position
    return projection.altitudeForHorizonAt(-(y - h / 2) / (h / 2), fov);
  }
  /**
   * After taking off: tip the view down towards the Earth, far enough for its
   * edge to rise into the bottom of the view (above the time bar) once you're
   * `km` up, but never so far that what you were looking at leaves the top of it.
   */
  const tipAxis = new THREE.Vector3();
  function tipTowardEarth(km, duration) {
    const h = window.innerHeight;
    const fov = view.state.fov;
    const angleAt = (y) => Math.abs(projection.altitudeForHorizonAt(-(y - h / 2) / (h / 2), fov)) * D2R;
    const barTop = document.querySelector(".timebar").getBoundingClientRect().top;
    const below = angleAt(barTop - 40); // how far below the middle the Earth's edge should sit
    const above = angleAt(h * 0.25); // how far above the middle what you were looking at may go
    const toEarth = belowSeen();
    const edge = toEarth.angleTo(MIDDLE) - Math.asin(Math.min(1, 1 / inGlobeRadii(km)));
    const tip = Math.min(Math.max(0, edge - below), above);
    if (tip < 1 * D2R) return; // (the Earth's already in view)
    tipAxis.crossVectors(MIDDLE, toEarth).normalize();
    const turn = new THREE.Quaternion().setFromAxisAngle(tipAxis, tip);
    faceEuler.setFromQuaternion(camera.quaternion.clone().multiply(turn), "YXZ");
    view.lookTo({ alt: faceEuler.x * R2D, az: -faceEuler.y * R2D, roll: faceEuler.z * R2D }, { duration });
  }
  const faceFov = () => orbitFov(view.state.fov);
  /** The direction of the world below you, in the camera's own frame. */
  const belowSeen = () => aloft.belowDir.clone().applyQuaternion(camera.quaternion.clone().invert());
  const MIDDLE = new THREE.Vector3(0, 0, -1); // straight ahead
  /**
   * Turn to put the world below you (the Earth, or the Moon) in the middle of the
   * view (or at `spot`), as little as possible: the view stays tilted however it
   * was (north up, say).
   */
  const faceEuler = new THREE.Euler();
  function faceEarth({ duration, spot = MIDDLE } = {}) {
    const fov = faceFov();
    const turn = new THREE.Quaternion().setFromUnitVectors(spot, belowSeen());
    faceEuler.setFromQuaternion(camera.quaternion.clone().multiply(turn), "YXZ");
    view.lookTo(
      { alt: faceEuler.x * R2D, az: -faceEuler.y * R2D, roll: faceEuler.z * R2D, fov },
      duration ? { duration } : undefined
    );
  }
  /**
   * Face the Sun or Moon if up (keeping the horizon in view), else the equator side
   * of the sky. On the Moon, the Earth first, then the Sun; on Mercury, the Sun,
   * then the Earth, then Venus.
   */
  function defaultView(s, fov = DEFAULT_FOV) {
    const base = horizonAltitude(fov);
    const order = onMoon()
      ? [s.earth, s.sun]
      : planetAbove(world)
        ? [s.planets.find(isPlanetAbove), s.sun, s.earth]
        : offEarth()
          ? [s.sun, s.earth, s.planets.find((p) => p.id === "Venus")]
          : [s.sun, s.moon];
    const body = order.find((b) => b.alt > 3);
    if (!body) return { alt: base, az: here().lat >= 0 ? 180 : 0, fov };
    // Tilt up only as far as needed to keep the body comfortably on screen.
    return { alt: Math.max(base, body.alt - fov / 2 + 12), az: body.az, fov };
  }

  const sensor = createSensor();
  const view = createView(camera, canvas, {
    onClick: pick,
    unproject: projection.unproject,
    sensor,
    // Up above the Earth, a drag that starts on it turns it like a ball (see grabEarth).
    grab: { start: (x, y) => grabEarth(x, y), move: (x, y, dt) => dragEarth(x, y, dt), end: (g) => letGoOfEarth(g) },
  });
  {
    view.lookTo(defaultView(computeSky(clock.ms, loc)));
    view.update(10);
    // (Aimed again after the first frame, once the time bar has its real height.)
  }
  $("zoom-in").addEventListener("click", () => view.zoom(0.6));
  $("zoom-out").addEventListener("click", () => view.zoom(1 / 0.6));

  // ---- Reset: back to the starting view (facing the Sun or Moon, else the equator side) ----
  const resetBtn = $("reset-view");
  function resetView() {
    beforeLookUp = null;
    // With the phone doing the aiming, only the zoom can go back.
    if (isAloft()) faceEarth();
    else view.lookTo(sensor.active ? { fov: DEFAULT_FOV } : defaultView(sky));
  }
  /** Has the view been turned, tilted or zoomed away from where Reset would take it? */
  function awayFromDefault() {
    const fovOff = Math.abs(view.state.fov - DEFAULT_FOV) > 2;
    if (sensor.active) return fovOff;
    // (Up above: facing the Earth, any way round, zoomed out as Face the Earth leaves it.)
    if (isAloft()) return belowSeen().angleTo(MIDDLE) > 4 * D2R || zoomedAway();
    const d = defaultView(sky);
    const azOff = Math.abs(((view.state.az - d.az + 540) % 360) - 180) > 4;
    return fovOff || azOff || Math.abs(view.state.alt - d.alt) > 4;
  }
  resetBtn.addEventListener("click", resetView);
  // Up above, Face the Earth turns you as well: this only zooms back out (as far as Face the Earth would).
  const resetZoomBtn = $("reset-zoom");
  const zoomedAway = () => Math.abs(view.state.fov - faceFov()) > 1;
  resetZoomBtn.addEventListener("click", () => view.lookTo({ fov: faceFov() }));
  window.addEventListener("keydown", (e) => {
    if (e.key === "0" && !e.target.closest("input, textarea, select, dialog, [role=slider]")) resetView();
  });

  // ---- Panels ----
  const layersPanel = createLayersPanel({
    onChange: (l) => {
      layers = { ...l };
      for (const [key, obj] of Object.entries(overlays.layers)) obj.visible = !!layers[key];
      lastVeil = -1; // (and their fade under Venus's clouds: see frame)
      milkyWay.visible = !!layers.milkyWay;
      deepSky.mesh.visible = !!layers.deepSky;
    },
  });

  const timebar = createTimebar({ clock, getLocation: () => loc, onEclipse: (body, ms) => goToEclipse(body, ms) });

  const infoPanel = $("info");
  // Up above the Earth (or the Moon), the info panel still talks about the sky from
  // your spot on the ground.
  let groundSky = null;
  function skyFromGround() {
    // (In a giant planet's air, where you are: there's no ground to stand on but its core,
    // far below, and from Saturn's clouds its rings' shadow is somewhere else.)
    if (!isAloft() || (giant(world) && carriedRound(world, aloft.km))) return sky;
    const spot = here();
    if (groundSky?.ms !== clock.ms || groundSky.spot !== spot || groundSky.craftWanted !== craftWanted()) {
      // (Over a giant planet, from the top of its clouds.)
      const km = giant(world) ? WORLDS[world].clouds.top : EYE_KM;
      const above = offEarth() ? onWorldGround(clock.ms, spot, km) : null;
      groundSky = { ...moonsOverSun(computeSky(clock.ms, loc, above)), spot, craftWanted: craftWanted() };
      const { from, air } = craftViewpoint(above);
      groundSky.spacecraft = spacecraftIn(groundSky, from, air);
    }
    return groundSky;
  }
  info = createInfo({
    head: $("info-title"),
    body: $("info-content"),
    foot: $("info-foot"),
    catalog,
    getState: () => ({
      // (Rise and set, up or down: always as seen from where you're standing.)
      sky: skyFromGround(),
      // (And from where you really are, up above: for distances, sizes and brightness.)
      here: isAloft() ? sky : null,
      loc,
      standingOn: world,
      // On Venus or Jupiter: "above", "in" or "below" its clouds (see clouds.js), or null.
      clouds: clouds() ? clouds().where(isAloft() ? aloft.km : 0) : null,
      heightKm: isAloft() ? aloft.km : 0, // (over Jupiter, how deep you are: see depthText)
      atmosphere: layers.atmosphere, // (off, Venus's clouds are cleared away too)
      // On another world: where you're standing there (loc stays your place on the Earth, for its clock).
      spot: offEarth() ? worldSpot : null,
      voyaging: !!aloft.voyage,
      youAU: youFromEarth(),
      ms: clock.ms,
      selection,
      canLook: canLookAtSelection(),
      following: !!drive && drive.sel === selection, // (Look at it's motor drive, on this)
      // (Why not, if it's the clouds or the world below you: see hiddenBy.)
      hiddenBy: hiddenBy(),
      backTo: trail.peek()?.name ?? null,
      // Chosen while you're up above it: the world below you.
      below: isAloft() && isWorldBelow(selection) ? belowFacts() : null,
      skyline: !flight && skylineFade > 0.5 ? skyline : null,
      lightPollution: cityGlowHere(),
      deepSkyNow,
      craftOrbits,
      showCraft: layers.spacecraft,
      // (Once you're there: on the way, it's still out ahead of you.)
      riding: aloft.ride?.stage === "aboard" ? aloft.ride.id : null,
    }),
    onLook: () => lookAtSelection({ follow: true }),
    onUnfollow: () => stopDrive(),
    onClear: () => goBack(),
    onOverview: () => toOverview(),
    onGo: () => {
      if (selection?.type === "feature") flyTo(selection.feature);
      else if (selection?.type === "moon") goToWorld("moon");
      else if (selection?.type === "earth") goToWorld("earth");
      else if (selection?.type === "sun") goToWorld("sun");
      else if (selection?.type === "planet" && worldOf(selection.id)) goToWorld(worldOf(selection.id));
      else if (selection?.type === "satellite" && worldOfMoon(selection.id)) goToWorld(worldOfMoon(selection.id));
      else if (selection?.type === "spacecraft") rideCraft(selection.id);
    },
    onEclipse: (body, ms, place) => goToEclipse(body, ms, place),
    // (Look once the sky has caught up with the new time.)
    onWhen: (ms) => {
      // (At real speed, or a two-hour crossing is over before you've seen it.)
      clock.set(ms, { animate: false });
      clock.realSpeed();
      lookWhenThere = true;
    },
    placeName: (lat, lon) => location.fromPoint(lat, lon).name,
    onSelect: (type, id) => {
      if (type === "sun") select(selectSun(), { look: true });
      else if (type === "moon") select(selectMoon(), { look: true });
      else if (type === "earth") select(selectEarth(), { look: true });
      else if (type === "planet") select(selectPlanet(PLANETS.find((p) => p.id === id)), { look: true });
      else if (type === "satellite") select(selectSatellite(SATELLITES.find((m) => m.id === id)), { look: true });
      else if (type === "spacecraft") select(selectCraft(SPACECRAFT.find((d) => d.id === id)), { look: true });
      else if (type === "star") {
        const star = catalog.stars.find((st) => String(st.hip) === id);
        if (star) select(selectStar(star), { look: true });
      } else if (type === "dso") {
        const o = catalog.deepSky.find((x) => x.id === id);
        if (o) select(selectDeepSky(o), { look: true });
      } else if (type === "constellation") {
        const c = catalog.constellations.find((cc) => cc.id === id);
        if (c) select(selectConstellation(c), { look: true });
      }
    },
  });
  const showInfo = (open = infoPanel.classList.contains("collapsed")) => {
    infoPanel.classList.toggle("collapsed", !open);
    $("info-btn").setAttribute("aria-pressed", String(open));
  };
  $("info-btn").addEventListener("click", () => showInfo());
  infoPanel.querySelector("[data-close]").addEventListener("click", () => showInfo(false));
  if (window.matchMedia("(max-width: 760px)").matches) showInfo(false);

  // ---- Compass ----
  const compass = createCompass($("compass"), {
    onTurn: (d) => {
      if (sensor.active) return sensor.nudge(d); // line the compass up by hand
      view.lookTo({ az: view.state.az + d });
      view.update(1); // apply immediately, no easing while dragging
    },
    onFace: (az) => view.lookTo({ az, alt: Math.max(view.state.alt, 5) }),
    onFaceBody: (id) => {
      const b = id === "sun" ? sky.sun : offEarth() ? sky.earth : sky.moon;
      if (behindLand(b.dir, 0)) view.lookTo({ az: b.az, alt: Math.max(12, skylineAlt(b.az) + 8) });
      else view.lookAt(b.dir);
    },
  });

  // ---- Look up: the whole dome of the sky at once ----
  // Eclipse glasses: offered while the Moon is covering part of the Sun. Like the
  // real thing, they cut everything but the Sun, so its shape finally shows.
  let glasses = false;
  const glassesBtn = $("glasses-btn");
  const glassesLabel = glassesBtn.querySelector("span");
  function setGlasses(on) {
    glasses = on;
    glassesBtn.setAttribute("aria-pressed", String(on));
    $("labels").classList.toggle("glasses", on);
    for (const group of overlays.groups) group.visible = !on;
    // (The planets' moons are hidden too: see updateSatellites.)
    planetPoints.points.visible = planetDiscs.group.visible = !on;
    // You put them on to look at the Sun.
    if (on) view.lookAt(sky.sun.dir, Math.min(view.state.fov, 4));
  }
  glassesBtn.addEventListener("click", () => setGlasses(!glasses));

  // With the glasses on, the view turns with the Sun as time passes, so it stays
  // where it is on screen (drag to move it somewhere else).
  let lastSun = null;
  function followSun() {
    if (glasses && lastSun) {
      const dAz = ((sky.sun.az - lastSun.az + 540) % 360) - 180;
      view.shift(sky.sun.alt - lastSun.alt, dAz);
    }
    lastSun = glasses ? { alt: sky.sun.alt, az: sky.sun.az } : null;
  }

  const lookUpBtn = $("look-up");
  let beforeLookUp = null;
  const lookingUp = () => view.state.alt > 80 && view.state.fov > 140;
  lookUpBtn.addEventListener("click", () => {
    if (sensor.active) stopSensor();
    if (lookingUp()) {
      view.lookTo(beforeLookUp ?? defaultView(sky));
      beforeLookUp = null;
    } else {
      beforeLookUp = { alt: view.state.alt, az: view.state.az, fov: view.state.fov };
      // Facing direction ends up at the bottom of the screen, like lying on your back.
      view.lookTo({ alt: 89.9, fov: 180 });
    }
  });

  // ---- Lift off: rise straight off the ground, keeping your view (and Land) ----
  // While you're up you float still against the stars: the view keeps the frame
  // it had when you left the ground, and the world turns beneath you (turn round
  // to see it). Coming down drifts back over wherever your spot has turned to,
  // and blends back into the ground's frame. It works the same over the Moon,
  // which turns far more slowly.
  const MOVE_SECONDS = 3; // gliding round the world to float over another place
  const MIN_KM = 1;
  // (How high Lift off goes, and how high you can go, over each world: see `heights` in worlds.js.)
  const heights = () => WORLDS[world].heights;
  const toVector3 = (v) => new THREE.Vector3(v.x, v.y, v.z);
  const riseBtn = $("rise-btn");
  const altitudeEl = $("altitude");
  // The arrow points up off the ground, or down to it.
  const RISE_ICON = "M12 2 7 7h3.5v5h3V7H17z";
  const LAND_ICON = "M12 13 7 8h3.5V2h3v6H17z";
  const riseIcon = riseBtn.querySelector("path");
  const GROUND_ICON = riseIcon.getAttribute("d").slice(RISE_ICON.length);
  function setAloftUi(up) {
    const name = theWorld(world);
    document.body.classList.toggle("aloft", up);
    document.body.classList.toggle("on-moon", offEarth());
    altitudeEl.hidden = !up;
    riseBtn.setAttribute("aria-pressed", String(up));
    riseBtn.hidden = !!WORLDS[world].star; // (nowhere to land on the Sun)
    riseBtn.querySelector("span").textContent = up ? "Land" : "Lift off";
    riseIcon.setAttribute("d", (up ? LAND_ICON : RISE_ICON) + GROUND_ICON);
    riseBtn.title = up
      ? "Come back down to where you’re standing"
      : `Rise straight up from where you’re standing, high above ${name}`;
    layersPanel.setPlace(
      up ? "space" : offEarth() ? "moon" : "ground",
      // (On Mars, its two little moons; on Jupiter, its many; on one of their moons, the
      // others, enlarged as the Sun is, so passing close by it they can seem to cover it.
      // From Pluto and Charon, nothing: the switch is hidden.)
      enlargesAnything(world) ? enlargedBesideSun(world) : false,
      hasAir(world),
      clouds() ? `${WORLDS[world].name}’s ${clouds().word ?? "clouds"}` : false,
      WORLDS[world].orbits ?? null // (Mars, from Phobos: never enlarged)
    );
    resetBtn.querySelector("span").textContent = up ? `Face ${name}` : "Reset view";
    resetBtn.title = up
      ? `Turn to ${name}, in the middle of the view (0)`
      : onMoon()
        ? "Back to the starting view, facing the Earth or the Sun (0)"
        : offEarth()
          ? "Back to the starting view, facing the Sun or the Earth (0)"
          : "Back to the starting view, facing the Sun or Moon (0)";
    // (Back on the Earth's ground there's no Earth to look at.)
    if (!up && world === "earth" && selection?.type === "earth") select(null);
  }
  /** `onward`: on to somewhere else, so still going at the top (see climb). */
  function riseUp(km = heights().rise, { onward = false } = {}) {
    if (isAloft()) return;
    if (sensor.active) stopSensor();
    earth.load(loadEarthMaps, renderer);
    aloft.frame = sky.eqjToWorld.clone();
    aloft.dir = groundDir(here(), clock.ms);
    aloft.takeoff = clock.ms;
    aloft.turned = false;
    aloft.spin = null;
    aloft.km = GROUND_KM;
    aloft.tween = climbTo(km, { onward });
    aloft.before = { alt: view.state.alt, az: view.state.az, fov: Math.min(view.state.fov, 100) };
    aloft.tipped = false;
    aloft.startedAt = performance.now();
    beforeLookUp = null;
    view.setFree(true); // no up or down in space
    // Zoomed right in (on a planet, say), zoom back out to see the ground fall away.
    // (Landing zooms back in, to the view you left.)
    if (view.state.fov !== faceFov()) view.lookTo({ fov: faceFov() }, { duration: 1 });
    setAloftUi(true);
  }
  /**
   * Land. Or, with `hover` (km), come down only that far over your spot, and stay up
   * there, turned to the view you'd have standing on it (arriving at Venus, above its
   * clouds).
   */
  function comeDown({ hover = 0 } = {}) {
    if (!isAloft() || aloft.tween?.landing) return;
    if (aloft.voyage && aloft.voyage.stage !== "land") return; // (on the way to another world)
    if (WORLDS[world].star) return; // (nowhere to land on the Sun)
    stepOff();
    aloft.move = aloft.spin = null; // (landing goes wherever your spot is)
    const landing = { frame: aloft.frame.clone(), dir: aloft.dir.clone() };
    const back = aloft.before ?? { alt: 15, az: here().lat >= 0 ? 180 : 0, fov: DEFAULT_FOV };
    if (hover) {
      // (Evenly in scale, as the height buttons go, easing to a stop.)
      aloft.tween = { from: aloft.km, to: hover, t: 0, duration: HOVER_SECONDS, landing, hover: true };
      view.lookTo(back, { duration: HOVER_SECONDS * 0.9 });
      return;
    }
    // The climb up to here, run backwards: falling fast, slowing as the ground comes up.
    const curve = climb(aloft.km);
    const speed = aloft.voyage ? VOYAGE_SPEED : 1;
    aloft.tween = { curve, t: 0, duration: curve.duration, to: GROUND_KM, landing, speed };
    // Turn back to the view you had before you left, as the ground comes up to meet you.
    view.lookTo(back, { duration: (curve.duration / speed) * 0.9 });
  }
  const HOVER_SECONDS = 3;
  /**
   * Go to a point above the world you're on that a link describes: `km` up, above
   * where `place` was at the moment `from` (which also fixes the frame you float
   * still in). Animated, you rise (or move) there; otherwise you're simply there.
   */
  function goAloft({ km, from, over, spin = 0 }, place, animate) {
    if (sensor.active) stopSensor();
    earth.load(loadEarthMaps, renderer);
    const wasUp = isAloft();
    km = Math.min(heights().highest, Math.max(heights().lowest ?? MIN_KM, km));
    // Over your own spot, or (turned round the world by hand) over somewhere else.
    const at = over ?? place;
    aloft.frame = groundFrame(at, from, aloft.frame ?? new THREE.Matrix4());
    if (over) aloft.frame.premultiply(new THREE.Matrix4().makeRotationY(spin * D2R));
    aloft.dir = groundDir(at, from);
    aloft.takeoff = from;
    aloft.turned = !!over;
    aloft.spin = null;
    aloft.move = null;
    aloft.voyage = aloft.ride = null;
    if (!wasUp) aloft.before = null;
    if (animate) {
      if (!wasUp) aloft.km = GROUND_KM;
      aloft.tween = wasUp ? { from: aloft.km, to: km, t: 0, duration: 1.5 } : climbTo(km);
    } else {
      aloft.km = km;
      aloft.tween = null;
    }
    beforeLookUp = null;
    view.setFree(true);
    setAloftUi(true);
  }

  /**
   * Glide round the world to float straight over `place`, at the same height. You
   * end up just as if you'd taken off from there now: the world still below you,
   * and the stars turned to match (you're over another part of it).
   */
  function moveAloftOver(place, animate, ms = clock.ms) {
    const frame = groundFrame(place, ms);
    const dir = groundDir(place, ms);
    aloft.takeoff = ms;
    aloft.turned = false;
    aloft.spin = null;
    if (!animate) {
      aloft.frame.copy(frame);
      aloft.dir.copy(dir);
      aloft.move = null;
      return { frame, dir };
    }
    aloft.move = {
      from: new THREE.Quaternion().setFromRotationMatrix(aloft.frame),
      to: new THREE.Quaternion().setFromRotationMatrix(frame),
      fromDir: aloft.dir.clone(),
      toDir: dir,
      t: 0,
    };
    return { frame, dir };
  }

  // ---- Going to the Moon or Mercury, and home again ----
  // A short way up off the ground, quickly (on the Earth, just above the air), then
  // straight off across in a few seconds, faster than light (the clock keeps going
  // as it was), and down as in Land. (Up already, straight off from there.) On
  // another world you come down at the place nearest where you were: coming from
  // the Earth, where it's (almost) straight overhead. Home again, you come down
  // where you left.
  const VOYAGE_SPEED = 1.6; // the landing, this much quicker than Land
  // (How high over each world the glide ends, and how high you rise to leave it: see
  // `heights` in worlds.js. Any higher a rise, and from the Moon or Mercury, looking at
  // where you're going, it looks as if nothing's happening.)
  const LEAVE_SPEED = 2.5; // the rise before you set off, this much quicker than Lift off
  /**
   * `ride`: on the way to ride a spacecraft (see rideCraft): high `over` the place
   * it's above, or, out at L2, straight for it (`target`: where it is at any
   * instant, J2000, AU, from the Earth's centre).
   */
  function goToWorld(to, { ride = null, over = null, target = null, def = null } = {}) {
    if (to === world || aloft.voyage || aloft.tween?.landing) return;
    if (sensor.active) stopSensor();
    if (glasses) setGlasses(false);
    earth.load(loadEarthMaps, renderer);
    loadWorldMap(to); // (in good time: its globe takes over from its point on the way)
    if (selection?.type === "feature") select(null);
    const dest = to !== "earth" ? arrivalSpot(to) : over ? { ...loc, lat: over.lat, lon: over.lon } : { ...loc };
    stepOff();
    pendingRide = null; // (somewhere else to go, after all)
    aloft.voyage = { to, dest, stage: "rise", glide: null, ride, target };
    if (!isAloft()) {
      riseUp(heights().leave, { onward: true });
      aloft.tween.speed = LEAVE_SPEED;
      aloft.voyage.rate = aloft.tween.curve.rate * LEAVE_SPEED; // (powers of ten a second, at the top)
    } else aloft.move = aloft.spin = aloft.tween = null; // (off from where you are: see updateVoyage)
    aloft.tipped = true; // (no tipping down: you're heading off)
    // Turn to where you're going, as you rise.
    view.lookAt(towardsVoyage(aloft.voyage), Math.max(40, Math.min(view.state.fov, 70)));
    showToast(
      ride ? `Off to ${theName(def)}…` : to !== "earth" ? `Off to ${theWorld(to)}…` : `Home to ${loc.name}…`,
      4000
    );
  }
  /** The place on another world nearest you: where you'd be if you fell straight there. */
  function arrivalSpot(to) {
    // (Over the Sun, high over its north pole: going up from there, you look down on the planets' orbits.)
    const over = WORLDS[to].heights.over;
    if (over) return { lat: Math.min(89.99, over.lat), lon: over.lon, name: placeName(over.lat, over.lon, to) };
    const under = placeUnder(to, youFromEarth(), clock.ms);
    return { lat: under.lat, lon: under.lon, name: placeName(under.lat, under.lon, to) };
  }
  /** The direction to where a voyage is going (a world's centre, or a spacecraft), in the view frame. */
  function towardsVoyage(v) {
    if (!v.target) return towardsWorld(v.to);
    // (Nearly there, the way to it is no way at all: stop turning, and let the ride take over.)
    const p = v.end ?? v.target(clock.ms);
    const you = youFromEarth();
    if (Math.hypot(p.x - you.x, p.y - you.y, p.z - you.z) * AU_KM < FOLLOW_UNTIL_KM) return null;
    return towardsPoint(p);
  }
  const FOLLOW_UNTIL_KM = 2000;
  /** The direction to a world's centre from where you are, in the view frame. */
  function towardsWorld(id) {
    return towardsPoint(WORLDS[id].centre(clock.ms));
  }
  /** The direction to a point (J2000, AU, from the Earth's centre) from where you are, in the view frame. */
  function towardsPoint(c) {
    const you = youFromEarth();
    return toVector3({ x: c.x - you.x, y: c.y - you.y, z: c.z - you.z })
      .applyMatrix4(sky.eqjToWorld)
      .normalize();
  }
  /** Changing over to the world you're heading for, halfway there. */
  function switchWorld(to, dest) {
    world = to;
    if (to !== "earth") worldSpot = { ...dest };
    loadWorldMap(to);
    spotTween = locTween = null;
    landSunk = false;
    showPlace();
    setAloftUi(true);
  }
  function updateVoyage(dt) {
    const v = aloft.voyage;
    if (!v || !isAloft()) return view.follow(null);
    if (v.stage === "rise" && !aloft.tween) {
      // High enough: glide across, carrying on as fast as the climb.
      const from = { world, ...latLonOf(world, aloft.dir, clock.ms) };
      const R = WORLDS[v.to].radiusKm;
      const c = WORLDS[v.to].centre(clock.ms);
      // (To a spacecraft: right to where it is now. The ride catches it up from there.)
      const end = (v.end = v.target?.(clock.ms));
      // (From a moon to its own planet, nearer it than the moon: see glideEndKm.)
      const you = youFromEarth();
      const glideEnd = glideEndKm(world, v.to, Math.hypot(c.x - you.x, c.y - you.y, c.z - you.z) * AU_KM);
      const trip = {
        from,
        to: { world: v.to, lat: v.dest.lat, lon: v.dest.lon, ...(end && { pos: end }) },
        km: aloft.km,
        toKm: end ? Math.hypot(end.x - c.x, end.y - c.y, end.z - c.z) * AU_KM - R : glideEnd,
      };
      v.glide = { ...trip, lead: ((v.rate ?? 0) * GLIDE_SECONDS) / leavingRate(trip, clock.ms) };
      // How far from the world you're going to (in its radii) the glide starts and ends,
      // and you change over to it, for drawing it on the way (see arriving).
      // (Heading away from it, out from the Moon to the Webb telescope, there's no
      // arriving to draw: it's small, and gets smaller.)
      // (In its globe's radii: Jupiter's "ground" is its core, far inside.)
      const G = globeRadiusKm(v.to);
      const start = (Math.hypot(c.x - you.x, c.y - you.y, c.z - you.z) * AU_KM) / G;
      const change = changeOverRadii(trip, clock.ms);
      v.arrive = change < start ? { start, end: (R + trip.toKm) / G, change } : null;
      v.t = 0;
      v.stage = "glide";
    }
    if (v.stage === "land") return view.follow(null);
    // All the way there, keep where you're going in view.
    if (v.stage !== "glide") return view.follow(towardsVoyage(v), dt);
    v.t = Math.min(1, v.t + dt / GLIDE_SECONDS);
    const at = glide(v.glide, v.t, clock.ms);
    if (at.world !== world) switchWorld(at.world, v.dest);
    aloft.dir.copy(at.dir);
    aloft.km = at.km;
    aloft.takeoff = clock.ms;
    aloft.turned = false;
    view.follow(towardsVoyage(v), dt);
    if (v.t < 1) return;
    if (v.ride) {
      // High over it: on to the spacecraft itself (see updateRide).
      aloft.voyage = null;
      aloft.before = null; // (Land comes down to your place, as from any ride)
      aloft.ride = {
        id: v.ride,
        def: SPACECRAFT.find((d) => d.id === v.ride),
        orbit: craftOrbits[v.ride],
        stage: "rise",
      };
      return;
    }
    // (Over the Sun, there's nothing to come down to or turn for: the glide ends where you
    // stay, still facing it, still against the stars. See glideEndKm.)
    if (WORLDS[v.to].star) {
      aloft.before = null;
      settleOver();
      arrived();
      return;
    }
    // There: come down, turning to the view you'd have standing there. (To Venus, only
    // as far as just above its clouds: see `arrive` in worlds.js.)
    v.stage = "land";
    const there = computeSky(clock.ms, loc, offEarth() ? onWorldGround() : null);
    aloft.before = defaultView(there);
    comeDown({ hover: heights().arrive ?? 0 });
  }
  // ---- Riding a spacecraft ----
  // Up off the ground as in Lift off (if you're not up already: to the ISS, only as
  // high as its orbit), across to where it is, catching it up wherever it's got to,
  // and then along with it: round the Earth, turning with its orbit, or out at L2,
  // still against the stars (see ride.js). From another world, it's straight there. Land comes back down to your place, as ever. The height buttons are
  // off while you ride, and anything that takes you somewhere else steps you off,
  // floating still where it left you.
  const RIDE_SECONDS = 4; // the flight across to it (the longest: a short hop is quicker)
  const RIDE_RISE_KM = 20000; // how high you rise off the ground first, to go out to Webb
  const rideMatrix = new THREE.Matrix4();
  const rideTurn = new THREE.Quaternion();
  const rideTo = new THREE.Quaternion();
  const rideEase = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  /** Go to the spacecraft `id` and ride along with it (animated, or straight there, as from a link). */
  function rideCraft(id, animate = true) {
    const def = SPACECRAFT.find((d) => d.id === id);
    const orbit = craftOrbits[id];
    if (!def || aloft.voyage || aloft.tween?.landing || aloft.ride?.id === id) return;
    const at = orbit && knownAt(orbit, clock.ms) ? craftAt(orbit, clock.ms) : null;
    if (!at) {
      showToast(`Where ${theName(def)} is right now isn’t known, so you can’t go there.`, 6000);
      return;
    }
    // From the Moon or a planet, as Go there on a world does: out to Webb,
    // straight for it (should its path run out on the way, to where it was last);
    // to one going round the Earth, across to high over the place it's above, and
    // on down to it from there. (Gliding all the way down to it, you'd swing round
    // the Earth too fast, so close.) A link only rides from the Earth (see
    // pendingRide, dropped when you set off elsewhere).
    if (offEarth()) {
      if (!animate) return;
      let last = at.pos;
      const target = (ms) => (last = (knownAt(orbit, ms) && craftAt(orbit, ms)?.pos) || last);
      if (def.far) goToWorld("earth", { ride: id, target, def });
      else goToWorld("earth", { ride: id, over: placeUnder("earth", at.pos, clock.ms), def });
      return;
    }
    if (sensor.active) stopSensor();
    if (glasses) setGlasses(false);
    earth.load(loadEarthMaps, renderer);
    if (selection?.type === "feature") select(null);
    beforeLookUp = null;
    if (!animate) {
      if (!isAloft()) {
        aloft.frame = new THREE.Matrix4();
        aloft.dir = new THREE.Vector3();
        aloft.before = null;
      }
      aloft.move = aloft.spin = aloft.tween = null;
      aloft.tipped = true;
      aloft.ride = { id, def, orbit, stage: "aboard" };
      view.setFree(true);
      setAloftUi(true);
      updateRide(0);
      return;
    }
    const wasUp = isAloft();
    if (wasUp) aloft.move = aloft.spin = aloft.tween = null;
    else {
      // (Never lower than where Go there to a world sets off from: above the air.)
      riseUp(def.far ? RIDE_RISE_KM : Math.max(heightKm(at.pos), heights().leave));
      aloft.tween.speed = VOYAGE_SPEED;
    }
    aloft.tipped = true; // (no tipping down: you're heading off)
    aloft.ride = { id, def, orbit, stage: "rise" };
    if (wasUp) startApproach();
    showToast(`Off to ${theName(def)}…`, 4000);
  }
  /** High enough: across to it. */
  function startApproach() {
    const r = aloft.ride;
    r.stage = "approach";
    r.t = 0;
    r.from = aloft.dir.clone().multiplyScalar(worldRadius() + aloft.km);
    r.fromTurn = new THREE.Quaternion().setFromRotationMatrix(aloft.frame);
    const at = craftAt(r.orbit, clock.ms);
    // (As long as it takes to get there, and to turn round to the way it's facing.)
    const turn = at ? r.fromTurn.angleTo(rideTo.setFromRotationMatrix(rideFrame(at, r.def.far, rideMatrix))) : Math.PI;
    r.seconds = at ? RIDE_SECONDS * approachShare(r.from, toVector3(at.pos).multiplyScalar(AU_KM), turn) : RIDE_SECONDS;
    if (at) view.lookTo(arrivalView(heightKm(at.pos), r.def.far), { duration: r.seconds * 0.9 });
  }
  /** Off the spacecraft (somewhere else to go): floating still against the stars, where it left you. */
  function stepOff() {
    if (!aloft.ride) return;
    aloft.ride = null;
    aloft.turned = true; // (over wherever it had got to, not where you took off)
  }
  function updateRide(dt) {
    // (A link to a ride, opened before its orbit came in.)
    if (pendingRide && craftOrbits[pendingRide] && sky) {
      const id = pendingRide;
      pendingRide = null;
      rideCraft(id, false);
    }
    const r = aloft.ride;
    if (!r || !isAloft()) return;
    if (r.stage === "rise") {
      if (aloft.tween) return;
      startApproach();
    }
    const at = knownAt(r.orbit, clock.ms) ? craftAt(r.orbit, clock.ms) : null;
    if (!at) {
      stepOff();
      showToast(
        `Where ${theName(r.def)} is at this time isn’t known, so you’ve been left floating where it was.`,
        8000
      );
      return;
    }
    rideFrame(at, r.def.far, rideMatrix);
    const pos = toVector3(at.pos).multiplyScalar(AU_KM);
    if (r.stage === "approach") {
      r.t = Math.min(1, r.t + dt / r.seconds);
      const k = rideEase(r.t);
      pos.copy(approachPoint(r.from, pos, k));
      rideTo.setFromRotationMatrix(rideMatrix);
      aloft.frame.makeRotationFromQuaternion(rideTurn.slerpQuaternions(r.fromTurn, rideTo, k));
      if (r.t >= 1) {
        r.stage = "aboard";
        showToast(aboardText(r, at), 9000);
        info.update(true);
      }
    } else aloft.frame.copy(rideMatrix);
    aloft.km = pos.length() - worldRadius();
    aloft.dir.copy(pos.normalize());
    aloft.takeoff = clock.ms;
    aloft.turned = false;
  }
  function aboardText({ def, orbit }, at) {
    const km = heightKm(at.pos);
    if (def.far)
      return `You’re out with ${theName(def)}, ${(km / 1e6).toFixed(1)} million km from the Earth, on the side away from the Sun. The Earth is below you.`;
    const minutes = Math.round((2 * Math.PI) / orbit.satrec.no);
    return `You’re riding ${theName(def)}, ${Math.round(km)} km up, round the Earth every ${minutes} minutes. Land brings you back down to ${loc.name}.`;
  }

  const moveTurn = new THREE.Quaternion();
  function updateMove(dt) {
    const m = aloft.move;
    if (!m) return;
    m.t = Math.min(1, m.t + dt / MOVE_SECONDS);
    const k = m.t < 0.5 ? 2 * m.t * m.t : 1 - (-2 * m.t + 2) ** 2 / 2;
    aloft.frame.makeRotationFromQuaternion(moveTurn.slerpQuaternions(m.from, m.to, k));
    // Along the great circle between the two places, at your height.
    const angle = m.fromDir.angleTo(m.toDir);
    if (angle > 1e-9) {
      const s = Math.sin(angle);
      aloft.dir
        .copy(m.fromDir)
        .multiplyScalar(Math.sin((1 - k) * angle) / s)
        .addScaledVector(m.toDir, Math.sin(k * angle) / s);
    }
    if (m.t >= 1) {
      aloft.dir.copy(m.toDir);
      aloft.move = null;
    }
  }

  // ---- Turning the Earth like a ball ----
  // Grab a point on the Earth and drag: you move round the Earth so that point stays
  // under your finger. The Earth seems to turn where it is, and the sky, seen from
  // your new place, turns with it.
  let grabbedAt = null; // the pointer's last position on screen
  let grabSpin = null; // how fast it was turning as you dragged
  const toJ2000 = new THREE.Matrix4();

  /**
   * The point on the Earth's surface under a screen point (J2000, a unit vector from
   * its centre). Off the edge of the Earth, the nearest point on its edge (or null,
   * with `edge` false).
   */
  function earthPointAt(x, y, edge = true) {
    const d = view.dirAt(x, y);
    const k = Math.max(1, inGlobeRadii()); // you to the world's centre, in its globe's radii
    const c = aloft.belowDir.clone().multiplyScalar(k);
    const b = d.dot(c);
    const disc = b * b - (k * k - 1);
    let p;
    if (disc >= 0 && b > 0) p = d.multiplyScalar(b - Math.sqrt(disc)).sub(c);
    else if (edge) p = d.multiplyScalar(Math.max(b, 0)).sub(c);
    else return null;
    return p.applyMatrix4(toJ2000.copy(aloft.frame).transpose()).normalize();
  }

  /** Turn the Earth and the sky together by `q` (J2000): you move round the Earth the other way. */
  function turnWorld(q) {
    aloft.dir.applyQuaternion(q.clone().invert());
    aloft.frame.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q));
    aloft.turned = true;
  }

  function grabEarth(x, y) {
    if (!isAloft() || aloft.tween?.landing || aloft.move || aloft.voyage || aloft.ride || !globe().mesh.visible)
      return false;
    if (!earthPointAt(x, y, false)) return false; // on empty space: turn the view instead
    aloft.spin = grabSpin = null;
    grabbedAt = [x, y];
    return true;
  }
  function dragEarth(x, y, dt) {
    if (!grabbedAt || !isAloft()) return;
    const from = earthPointAt(...grabbedAt);
    const to = earthPointAt(x, y);
    grabbedAt = [x, y];
    const q = new THREE.Quaternion().setFromUnitVectors(from, to);
    turnWorld(q);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
    if (angle < 1e-9) return;
    const axis = new THREE.Vector3(q.x, q.y, q.z).normalize().multiplyScalar(Math.sign(q.w) || 1);
    grabSpin = { axis, rate: angle / dt };
  }
  function letGoOfEarth(gliding) {
    // Let go while it's turning, and it carries on a little, slowing to a stop.
    if (gliding && grabSpin && isAloft()) aloft.spin = grabSpin;
    grabbedAt = grabSpin = null;
  }
  function updateSpin(dt) {
    const sp = aloft.spin;
    if (!sp) return;
    turnWorld(new THREE.Quaternion().setFromAxisAngle(sp.axis, sp.rate * dt));
    sp.rate *= Math.exp(-dt * 3);
    if (sp.rate < 0.002) aloft.spin = null;
  }

  /**
   * Where you are over the Earth, for a link, once you've turned it by hand: the
   * place below you at the moment you took off, and how the view has turned about
   * straight down, compared with taking off from there.
   */
  function aloftOver() {
    const over = latLonOf(world, aloft.dir, aloft.takeoff);
    const turn = aloft.frame.clone().multiply(groundFrame(over, aloft.takeoff).transpose());
    const ex = new THREE.Vector3(1, 0, 0).applyMatrix4(turn);
    return { over, spin: Math.atan2(-ex.z, ex.x) * R2D };
  }

  // ---- North up (or south up) ----
  // Up in space the view can end up any way round. This turns it until the
  // Earth's north pole (or south, for those used to the southern sky) points to
  // the top of the screen. It turns about the line to the Earth's centre, so the
  // Earth stays where it is on screen and turns in place, with the sky turning
  // round it (or, with the Earth out of view, about the middle of the view).
  const orientBtn = $("orient-btn");
  /**
   * What to turn about (a world direction), and how far (radians) the view must
   * turn about it to bring the Earth's north to the top, or null looking along the pole.
   */
  function northOnScreen() {
    const q = camera.quaternion;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const inView = forward.angleTo(aloft.belowDir) < (view.state.fov / 2) * D2R * 1.1;
    const axis = inView ? aloft.belowDir.clone() : forward;
    const north = toVector3(WORLDS[world].axes(clock.ms).z).applyMatrix4(aloft.frame);
    north.addScaledVector(axis, -north.dot(axis));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    up.addScaledVector(axis, -up.dot(axis));
    // (Looking straight along the pole, as right over it, north is every way out from the
    // middle: there's no turn that puts it at the top.)
    if (north.length() < 0.2 || up.length() < 0.05) return null;
    // The turn about the axis that takes the camera's up round to north.
    const angle = Math.atan2(axis.dot(new THREE.Vector3().crossVectors(up, north)), up.dot(north));
    return { axis, angle };
  }
  /** "north" or "south": what the button will do next. */
  function nextUp() {
    const a = northOnScreen()?.angle;
    if (a != null && Math.abs(a) < 5 * D2R) return "south";
    if (a != null && Math.abs(a) > 175 * D2R) return "north";
    return here().lat >= 0 ? "north" : "south";
  }
  const orientEuler = new THREE.Euler();
  orientBtn.addEventListener("click", () => {
    const n = isAloft() && northOnScreen();
    if (!n) return;
    // Turn the camera about the axis until its up lines up with north (or south).
    const turn = nextUp() === "north" ? n.angle : n.angle + Math.PI;
    const q = new THREE.Quaternion().setFromAxisAngle(n.axis, turn).multiply(camera.quaternion);
    orientEuler.setFromQuaternion(q, "YXZ");
    view.lookTo({
      alt: orientEuler.x * R2D,
      az: -orientEuler.y * R2D,
      roll: orientEuler.z * R2D,
      fov: view.state.fov,
    });
  });
  function updateOrientButton() {
    if (!isAloft()) return;
    const overPole = !northOnScreen();
    const next = nextUp();
    const text = next === "north" ? "North up" : "South up";
    const title = overPole
      ? `Over ${theWorld(world)}’s pole, north is every way out from the middle, so there’s no way up to turn to`
      : `Turn the view so ${theWorld(world)}’s ${next} is at the top`;
    if (orientBtn.disabled !== overPole) orientBtn.disabled = overPole;
    if (orientBtn.title !== title) orientBtn.title = title;
    if (orientBtn.querySelector("span").textContent !== text) {
      orientBtn.querySelector("span").textContent = text;
      orientBtn.classList.toggle("south", next === "south");
    }
  }

  /** Straight back on the ground, with no flight down (a link to the ground opened while you're up). */
  function landNow() {
    aloft.frame = aloft.dir = aloft.tween = aloft.move = aloft.spin = aloft.voyage = aloft.ride = null;
    aloft.km = 0;
    view.setFree(false);
    setAloftUi(false);
  }

  /** Taking off: up to `km` (see climb.js). */
  function climbTo(km, opts) {
    const curve = climb(km, opts);
    return { curve, t: 0, duration: curve.duration, to: km };
  }
  /** Go higher (`up`) or lower, from wherever the last change was heading (see nextHeight). */
  function changeHeight(up) {
    if (!isAloft() || aloft.tween?.landing || aloft.voyage || aloft.ride) return;
    const from = aloft.tween?.to ?? aloft.km;
    const to = nextHeight(world, from, up, heights().lowest ?? MIN_KM);
    if (to === from) return; // (already as high, or as low, as you can go)
    aloft.tween = { from: aloft.km, to, t: 0, duration: 1.2 };
    // (Over the Sun, what's at each stop, all the way out.)
    if (world === "sun") return showToast(sunHeightNote(to), 9000);
    // (Down through Venus's clouds: where you're heading.)
    const c = clouds();
    if (c && to < heights().stops.at(-1) * 1.001)
      showToast(
        {
          venus: heightNote,
          jupiter: jupiterHeightNote,
          saturn: saturnHeightNote,
          uranus: uranusHeightNote,
          neptune: neptuneHeightNote,
          titan: titanHeightNote,
        }[world](to),
        6000
      );
  }
  riseBtn.addEventListener("click", () => (isAloft() ? comeDown() : riseUp()));
  $("alt-up").addEventListener("click", () => changeHeight(true));
  $("alt-down").addEventListener("click", () => changeHeight(false));

  const liveFrame = new THREE.Matrix4();
  const fromTurn = new THREE.Quaternion();
  const toTurn = new THREE.Quaternion();
  function updateAloft(dt) {
    if (isAloft()) updateMove(dt);
    if (isAloft()) updateSpin(dt);
    // Once the ground has dropped away, tip the view down a little so the Earth's
    // edge comes into view (unless you've started looking around yourself).
    if (isAloft() && !aloft.tipped && !aloft.tween?.landing && performance.now() - aloft.startedAt > 1200) {
      aloft.tipped = true;
      if (view.touchedAt() < aloft.startedAt) tipTowardEarth(aloft.tween?.to ?? aloft.km, 5);
    }
    const tw = aloft.tween;
    if (!isAloft() || !tw) return;
    tw.t = Math.min(tw.duration, tw.t + dt * (tw.speed ?? 1));
    const p = tw.duration > 0 ? tw.t / tw.duration : 1;
    const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
    if (tw.curve) {
      // Taking off or landing (see climb.js); landing runs the climb backwards.
      aloft.km = tw.curve.kmAt(tw.landing ? tw.duration - tw.t : tw.t);
    } else {
      // Higher or lower: evenly in scale, so a kilometre near the ground counts as
      // much as a thousand far out.
      aloft.km = Math.exp(Math.log(tw.from) + (Math.log(tw.to) - Math.log(tw.from)) * ease(p));
    }
    if (tw.landing) {
      // Swing round to your spot, and back into the ground's own frame, high up,
      // before the land comes into view.
      const k = ease(Math.min(1, p / 0.75));
      groundFrame(here(), clock.ms, liveFrame);
      fromTurn.setFromRotationMatrix(tw.landing.frame);
      toTurn.setFromRotationMatrix(liveFrame);
      aloft.frame.makeRotationFromQuaternion(fromTurn.slerp(toTurn, k));
      const over = groundDir(here(), clock.ms);
      aloft.dir.copy(tw.landing.dir).lerp(over, k).normalize();
      if (p >= 1 && tw.hover) {
        // There, and staying up: still against the stars from here, as after Lift off.
        aloft.tween = null;
        aloft.takeoff = clock.ms;
        aloft.turned = false;
        if (aloft.voyage) arrived();
        return;
      }
      if (p >= 1) {
        // Down: back on the ground, in its own (turning) frame.
        aloft.frame = aloft.dir = aloft.tween = null;
        aloft.km = 0;
        view.setFree(false);
        setAloftUi(false);
        if (aloft.voyage) arrived();
        return;
      }
    }
    if (p >= 1) aloft.tween = null;
  }

  /**
   * In the air of a world wrapped in clouds (Venus's, Jupiter's), you're carried round
   * with it as it turns, as anything floating in its air would be: you stay over the
   * same place, and the Sun and the stars cross your sky. (Above the air, you float
   * still against the stars, and it turns beneath you, as after Lift off anywhere.
   * Jupiter turns in under ten hours: 60 km over its clouds, left behind, you'd be
   * going at tens of thousands of km an hour over them.) Each frame, turned on by as
   * much as it's turned since the last.
   */
  let turnedFor = null; // { world, ms }: the last frame's
  let carriedFrom = 0; // (when you started being carried round: for links, which stay put meanwhile)
  const turnMatrix = new THREE.Matrix4();
  function turnWithWorld() {
    const inAir = isAloft() && !aloft.voyage && !aloft.ride && !aloft.tween?.landing && carriedRound(world, aloft.km);
    const last = turnedFor;
    turnedFor = inAir ? { world, ms: clock.ms } : null;
    if (inAir && last?.world !== world) carriedFrom = aloft.takeoff;
    if (!inAir || last?.world !== world || last.ms === clock.ms) return;
    worldTurn(world, last.ms, clock.ms, turnMatrix);
    aloft.dir.applyMatrix4(turnMatrix).normalize();
    aloft.frame.multiply(turnMatrix.transpose());
    // (Where you are is now fixed by now, not by when you took off. A link keeps
    // carriedFrom, so it doesn't change every frame: see currentLink and applyLink.)
    aloft.takeoff = clock.ms;
  }

  /** Where you are, up above the Earth or on or above another world, for computeSky (null on the Earth's ground). */
  function abovePoint() {
    if (!isAloft()) return offEarth() ? onWorldGround() : null;
    const c = WORLDS[world].centre(clock.ms);
    const r = (worldRadius() + aloft.km + surfaceLift(world, aloft.dir, clock.ms)) / AU_KM;
    return {
      posAU: { x: c.x + aloft.dir.x * r, y: c.y + aloft.dir.y * r, z: c.z + aloft.dir.z * r },
      eqjToWorld: aloft.frame,
      // (The Earth's air: it thins by about e every 8 km. Venus's bends light far more, but
      // you can't see the sky through it anyway.)
      air: world === "earth" ? Math.exp(-aloft.km / 8) : 0,
      world,
    };
  }

  /**
   * Float still over your spot in its own frame (as if you'd lifted off from it now), with
   * the view turned to match, so nothing on screen moves: a link to here then opens just so.
   */
  const settleTurn = new THREE.Quaternion();
  function settleOver() {
    const next = groundFrame(here(), clock.ms);
    settleTurn.setFromRotationMatrix(next).multiply(fromTurn.setFromRotationMatrix(aloft.frame).invert());
    camera.quaternion.premultiply(settleTurn);
    faceEuler.setFromQuaternion(camera.quaternion, "YXZ");
    aloft.frame.copy(next);
    aloft.dir.copy(groundDir(here(), clock.ms));
    aloft.takeoff = clock.ms;
    aloft.turned = false;
    view.lookTo({ alt: faceEuler.x * R2D, az: -faceEuler.y * R2D, roll: faceEuler.z * R2D }, { duration: 1e-6 });
    view.update(1e-3); // (now, so the eye's set by the same view this frame)
  }

  /** Down on the other world (or home). */
  function arrived() {
    const v = aloft.voyage;
    aloft.voyage = null;
    // (Hovering, as over a world's clouds: see `arrive` in worlds.js.)
    if (isAloft() && v.to === "sun") {
      showToast(
        `You’re ${sunHeightText(aloft.km).replace(" up", "")} above the Sun’s north pole, about as close as Parker Solar Probe came. There’s nowhere to land: go down towards its surface with −, or up with + to look down on the planets going round. The clock still keeps the time back home in ${loc.name}.`,
        12000
      );
    } else if (isAloft())
      showToast(
        clouds()
          ? `You’re just above the ${clouds().word ?? "clouds"} of ${theWorld(v.to)}, over ${overPlace(v.to, worldSpot.name)}. Go down into ${clouds().word ? "it" : "them"} with −, or Land to go right down to ${giant(v.to) ? `the core, ${kmText(WORLDS[v.to].clouds.top)} below` : "the ground"}. The clock still keeps the time back home in ${loc.name}.`
          : `You’re high above ${theWorld(v.to)}, over ${worldSpot.name}. Go lower with −, or Land to go right down to the ground. The clock still keeps the time back home in ${loc.name}.`,
        10000
      );
    else if (v.to !== "earth")
      showToast(
        `You’re on ${theWorld(v.to)}, at ${worldSpot.name}. The clock still keeps the time back home in ${loc.name}.`,
        8000
      );
    else showToast(`Home again, in ${loc.name}.`, 4000);
    info.update(true);
  }

  const globeTurn = new THREE.Matrix4();
  const toGlobe = new THREE.Matrix3();
  const ringTurn = new THREE.Matrix4();
  const toRings = new THREE.Matrix3(); // (world frame → Saturn's axes, for its moons' globes)
  /** The globe drawn for the world below you while you're up: the Earth's, the Moon's, a planet's or a moon's. */
  const globes = {
    earth,
    moon: moonGlobe,
    mercury: mercuryGlobe,
    venus: venusGlobe,
    mars: marsGlobe,
    pluto: plutoGlobe,
    sun: sunGlobe,
    ...giantGlobes,
    ...moonGlobes,
  };
  // (A moon's globe's shell (910), moved out behind its planet's (915), short of the Earth's (920).)
  const BEHIND_PLANET_SHELL = 917 / 910;
  const globe = () => globes[world];
  /**
   * The world you're flying to, all the way there (see glide), so it grows smoothly
   * and there's nothing to swap when you change over to it: drawn as big as far-off
   * bodies are (see bodyScale) where the glide starts, easing to its true size by
   * where it ends, never shrinking on screen (see enlargedOnArrival). Between the
   * planets it's drawn as its own globe long before you change over, taking over
   * from its point of light as it grows to a few pixels across. { id, shown (its
   * angular radius as drawn), early (its globe's drawn before the change-over), fade
   * (how far it's turned from point to globe), label (how much its name shows),
   * toChangeOver (0 where the glide starts, 1 at the change-over) }, or null.
   */
  function arriving() {
    const v = aloft.voyage;
    if (!v || v.stage !== "glide" || !v.arrive) return null;
    const early = isPlanetWorld(v.to) || isPlanetWorld(v.glide.from.world);
    // (Between the planets, not till its map's in: till then, it's a planet's disc as ever.)
    if (early && world !== v.to && !globes[v.to].ready()) return null;
    const c = WORLDS[v.to].centre(clock.ms);
    const you = youFromEarth();
    const radii = (Math.hypot(c.x - you.x, c.y - you.y, c.z - you.z) * AU_KM) / globeRadiusKm(v.to);
    const { end, change } = v.arrive;
    // (Setting off nearer it than where you change over, there's no way to fade over: a little, then.)
    const start = Math.max(v.arrive.start, 1.01 * change);
    // (Charon from Pluto, or Pluto from Charon: true size where you set off, so all the way.)
    // (Not bodyScale: that's 1 on Pluto, and the change-over to it mustn't make it jump.)
    const scale = trueSizeFrom(v.to, v.glide.from.world) || !layers.bigBodies ? 1 : eyeScale(view.state.fov);
    const shown = Math.min(1.4, Math.asin(Math.min(1, 1 / radii)) * enlargedOnArrival(radii, scale, end, start));
    const { smoothstep } = THREE.MathUtils;
    return {
      id: v.to,
      shown,
      early,
      // (Cross-faded from the point over a few pixels, more than a planet's disc takes: a
      // globe a pixel or two across, lit as it will be close up, is fainter than the point.)
      fade: early ? smoothstep(shown * pxPerRad(), 1.5, 5) : 1,
      // (Its name fades out before you change over: the world below you isn't named.)
      label: smoothstep(radii, change, Math.min(3 * change, start)),
      toChangeOver: smoothstep(Math.log(start / radii) / Math.log(start / change), 0, 1),
    };
  }
  /**
   * Aim the globes, turned as they are right now: the Earth below you (or, from the
   * Moon, in the sky), and the Moon below you up above it.
   */
  let arrivingNow = null; // (arriving(), worked out once a frame in updateGlobes)
  /** The eye's adaptation to a sunlit Earth filling the view (see earthLight), with sunlight `sunE`. */
  // (The Sun's face, on average, filling the view: see sunFace in scene/earth.js.)
  const SUN_FACE = 0.83 * SUN_LUMINANCE;
  const earthFilling = (sunE) => 0.7 / ((0.85 * 0.25 * sunE) / Math.PI + 0.5);
  function updateGlobes(sunE, airGlow) {
    if (isAloft()) {
      aloft.belowDir.copy(aloft.dir).applyMatrix4(aloft.frame).negate().normalize();
      // (Over Venus, its globe's the top of its clouds: in them or below, it's all round you.)
      // (On a squashed world, as big as the ball that fits its surface under you.)
      const lift = liftHere();
      aloft.belowRadius = Math.asin(Math.min(1, (globeRadiusKm(world) + lift) / (worldRadius() + aloft.km + lift)));
    } else aloft.belowRadius = 0;
    const time = A.MakeTime(new Date(clock.ms));
    const you = youFromEarth();
    const frame = sky.eqjToWorld;
    const sun = A.GeoVector(Body.Sun, time, true);
    const moonC = A.GeoMoon(time);
    const ahead = (arrivingNow = arriving());
    const fadingIn = (id) => ahead?.id === id && ahead.early && ahead.fade > 0;
    /** One globe: `centre` from the Earth's (AU), seen from you; `other`, what might shade it. */
    function aim(g, id, centre, other, extra) {
      const params = aimAt(id, centre, other, extra);
      g.update(params);
      return params;
    }
    /** How to draw one, seen from you (see aim): for its globe, or what's round it (Enceladus's jets). */
    function aimAt(id, centre, other, extra) {
      const R = equatorKm(id);
      const inRadii = AU_KM / R;
      const rel = (v) => toVector3({ x: v.x - centre.x, y: v.y - centre.y, z: v.z - centre.z });
      const fromYou = rel(you).negate();
      const { x, y, z } = WORLDS[id].axes(clock.ms);
      globeTurn.makeBasis(toVector3(x), toVector3(y), toVector3(z)).premultiply(frame);
      toGlobe.setFromMatrix4(globeTurn).transpose();
      const sunPos = rel(sun).applyMatrix4(frame).multiplyScalar(inRadii);
      const params = {
        earthDir: fromYou.clone().applyMatrix4(frame).normalize(),
        heightRadii: fromYou.length() * inRadii - 1,
        trueHeight: fromYou.length() * inRadii - 1,
        toEarth: toGlobe,
        sunDir: sunPos.clone().normalize(),
        sunDist: sunPos.length(),
        moonPos: rel(other).applyMatrix4(frame).multiplyScalar(inRadii),
        sunE,
        sunFull: sky.sun.illuminance,
        airGlow,
        alpha: ahead?.id === id ? ahead.fade : 1,
        ...extra,
        // (On the way to it, drawn as big as it's shown: as if nearer, as the Earth from the Moon.)
        ...(ahead?.id === id ? { heightRadii: 1 / Math.sin(ahead.shown) - 1 } : {}),
      };
      return params;
    }
    // The Earth: below you, up above it, or in the sky, from the Moon.
    // (From Mercury it's a point of light, drawn with the planets: see farPoints.)
    earth.mesh.visible = onMoon() || (world === "earth" && isAloft() && aloft.km > 0.005) || fadingIn("earth");
    if (earth.mesh.visible) {
      if (onMoon()) {
        // From the Moon it's a small bright disc, and the eye adapts to it, as to the
        // Moon from the Earth (see bodies.js): no brighter on screen than that.
        const peak = (0.3 * sky.sun.illuminance) / Math.PI;
        let local = Math.min(1, 1.2 / (peak * exposure));
        // (On the way to it, turning to how it's shown once you're over it, by the time you are.)
        if (ahead?.id === "earth") local += (Math.min(1, earthFilling(sunE) / exposure) - local) * ahead.toChangeOver;
        // Enlarged to look the size it feels (see bodyScale), as the Moon is from the Earth:
        // drawn as if nearer, the same height above it as a globe that size would be.
        const shown = Math.min(shownRadius(sky.earth), 1.4);
        const heightRadii = 1 / Math.sin(shown) - 1;
        aim(earth, "earth", { x: 0, y: 0, z: 0 }, moonC, { sunE: sky.sun.illuminance, airGlow: 0, local, heightRadii });
      } else {
        // (Close up, the sharp patch goes where the middle of the view meets it.)
        const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        // Far off, small in the view, it no longer sets the eye (see earthLight): then it's
        // shown just as bright as when it fills the view and does, so it stays the same as
        // you come in and the eye adapts to it. (Close up, that's what the eye's adapted to
        // anyway.)
        aim(earth, "earth", { x: 0, y: 0, z: 0 }, moonC, {
          local: Math.min(1, earthFilling(sunE) / exposure),
          look,
          pxRad: 1 / pxPerRad(),
          halfFov: (view.state.fov / 2) * D2R,
        });
      }
    }
    // The Moon below you, up above it (standing on it, it's the ground).
    moonGlobe.mesh.visible = (onMoon() && isAloft() && aloft.km > 0.005) || fadingIn("moon");
    if (moonGlobe.mesh.visible) {
      const earthshine = earthshineLux(earthFrom(moonC, clock.ms));
      // The eye adapts to it as to the Moon from the Earth (see bodies.js), however much of
      // the view it fills: it's never brighter than the full Moon looks from home.
      const local = Math.min(1, 0.9 / (2500 * exposure));
      aim(moonGlobe, "moon", moonC, { x: 0, y: 0, z: 0 }, { sunE: sky.sun.illuminance, airGlow: 0, earthshine, local });
    }
    // Mercury below you, up above it. (Nothing to shade it: the Earth's never between it and the Sun.)
    mercuryGlobe.mesh.visible = (world === "mercury" && isAloft() && aloft.km > 0.005) || fadingIn("mercury");
    if (mercuryGlobe.mesh.visible) {
      // (As the Moon below you, but in Mercury's own, much brighter, sunlight.)
      const local = Math.min(1, 0.9 / ((2500 * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const c = WORLDS.mercury.centre(clock.ms);
      aim(mercuryGlobe, "mercury", c, { x: 0, y: 0, z: 0 }, { sunE: sky.sun.illuminance, airGlow: 0, local });
    }
    // Mars below you, up above it: as Mercury, in its weaker sunlight. (Or, from Phobos or
    // Deimos, overhead, true to size: from Phobos, 42° across. See shownRadius.)
    const marsAbove = planetAbove(world) === "mars" ? sky.planets.find(isPlanetAbove) : null;
    marsGlobe.mesh.visible = (world === "mars" && isAloft() && aloft.km > 0.005) || !!marsAbove || fadingIn("mars");
    if (marsGlobe.mesh.visible) {
      const bright = WORLDS.mars.albedo / WORLDS.moon.albedo;
      const local = Math.min(1, 0.9 / ((2500 * bright * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const c = WORLDS.mars.centre(clock.ms);
      aim(marsGlobe, "mars", c, { x: 0, y: 0, z: 0 }, { sunE: sky.sun.illuminance, airGlow: 0, local });
    }
    // Pluto below you, up above it: as Mars. (Or, from Charon, overhead, true to size, 7° across.)
    const plutoAbove = planetAbove(world) === "pluto" ? sky.planets.find(isPlanetAbove) : null;
    plutoGlobe.mesh.visible = (world === "pluto" && isAloft() && aloft.km > 0.005) || !!plutoAbove || fadingIn("pluto");
    if (plutoGlobe.mesh.visible) {
      const bright = WORLDS.pluto.albedo / WORLDS.moon.albedo;
      const local = Math.min(1, 0.9 / ((2500 * bright * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const c = WORLDS.pluto.centre(clock.ms);
      aim(plutoGlobe, "pluto", c, { x: 0, y: 0, z: 0 }, { sunE: sky.sun.illuminance, airGlow: 0, local });
    }
    // The Sun below you, up above it, or ahead, flying there: shown as its disc is from home
    // (see bodies.js), dazzling, whatever the eye's adapted to.
    sunGlobe.mesh.visible = (world === "sun" && isAloft()) || fadingIn("sun");
    if (sunGlobe.mesh.visible) {
      // (Filling the view, the eye settles to it, as a camera would, so its granules show.)
      const fills = world === "sun" && isAloft() ? smooth(30 * D2R, 75 * D2R, aloft.belowRadius) : 0;
      const local = (2.5 - 1.1 * fills) / (SUN_LUMINANCE * exposure);
      aim(sunGlobe, "sun", WORLDS.sun.centre(clock.ms), { x: 0, y: 0, z: 0 }, { sunE: 0, airGlow: 0, local });
    }
    // A planet's moon below you, up above it (Phobos, Deimos, Jupiter's big four): in its planet's shadow
    // now and then, and on its side facing the planet, lit by it.
    for (const id of MOON_WORLDS) {
      const g = globes[id];
      // (Titan's, from above its haze.)
      const top = WORLDS[id].clouds?.top ?? 0.005;
      g.mesh.visible = (world === id && isAloft() && aloft.km > top) || globeInSky(id) || fadingIn(id);
      if (!g.mesh.visible) continue;
      const bright = WORLDS[id].albedo / WORLDS.moon.albedo;
      const local = Math.min(1, 0.9 / ((2500 * bright * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const c = WORLDS[id].centre(clock.ms);
      const planet = planetAbove(id);
      const p = planetFrom(planet, c, clock.ms);
      // (Its shell's in front of its planet's, but up above Pluto's far side, Charon's further
      // off than Pluto is: then it goes on a shell behind Pluto's, so Pluto hides it.)
      const you = youFromEarth();
      const pc = WORLDS[planet].centre(clock.ms);
      const further =
        globeInSky(id) &&
        Math.hypot(c.x - you.x, c.y - you.y, c.z - you.z) > Math.hypot(pc.x - you.x, pc.y - you.y, pc.z - you.z);
      g.mesh.scale.setScalar(further ? BEHIND_PLANET_SHELL : 1);
      // (Saturn's: for its rings' shadow, which falls on some of its moons near its equinoxes.)
      let ringAxes = null;
      if (WORLDS[planet].rings) {
        const { x, y, z } = WORLDS[planet].axes(clock.ms);
        ringTurn.makeBasis(toVector3(x), toVector3(y), toVector3(z)).premultiply(frame);
        ringAxes = toRings.setFromMatrix4(ringTurn).transpose();
      }
      aim(g, id, c, WORLDS[planet].centre(clock.ms), {
        ringAxes,
        sunE: sky.sun.illuminance,
        airGlow: WORLDS[id].clouds ? airGlow : 0, // (close above Titan's haze, in the thin air over it)
        starlit: WORLDS[id].clouds?.starlit ?? 0,
        local,
        earthshine: planetshineLux(planet, p),
        shineDir: toVector3(p.dir).applyMatrix4(frame).normalize(),
        shineSeen: 1,
      });
    }
    // Enceladus's jets, over its south pole: standing on it, up above it, or flying in to it.
    jets.mesh.visible = world === "enceladus" || fadingIn("enceladus");
    if (jets.mesh.visible) {
      const c = WORLDS.enceladus.centre(clock.ms);
      const on = world === "enceladus" && !(isAloft() && aloft.km > 0.005);
      const bright = WORLDS.enceladus.albedo / WORLDS.moon.albedo;
      // (Up above it, dimmed as its globe is, by the eye adapting to it; on it, as the ground is.)
      const local = on ? 1 : Math.min(1, 0.9 / ((2500 * bright * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const me = moonsOf(sky, "Saturn").find((m) => m.id === "Enceladus");
      jets.update(
        aimAt("enceladus", c, WORLDS.saturn.centre(clock.ms), {
          sunE: sky.sun.illuminance,
          local,
          lit: me?.light ?? 1,
          strength: plumeStrength(clock.ms),
        })
      );
    }
    // Venus's clouds below you, up above them. (As Mercury, but they send back six times
    // the light: from close above them, the eye's adapted to them anyway; see earthLight.)
    const clear = world === "venus" && isAloft() && aloft.km > WORLDS.venus.clouds.top;
    venusGlobe.mesh.visible = clear || fadingIn("venus");
    if (venusGlobe.mesh.visible) {
      const bright = WORLDS.venus.albedo / WORLDS.moon.albedo;
      const local = Math.min(1, 0.9 / ((2500 * bright * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const c = WORLDS.venus.centre(clock.ms);
      aim(
        venusGlobe,
        "venus",
        c,
        { x: 0, y: 0, z: 0 },
        {
          sunE: sky.sun.illuminance,
          airGlow, // (close above the clouds, in the haze over them: see earth.js)
          local,
          starlit: WORLDS.venus.clouds.starlit,
        }
      );
    }
    // Jupiter's, Saturn's, Uranus's or Neptune's clouds below you, up above them: as Venus's, with its big moons'
    // shadows on them. (Or, from Io, Jupiter overhead, true to size, nearly 20° across.) And
    // Saturn's rings round it, with their shadow on its clouds.
    for (const r of Object.values(ringMeshes)) r.mesh.visible = false;
    for (const id of GIANTS) {
      const g = giantGlobes[id];
      const above = planetAbove(world) === id;
      // (From under Titan's haze, Saturn's hidden, as the stars are: see cloudVeil.)
      g.mesh.visible =
        (world === id && isAloft() && aloft.km > WORLDS[id].clouds.top) || (above && cloudVeil <= 0.5) || fadingIn(id);
      if (!g.mesh.visible) continue;
      const bright = WORLDS[id].albedo / WORLDS.moon.albedo;
      const local = Math.min(1, 0.9 / ((2500 * bright * sky.sun.illuminance * exposure) / SUN_ILLUMINANCE));
      const c = WORLDS[id].centre(clock.ms);
      const inRadii = AU_KM / equatorKm(id);
      // (Its moons, in its equator's radii: the four biggest cast their shadows on it, and
      // any of them can be in front of the rings.)
      const moons = MOONS_OF[WORLDS[id].planet].map((m) => ({
        pos: toVector3(moonOffset(m.id, clock.ms).pos).applyMatrix4(frame).multiplyScalar(inRadii),
        radius: (m.radiusKm * (m.id.toLowerCase() === world ? 1 : bodyScale())) / equatorKm(id),
      }));
      const casters = moons
        .map((m, i) => ({ ...m, radius: MOONS_OF[WORLDS[id].planet][i].radiusKm / equatorKm(id) }))
        .sort((a, b) => b.radius - a.radius)
        .slice(0, 4);
      const params = aim(
        g,
        id,
        c,
        { x: 0, y: 0, z: 0 },
        {
          sunE: sky.sun.illuminance,
          airGlow: above ? 0 : airGlow,
          local,
          starlit: WORLDS[id].clouds.starlit,
          casters,
        }
      );
      if (WORLDS[id].rings) {
        ringMeshes[id].mesh.visible = true;
        ringMeshes[id].update({ ...params, moons: ahead?.id === id ? [] : moons });
      }
    }
  }

  /**
   * For the info panel, with the world below you chosen while you're up (the Earth,
   * or the Moon): what's below you, how much is lit, how far things are.
   */
  let belowName = { key: "", name: "" };
  function belowFacts() {
    const time = A.MakeTime(new Date(clock.ms));
    const d = aloft.dir;
    const c = toVector3(WORLDS[world].centre(clock.ms));
    // Right under you now (the world keeps turning beneath you as you float).
    const { lat, lon } = latLonOf(world, d, clock.ms);
    const key = `${world}${lat.toFixed(1)},${lon.toFixed(1)}`;
    if (belowName.key !== key)
      belowName = { key, name: offEarth() ? placeName(lat, lon) : location.fromPoint(lat, lon).name };
    const sun = toVector3(A.GeoVector(Body.Sun, time, true)).sub(c);
    const sunDist = sun.length();
    const sunUp = Math.asin(Math.max(-1, Math.min(1, sun.normalize().dot(d)))) * R2D; // the Sun's height there
    const you = toVector3(youFromEarth());
    // The other one: the Moon from over the Earth, the Earth from over the Moon (or Mercury).
    const other = offEarth() ? new THREE.Vector3() : toVector3(A.GeoMoon(time));
    return {
      world,
      km: aloft.km,
      below: belowName.name,
      lat,
      lon,
      // (No air on the Moon or Mercury, so no twilight: day or night.)
      daylight: sunUp > 0 ? "day" : sunUp > -6 && !airless() ? "twilight" : "night",
      clouds: clouds() ? clouds().where(aloft.km) : null, // (over Venus or Jupiter)
      across: 2 * aloft.belowRadius * R2D,
      lit: (1 + sun.dot(d)) / 2, // how much of the side facing you is sunlit
      sunKm: sunDist * AU_KM,
      otherKm: other.sub(you).length() * AU_KM,
    };
  }

  /** Your spot on the world below you, while you're up: where it is now, if it's on the side facing you. */
  function yourSpot() {
    const spot = groundDir(here(), clock.ms);
    const you = aloft.dir.clone().multiplyScalar(inGlobeRadii());
    const toYou = you.clone().sub(spot);
    if (spot.dot(toYou) <= 0) return null; // round the far side
    return toYou.negate().applyMatrix4(aloft.frame).normalize();
  }
  /** From the Moon: your place back home on the Earth, if it's on the side facing you. */
  function homeOnEarth() {
    const n = toVector3(surfaceDirection("earth", loc.lat, loc.lon, clock.ms));
    const spot = n.clone().multiplyScalar(EARTH_RADIUS_KM / AU_KM);
    const toYou = toVector3(youFromEarth()).sub(spot);
    if (n.dot(toYou) <= 0) return null;
    const dir = toYou.negate().applyMatrix4(sky.eqjToWorld).normalize();
    // On an enlarged Earth, as far from its middle as it would be on that bigger disc.
    const k = bodyScale();
    if (k === 1) return dir;
    return sky.earth.dir.clone().addScaledVector(dir.sub(sky.earth.dir), k).normalize();
  }

  /** How high you are: over Jupiter, Saturn, Uranus or Neptune, above or below the top of its clouds (its core's far below them). */
  const altitudeText = (km) =>
    giant(world) ? DEPTH_TEXT[world](km) : world === "sun" ? sunHeightText(km) : `${kmText(km)} up`;

  /** Where you are, from the Earth's centre (J2000, AU): up above it, on another world, or on the ground. */
  function youFromEarth() {
    if (isAloft() || offEarth()) return abovePoint().posAU;
    const s = surfaceDirection("earth", loc.lat, loc.lon, clock.ms);
    const r = EARTH_RADIUS_KM / AU_KM;
    return { x: s.x * r, y: s.y * r, z: s.z * r };
  }

  // Lines and labels that belong to the ground fade out as you leave it, and the
  // ones for space fade in as you get up there (and the other way round coming down).
  const GROUND_LINES = ["sunPath", "seasonPaths", "altAzGrid", "compass", "moonPath"];
  // (The Moon's orbit round the Earth goes with the other moons', and the Earth's round the Sun
  // with the other planets'.)
  const SPACE_LINES = ["moonOrbits", "planetOrbits"];
  let onGround = 1;
  let inSpace = 0;
  let monthMarks = [];
  function updatePlaceLayers(km) {
    onGround = 1 - smooth(0.01, 2, km);
    inSpace = smooth(2, 400, km);
    // (The paths of the Sun and Moon through the Earth's sky don't belong on other worlds.)
    const earthOnly = (key) => offEarth() && key !== "altAzGrid" && key !== "compass";
    for (const key of GROUND_LINES) setFade(overlays.layers[key], layers[key] && !earthOnly(key) ? onGround : 0);
    setFade(overlays.dayPath, layers.sunPath && offEarth() ? onGround : 0);
    for (const key of SPACE_LINES) setFade(orbits.layers[key], layers[key] ? inSpace : 0);
    monthMarks = [];
    if (inSpace <= 0) return; // (the orbits' names only show up there, too)
    const on = Object.fromEntries(SPACE_LINES.map((key) => [key, layers[key]]));
    on.months = layers.monthMarks && inSpace > 0.5;
    const you = youFromEarth();
    // (Over a planet, it hides the orbits behind it, as the Earth and the Moon do.)
    const c = onPlanet() && isAloft() ? WORLDS[world].centre(clock.ms) : null;
    const below = c && { x: c.x - you.x, y: c.y - you.y, z: c.z - you.z, radius: globeRadiusKm(world) / AU_KM };
    // (Drawn again once they'd shift by half a pixel: zoomed right in from far off, often.)
    const { o } = orbits.update(clock.ms, you, on, below, { fine: Math.min(0.002, 0.5 / pxPerRad()) });
    if (on.months) monthMarks = orbits.monthMarks(o, you);
  }

  // ---- Point your phone at the sky ----
  const sensorBtn = $("sensor-btn");
  const toast = $("toast");
  let toastTimer = 0;
  function showToast(text, ms = 6000) {
    $("toast-text").textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), ms);
  }
  // (Or before then, with its ×.)
  $("toast-close").addEventListener("click", () => {
    clearTimeout(toastTimer);
    toast.hidden = true;
  });
  function stopSensor() {
    sensor.stop();
    sensorBtn.setAttribute("aria-pressed", "false");
  }
  if (sensorSupported()) {
    sensorBtn.hidden = false;
    sensorBtn.addEventListener("click", async () => {
      if (sensor.active) {
        stopSensor();
        return;
      }
      try {
        await sensor.start();
        sensorBtn.setAttribute("aria-pressed", "true");
        beforeLookUp = null;
        if (lookingUp()) view.lookTo({ fov: DEFAULT_FOV });
        if (!clock.following) clock.now(); // the real sky, right now
        showToast("Hold your phone up to the sky. If it doesn’t line up, drag sideways to turn the sky into place.");
        // No readings at all usually means a desktop browser or a blocked sensor.
        setTimeout(() => {
          if (sensor.active && !sensor.orientation(new THREE.Quaternion())) {
            stopSensor();
            showToast("No motion sensor readings came through on this device.");
          } else if (sensor.active && !sensor.hasCompass) {
            showToast("No compass on this device, so north may be off. Drag sideways to line the sky up.");
          }
        }, 1500);
      } catch (err) {
        showToast(err.message || "Couldn’t start the motion sensor.", 12000);
      }
    });
  }

  // ---- Share links: place, time, view and selection live in the URL fragment ----
  const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function selectionToLink(sel) {
    switch (sel?.type) {
      case "sun":
      case "moon":
      case "earth":
        return { type: sel.type };
      case "planet":
        return { type: "planet", id: sel.id };
      case "satellite":
        return { type: "satellite", id: sel.id };
      case "spacecraft":
        return { type: "craft", id: sel.id };
      case "star":
        return { type: "star", id: sel.star.proper || sel.star.hip };
      case "constellation":
        return { type: "con", id: sel.constellation.id };
      case "dso":
        return { type: "dso", id: sel.dso.id };
      default:
        return null;
    }
  }

  function selectionFromLink(s) {
    const id = String(s?.id ?? "").toLowerCase();
    switch (s?.type) {
      case "sun":
        return selectSun();
      case "moon":
        return selectMoon();
      case "earth":
        return isAloft() || offEarth() ? selectEarth() : null;
      case "planet": {
        const p = PLANETS.find((pp) => pp.id.toLowerCase() === id);
        return p ? selectPlanet(p) : null;
      }
      case "satellite": {
        const m = SATELLITES.find((mm) => mm.id.toLowerCase() === id);
        return m ? selectSatellite(m) : null;
      }
      case "craft": {
        const d = SPACECRAFT.find((dd) => dd.id === id);
        return d ? selectCraft(d) : null;
      }
      case "star": {
        const star = catalog.stars.find((st) => String(st.hip) === id || st.proper?.toLowerCase() === id);
        return star ? selectStar(star) : null;
      }
      case "con": {
        const c = catalog.constellations.find((cc) => cc.id.toLowerCase() === id);
        return c ? selectConstellation(c) : null;
      }
      case "dso": {
        const o = catalog.deepSky.find((x) => x.id.toLowerCase() === id);
        return o ? selectDeepSky(o) : null;
      }
      default:
        return null;
    }
  }

  function currentLink() {
    const earthPlace = locTween ? locTween.to : loc;
    // On another world: your place there, and your place on the Earth as home (for its clock).
    const spotPlace = spotTween ? spotTween.to : worldSpot;
    return writeLink({
      body: world,
      place: offEarth() ? { lat: spotPlace.lat, lon: spotPlace.lon } : earthPlace,
      home: offEarth() ? earthPlace : null,
      // Following the real clock: leave the time out, so the link opens on "now" for whoever follows it.
      time: clock.following ? null : clock.ms,
      view: view.state,
      selection: selectionToLink(selection),
      // Up above the Earth: how high (where you're heading, if you're on the way) and when you took off.
      ride: isAloft() && !aloft.tween?.landing ? (aloft.ride?.id ?? null) : null,
      up:
        isAloft() && !aloft.tween?.landing && !aloft.voyage && !aloft.ride
          ? {
              km: aloft.tween?.to ?? aloft.km,
              from: turnedFor ? carriedFrom : aloft.takeoff,
              ...(aloft.turned ? aloftOver() : {}),
            }
          : null,
    });
  }

  /** Go to what a link describes. Anything it leaves out stays as it is. */
  function applyLink(l, { animate }) {
    if (!l) return;
    // (No body: stay on the world you're on. One that isn't here yet: the Earth.)
    const to = !l.body ? world : isWorld(l.body) ? l.body : "earth";
    // (Over the Sun there's no ground: a link there with no height, written on the way in,
    // say, puts you where a flight there ends, or as high as you are, if you're over it already,
    // looking straight down at it.)
    if (WORLDS[to].star && l.place && !l.up && !l.ride) {
      const km = world === to && isAloft() ? (aloft.tween?.to ?? aloft.km) : WORLDS[to].heights.arrive;
      // (A view written on the way in was in the frame you flew in with: no use here.)
      l = { ...l, up: { km, from: clock.ms }, view: { alt: -90, az: 0, ...(l.view?.fov && { fov: l.view.fov }) } };
    }
    if (l.body && !isWorld(l.body)) {
      showToast(`Standing on ${capitalise(l.body)} isn’t possible yet, so here’s the sky from Earth.`, 8000);
    }
    if (l.time != null) clock.set(l.time, { animate });
    if (to !== world && !l.place) {
      // (A link to the other world with no place on it: fly there, as Go there does.)
      goToWorld(to);
    } else if (to !== world) {
      // Straight there: a link says where you are.
      if (isAloft()) landNow();
      // (Somewhere to stand before you're there: the link's place, or the one nearest you.)
      if (to !== "earth")
        worldSpot = l.place
          ? { lat: l.place.lat, lon: l.place.lon, name: placeName(l.place.lat, l.place.lon, to) }
          : arrivalSpot(to);
      world = to;
      spotTween = locTween = null;
      if (to === "moon") earth.load(loadEarthMaps, renderer);
      loadWorldMap(to);
      setAloftUi(false);
      animate = false;
      sky = moonsOverSun(computeSky(clock.ms, loc, abovePoint())); // (the panel reads it straight away)
      // A new world's usual view, unless the link says where to look.
      if (!l.view && !l.up) {
        view.lookTo(defaultView(sky));
        view.update(10);
      }
    }
    if (to !== "earth") {
      if (l.home) setLocation(location.fromLink(l.home.lat, l.home.lon, l.home.tz), false);
      if (l.place)
        setWorldSpot({ lat: l.place.lat, lon: l.place.lon, name: placeName(l.place.lat, l.place.lon, to) }, animate);
    } else if (l.place) setLocation(location.fromLink(l.place.lat, l.place.lon, l.place.tz), animate);
    pendingRide = null;
    if (l.ride && to === "earth" && SPACECRAFT.some((d) => d.id === l.ride)) {
      // (Its orbit may not have come in yet: then as soon as it does.)
      if (craftOrbits[l.ride]) rideCraft(l.ride, animate);
      else pendingRide = l.ride;
    } else if (l.up) {
      // (In the air of a clouded world you're carried round with it: over the same place
      // now as when you took off, whenever that was.)
      const from = to !== "earth" && carriedRound(to, l.up.km) ? clock.ms : l.up.from;
      goAloft({ ...l.up, from }, l.place ?? here(), animate);
    } else if (isAloft() && l.place) {
      // A link to the ground: come down to it.
      if (animate) comeDown();
      else landNow();
    }
    select(selectionFromLink(l.selection));
    if (l.view) {
      if (sensor.active) stopSensor(); // a link says where to look
      beforeLookUp = null;
      view.lookTo(l.view);
      lastSun = null; // the link says where to look, so following the Sun starts from there
      if (!animate) view.update(10);
    }
  }

  // Keep the address bar in step (about once a second; replaceState doesn't add history).
  let lastLinkWrite = 0;
  let writtenHash = "";
  function updateLink(now) {
    if (now - lastLinkWrite < 1000) return;
    lastLinkWrite = now;
    const hash = `#${currentLink()}`;
    if (hash === writtenHash) return;
    writtenHash = hash;
    history.replaceState(null, "", hash);
  }

  // A link pasted into this tab, or edited by hand.
  window.addEventListener("hashchange", () => {
    if (window.location.hash === writtenHash) return;
    applyLink(readLink(window.location.hash), { animate: true });
  });

  $("share-btn").addEventListener("click", async () => {
    writtenHash = `#${currentLink()}`;
    history.replaceState(null, "", writtenHash);
    const url = window.location.href;
    const place = offEarth() ? `${worldSpot.name}, on ${theWorld(world)}` : loc.name;
    const riding = aloft.ride && SPACECRAFT.find((d) => d.id === aloft.ride.id);
    const from = riding
      ? theName(riding)
      : isAloft()
        ? giant(world)
          ? `${altitudeText(aloft.tween?.to ?? aloft.km).toLowerCase()} of ${theWorld(world)}, over ${overPlace(world, worldSpot.name)}`
          : world === "sun"
            ? `${altitudeText(aloft.tween?.to ?? aloft.km).replace(" up", "")} above ${overSun(worldSpot.name)} of the Sun`
            : `${altitudeText(aloft.tween?.to ?? aloft.km).replace(" up", "")} above ${offEarth() ? `${worldSpot.name} on ${theWorld(world)}` : loc.name}`
        : place;
    const what = selection
      ? `${selection.name} from ${from}`
      : isAloft()
        ? `${capitalise(theWorld(world))} from ${from}`
        : `The sky from ${from}`;
    const text = clock.following ? `${what}, right now` : `${what}, ${formatDateTime(clock.ms, loc)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Planetarium", text, url });
        return;
      } catch (err) {
        if (err.name === "AbortError") return; // closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied. Send it to a friend and they’ll see this sky.");
    } catch {
      window.prompt("Copy this link to share this sky:", url);
    }
  });

  // Keep floating controls clear of the time bar, whatever height it wraps to.
  const timebarEl = document.querySelector(".timebar");
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--timebar-h", `${timebarEl.offsetHeight}px`);
  }).observe(timebarEl);

  // ---- Selection ----
  function selectionDir() {
    if (!selection || !sky) return null;
    switch (selection.type) {
      case "sun":
        return sky.sun.dir;
      case "moon":
        // (Standing on it, it's under your feet; up above it, the globe below.)
        return !onMoon() ? sky.moon.dir : isAloft() ? aloft.belowDir : null;
      case "planet": {
        // (The one you're on: under your feet, or up above it, the globe below.)
        const p = sky.planets.find((pp) => pp.id === selection.id);
        return !p.underfoot ? p.dir : isAloft() ? aloft.belowDir : null;
      }
      case "satellite":
        // (The one you're on: under your feet, or up above it, the globe below.)
        if (WORLDS[world].satellite === selection.id) return isAloft() ? aloft.belowDir : null;
        return moonsOf(sky, selection.parent).find((m) => m.id === selection.id).dir;
      case "spacecraft":
        return sky.spacecraft?.find((c) => c.id === selection.id)?.dir ?? null;
      case "star":
        return selection.star.position(sky).dir;
      case "constellation":
        return selection.constellation.position(sky).dir;
      case "dso":
        return selection.dso.position(sky).dir;
      case "feature":
        return (selection.feature.dir ??= dirFromAltAz(selection.feature.alt, selection.feature.az));
      case "earth":
        return offEarth() ? sky.earth.dir : isAloft() ? aloft.belowDir : null;
      default:
        return null;
    }
  }

  /**
   * Whether Look at it would show the selection: not from the ground when it's below the
   * horizon or behind the hills (a constellation, while any of its stars is up). Up above
   * the Earth, always.
   */
  const lookTmp = new THREE.Vector3();
  /**
   * What hides the selection from you, besides the land: "clouds" (in or under Venus's,
   * which hide the whole sky) or "world" (up above, the world below you is in the way).
   * Null if nothing does, or for the world below you and places on the ground.
   */
  function hiddenBy() {
    if (!selection || !sky || selection.type === "feature" || isWorldBelow(selection)) return null;
    // (Through Titan's haze, the Sun still shows, a dim orange disc.)
    if (cloudVeil > 0.5 && !(selection.type === "sun" && clouds()?.colours)) return "clouds";
    if (!isAloft()) return null;
    const d = selectionDir();
    return d && behindLand(d, 0) ? "world" : null; // (up above, the world's the land: see behindLand)
  }
  function canLookAtSelection() {
    if (hiddenBy()) return false;
    if (selection?.type === "spacecraft") {
      if (aloft.ride?.id === selection.id && aloft.ride.stage === "aboard") return false;
      // (Where it is isn't known at this time: there's nowhere to turn to.)
      if (!sky.spacecraft?.some((c) => c.id === selection.id)) return false;
    }
    if (isWorldBelow(selection) && !isAloft()) return false; // (you're standing on it)
    if (!selection || isAloft() || selection.type === "feature") return true;
    if (selection.type === "earth" && !offEarth()) return true;
    if (selection.type === "constellation") {
      const c = selection.constellation;
      const up = ([ra, dec]) =>
        !behindLand(refract(eqVector(ra, dec, lookTmp).applyMatrix4(sky.eqjToWorld).normalize()), 0);
      return up(c.label) || c.lines.some((line) => line.some(up));
    }
    const d = selectionDir();
    return !d || !behindLand(d, 0);
  }

  // What you've looked at, for the info panel's back arrow (see trail.js).
  const trail = createTrail({
    same: (a, b) =>
      a.type === b.type &&
      (a.type === "feature"
        ? a.feature === b.feature
        : JSON.stringify(selectionToLink(a)) === JSON.stringify(selectionToLink(b))),
    stillThere: (sel) =>
      sel.type === "earth"
        ? isAloft() || offEarth()
        : sel.type === "feature"
          ? shownFeatures().includes(sel.feature)
          : true,
  });

  /** Back to what you were looking at before (turning to it), or to the overview once the trail runs out. */
  function goBack() {
    const prev = trail.back();
    if (prev) select(prev, { look: true, back: true });
    else toOverview();
  }

  /** Straight back to the overview, however far along the trail you are. */
  function toOverview() {
    select(null);
    // Back at the overview: zoomed back out, still looking the same way (in orbit, as
    // Reset zoom does). A view already wider, like Look up's, stays as it is.
    const fov = overviewZoom(view.state.fov, isAloft());
    if (fov) view.lookTo({ fov });
  }

  /**
   * Choose what the info panel's about. With `look`, turn to it too, as it is
   * (zooming in on it is up to its Look at it).
   */
  function select(sel, { look = false, back = false } = {}) {
    if (!back) trail.move(selection, sel);
    selection = sel;
    overlays.selectConstellation(sel?.type === "constellation" ? sel.constellation.id : null);
    if (sel) showInfo(true);
    if (look) lookAtSelection({ zoom: false });
    info.update(true);
  }

  const LOOK_FOV = 0.1; // degrees: how far Look at it zooms in on a planet or moon
  const STAR_FOV = 3; // and on a star
  const FAINT_MAG = 13; // fainter than this, it only shows zoomed in all the way (see telescopeGain)
  const EARTH_FOV = 8; // degrees: the Earth from the Moon, about 2° across, with some sky round it
  /**
   * Turn to the selection, zoomed in as suits it (or, without `zoom`, just turn to
   * it, as zoomed in or out as you are).
   */
  /**
   * Turn to the selection (and zoom in on it, with `zoom`). With `follow` (Look at it),
   * the motor drive then keeps it in view as it moves; searching for it, or a link to it,
   * only turns to it.
   */
  function lookAtSelection({ zoom = true, follow = false } = {}) {
    // The world below you, up above it.
    if (isAloft() && isWorldBelow(selection)) return faceEarth();
    const here = view.state.fov;
    if (selection?.type === "earth" && onMoon() && !behindLand(sky.earth.dir, 0))
      return view.lookAt(sky.earth.dir, zoom ? Math.min(here, isAloft() ? 40 : EARTH_FOV) : here);
    let d = selectionDir();
    if (!d) return;
    let fov = here;
    if (selection.type === "moon") fov = Math.min(fov, 20);
    // (The Sun, as big in the view as from home: much further in from Neptune or Pluto.)
    if (selection.type === "sun") fov = sunZoom(2 * sky.sun.angularRadius * R2D, fov);
    // From Mercury, the Earth and the Moon are points, as the planets are: look as through a
    // telescope, between the two, with both of them in view.
    if (onPlanet() && (selection.type === "earth" || selection.type === "moon")) {
      fov = Math.min(1, Math.max(LOOK_FOV, 2.6 * sky.moon.dir.angleTo(sky.earth.dir) * R2D));
      d = sky.earth.dir.clone().add(sky.moon.dir).normalize();
    }
    // A planet is only a point until you're zoomed right in: look at it as through a telescope.
    // (Close enough for Saturn's rings, or Jupiter with its moons around it. Something as
    // faint as Pluto or Mars' moons needs all the zoom there is to show; and a moon
    // in its planet's glare shows as faint as that makes it.)
    if (selection.type === "planet" || selection.type === "satellite") {
      let mag;
      if (selection.type === "planet") mag = sky.planets.find((p) => p.id === selection.id).mag;
      else {
        const planet = sky.planets.find((p) => p.id === selection.parent);
        const m = moonsOf(sky, selection.parent).find((x) => x.id === selection.id);
        mag = m.mag + glare(m, planet);
      }
      fov = mag > FAINT_MAG ? MIN_FOV : LOOK_FOV;
      // (A moon of the world you're on is right overhead, and big: Phobos, from Mars, is
      // 12′ across. So are the other moons of the planet your moon goes round: Ganymede,
      // from Callisto, a third of a degree. Look as at the Moon from home, with sky round
      // it: Phobos fills a twenty-fifth of the view, Deimos, a dot, a little more.)
      const planet = selection.type === "satellite" && sky.planets.find((p) => p.id === selection.parent);
      if (planet?.underfoot || isPlanetAbove(planet)) {
        const m = moonsOf(sky, selection.parent).find((x) => x.id === selection.id);
        fov = nearMoonZoom(2 * m.angularRadius * R2D, here, fov); // (no closer than for a point, or a faint one)
        // (Charon from Pluto, nearly 4° across: all of it, with sky round it, as Pluto from Charon.)
        if (globeInSky(m.id.toLowerCase())) fov = Math.min(MAX_FOV, 2.4 * 2 * m.angularRadius * R2D);
      }
      // (The planet your moon goes round, a quarter of the sky from Phobos: all of it, with sky round it.)
      const above = selection.type === "planet" && sky.planets.find((p) => p.id === selection.id);
      if (isPlanetAbove(above)) fov = Math.min(MAX_FOV, 2.4 * 2 * above.angularRadius * R2D);
    }
    // A star is a point however close you get: look at it as through binoculars, among its
    // neighbours (fainter ones show, zoomed in: see telescopeGain).
    if (selection.type === "star") fov = Math.min(fov, STAR_FOV);
    if (selection.type === "constellation") fov = Math.max(fov, 50);
    // A spacecraft crosses the sky in minutes: look with room to see it move.
    if (selection.type === "spacecraft") fov = Math.min(Math.max(fov, 20), 40);
    // A cluster, nebula or galaxy: zoomed in to show all of it, with some sky round it.
    if (selection.type === "dso") fov = Math.min(60, Math.max(0.5, (selection.dso.major / 60) * 2.5));
    if (!zoom) fov = here;
    const { az } = altAz(d);
    const hidden = selection.type !== "feature" && behindLand(d, 0);
    if (hidden && isAloft()) {
      // Behind the world below you (up above, it's the land): face its edge, where the
      // thing is, with room to see the edge.
      const below = aloft.belowDir;
      const toward = d.clone().addScaledVector(below, -d.dot(below)).normalize();
      const out = Math.min(Math.PI - 0.01, aloft.belowRadius + 8 * D2R);
      view.lookAt(
        below.clone().multiplyScalar(Math.cos(out)).addScaledVector(toward, Math.sin(out)),
        Math.max(fov, 60)
      );
    } else if (hidden)
      // Behind the ground or the hills: face its direction, just above the skyline.
      view.lookTo({ alt: Math.max(12, skylineAlt(az) + 8), az, fov: zoom ? Math.max(fov, 60) : fov });
    else if (hiddenBy() === "clouds")
      view.lookAt(d, Math.max(fov, 60)); // (in the murk: as wide as the land's)
    else {
      view.lookAt(d, fov);
      if (follow) startDrive(); // (and keep it there as it moves)
    }
  }

  // ---- The motor drive ----
  // Once you've looked at what you've chosen (Look at it: not just chosen it, from the
  // search or a link), the view turns with it
  // as it moves across the sky, as a telescope's motor drive keeps a star in the
  // eyepiece: at real time it's slow, but sped up, or zoomed right in, it would be gone
  // in moments. Zooming keeps it going; it stops when you turn the view yourself (or a
  // button turns it: Reset view, Look up, Face the Earth), choose something else, set off
  // somewhere or land, or it goes out of sight, or you tap its Following button.
  // (drive: see The motor drive, below.)
  function startDrive() {
    const d = selection && selection.type !== "feature" ? selectionDir() : null;
    drive = d ? { sel: selection, since: performance.now(), last: d.clone() } : null;
    showDrive();
    info.update(true);
  }
  // What it's following, by the compass: tap it to stop.
  const followBtn = $("follow-btn");
  function showDrive() {
    followBtn.hidden = !drive;
    if (drive) $("follow-name").textContent = `Following ${drive.sel.name}`;
  }
  function stopDrive() {
    drive = null;
    showDrive();
    info.update(true);
  }
  followBtn.addEventListener("click", stopDrive);
  function updateDrive() {
    if (!drive) return;
    const same = selection === drive.sel;
    const d = same ? selectionDir() : null;
    const goesOn = driveGoesOn({
      same,
      dir: d,
      turnedAt: view.turnedAt(),
      since: drive.since,
      busy: !!(sensor.active || aloft.voyage || aloft.tween?.landing || aloft.move),
      hidden: !!d && !!(behindLand(d, 0) || hiddenBy()),
    });
    if (!goesOn) {
      // (Gone out of sight, and not turned away from: zoom back out, facing where it went.)
      const lost = same && d && view.turnedAt() <= drive.since && (behindLand(d, 0) || hiddenBy());
      // (Why: on the ground, it set, unless the land rises a degree or more where it went.)
      const why = lost && (hiddenBy() ?? (skylineAlt(altAz(d).az) >= 1 ? "hills" : "set"));
      const sel = drive.sel;
      stopDrive();
      if (lost) showToast(lostSightText(sel, why, theWorld(world)), 6000);
      if (lost && !sensor.active)
        view.lookTo(
          outOfSightView({
            az: altAz(d).az,
            aloft: isAloft(),
            fov: view.state.fov,
            horizonAlt: horizonAltitude(DEFAULT_FOV),
          })
        );
      return;
    }
    // (With the eclipse glasses on, the view's already following the Sun: see followSun.)
    if (!glasses) view.carry(drive.last, d);
    drive.last.copy(d);
  }

  /** Jump to an eclipse's peak (moving to `place` first, if given) and look at the Sun or Moon. */
  function goToEclipse(body, ms, place) {
    // From Mercury: just the time, and what to look at (from there, nothing's eclipsed).
    if (onPlanet()) {
      clock.set(ms, { animate: false });
      clock.realSpeed();
      select(body === "moon" ? selectMoon() : selectEarth());
      lookWhenThere = true;
      return;
    }
    // From the Moon: a lunar eclipse is the Earth covering the Sun, and a solar one
    // the Moon's shadow on the Earth.
    if (onMoon()) {
      clock.set(ms, { animate: false });
      clock.realSpeed();
      select(body === "moon" ? selectSun() : selectEarth());
      lookWhenThere = true;
      return;
    }
    // On the way to the Moon: just the time, and what to look at once you're there.
    if (aloft.voyage) {
      clock.set(ms, { animate: false });
      select(body === "moon" ? selectMoon() : selectSun());
      return;
    }
    // A lunar eclipse happens at night: no use for the glasses.
    if (glasses && body === "moon") setGlasses(false);
    const dest = place ? location.fromPoint(place.lat, place.lon) : loc;
    // (Up above the Earth: glide round to float over the place as it will be then.)
    const moved = place ? setLocation(dest, true, { at: ms }) : null;
    clock.set(ms);
    if (isAloft() && !aloft.tween?.landing) {
      if (glasses) setGlasses(false);
      const there = moved ?? moveAloftOver(dest, true, ms);
      if (body === "moon") {
        // The Moon in the Earth's shadow looks the same from up here: turn to it,
        // as it will be seen from there and then.
        const r = (EARTH_RADIUS_KM + aloft.km) / AU_KM;
        const pos = { x: there.dir.x * r, y: there.dir.y * r, z: there.dir.z * r };
        const then = computeSky(ms, dest, { posAU: pos, eqjToWorld: there.frame, air: 0 });
        select(selectMoon());
        view.lookAt(then.moon.dir, Math.min(view.state.fov, 40));
      } else {
        // A solar eclipse, seen from space, is the Moon's shadow on the Earth: look down at it.
        select(selectSun());
        faceEarth();
      }
      return;
    }
    if (glasses) {
      // Already looking at the Sun, and the view follows it through the jump
      // (see followSun), so turning to it as well would turn twice.
      select(selectSun());
      return;
    }
    // Aim using the sky as it will be there and then, not as it is now.
    sky = computeSky(ms, dest);
    select(body === "moon" ? selectMoon() : selectSun());
    lookAtSelection();
  }

  const selectSun = () => ({ type: "sun", name: "Sun" });
  const selectEarth = () => ({ type: "earth", name: "Earth" });
  const selectMoon = () => ({ type: "moon", name: "Moon" });
  const selectPlanet = (p) => ({ type: "planet", id: p.id, name: p.name });
  const selectSatellite = (m) => ({ type: "satellite", id: m.id, name: m.name, parent: m.parent });
  const selectCraft = (d) => ({ type: "spacecraft", id: d.id, name: d.name });
  const selectStar = (s) => ({ type: "star", name: s.name, star: s });
  const selectConstellation = (c) => ({ type: "constellation", name: c.name, constellation: c });
  const selectDeepSky = (o) => ({ type: "dso", name: o.name, dso: o });
  const selectFeature = (f) => ({ type: "feature", name: f.name, feature: f });

  /** Mountains, towns and landmarks to label, as the layers allow. */
  function shownFeatures() {
    // (Rising, they fall away with their hills, until the land fades below.)
    if (offEarth() || (isAloft() && aloft.km > 3) || flight || skylineFade <= 0.5 || !skyline?.features) return [];
    return skyline.features.filter((f) => (f.group === "peak" ? layers.peakNames : layers.placeNames));
  }
  const FEATURE_PRIORITY = { city: 37, town: 33, village: 27, lighthouse: 34, observatory: 36, tower: 25, mast: 24 };
  const featurePriority = (f) =>
    f.group === "peak" ? 30 + Math.min(8, f.height / 200) : FEATURE_PRIORITY[f.kind] + (f.named ? 2 : 0);

  /**
   * Fly to a mountain's summit (or a town, or a lighthouse), still facing the same way.
   * Skylines are worked out at points along the route first, climbing up and over and
   * down again, then the view blends through them as you go: peaks ahead grow, the
   * land drops away.
   */
  let takingOff = false;
  async function flyTo(p) {
    if (takingOff || flight) return;
    const here = location.fromPoint(p.lat, p.lon);
    const dest = { ...here, name: p.named ? p.name : here.name };
    if (p.group === "peak") dest.ele = p.ele ?? p.height;
    const from = locTween ? locTween.to : loc;
    const start = skyline;
    if (!start || !layers.terrain) return setLocation(dest, true);
    takingOff = true;
    showToast(`Taking off for ${p.name}…`, 30000);
    try {
      const final = await terrain.ensure(dest);
      if (!final) throw new Error("No terrain there");
      const steps = Math.max(6, Math.min(14, Math.round(p.distance * 1.2)));
      const startEye = start.ground + 2;
      const endEye = final.ground + 2;
      const climb = Math.min(1200, 150 + 60 * p.distance); // metres above the straight line
      const frames = [start.altitude];
      // The frames' water is coarser; match the ends to it.
      const coarse = (p) => p.water && thinWater(p.water, p.waterCols, SKYLINE_SAMPLES);
      const water = [coarse(start)];
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const eye = startEye + (endEye - startEye) * t + climb * Math.sin(Math.PI * t);
        const lat = from.lat + (dest.lat - from.lat) * t;
        const lon = from.lon + (dest.lon - from.lon) * t;
        const frame = await computeProfile(lat, lon, { eye, fast: true });
        if (!frame) throw new Error("No terrain along the way");
        frames.push(frame.altitude);
        water.push(frame.water);
      }
      frames.push(final.altitude);
      water.push(coarse(final));
      let top = 0;
      for (const f of frames) for (const v of f) top = Math.max(top, v);
      const view = {
        altitude: new Float32Array(final.altitude.length),
        water: new Uint8Array(WATER_ROWS * SKYLINE_SAMPLES),
        max: top,
        ground: final.ground,
      };
      flight = { frames, water, final, top, view };
      toast.hidden = true;
      setLocation(dest, true, { duration: Math.min(7, Math.max(3, 2.5 + p.distance * 0.3)) });
    } catch (err) {
      console.warn("Couldn't plan the flight", err);
      toast.hidden = true;
      setLocation(dest, true);
    } finally {
      takingOff = false;
    }
  }

  createSearch([
    // (Only up above it: on the ground it's under your feet.)
    {
      name: "Earth",
      kind: "Planet · home",
      shown: () => isAloft() || offEarth(),
      select: () => select(selectEarth(), { look: true }),
    },
    { name: "Sun", kind: "Star", select: () => select(selectSun(), { look: true }) },
    { name: "Moon", kind: "Moon", select: () => select(selectMoon(), { look: true }) },
    ...PLANETS.map((p) => ({
      name: p.name,
      kind: p.dwarf ? "Dwarf planet" : "Planet",
      select: () => select(selectPlanet(p), { look: true }),
    })),
    ...SATELLITES.map((m) => ({
      name: m.name,
      kind: `Moon of ${m.parent}`,
      select: () => select(selectSatellite(m), { look: true }),
    })),
    ...SPACECRAFT.map((d) => ({
      name: d.name,
      aka: d.aka,
      kind: d.kind,
      shown: () => layers.spacecraft,
      select: () => select(selectCraft(d), { look: true }),
    })),
    ...catalog.named.map((s) => ({
      name: s.proper,
      kind: `Star · mag ${s.mag.toFixed(1)}`,
      select: () => select(selectStar(s), { look: true }),
    })),
    ...catalog.constellations.map((c) => ({
      name: c.name,
      kind: "Constellation",
      select: () => select(selectConstellation(c), { look: true }),
    })),
    ...catalog.deepSky.map((o) => ({
      name: o.name,
      aka: o.numbers,
      kind: [o.kind, ...o.numbers.slice(0, 1)].join(" · "),
      select: () => select(selectDeepSky(o), { look: true }),
    })),
  ]);

  // ---- Picking ----
  function screenOf(dir) {
    const p = projection.project(dir);
    if (!p) return null;
    return [(p.x * 0.5 + 0.5) * canvas.clientWidth, (-p.y * 0.5 + 0.5) * canvas.clientHeight];
  }

  function pick(x, y) {
    if (!sky) return;
    // A name you can see: what it names, exactly. (Mountains, towns and landmarks
    // are only chosen this way: hidden names can't be tapped.)
    const named = labels.at(x, y);
    if (named) return select(named());
    // (Behind Mars, from Phobos, too: but not Mars itself, nor a moon crossing in front of it.)
    const below = (d) => behindLand(d) || behindPlanetAbove(d);
    let best = null;
    let bestScore = Infinity;
    const consider = (dir, radiusPx, bonus, make, own = false) => {
      if (own ? behindLand(dir) : below(dir)) return;
      const s = screenOf(dir);
      if (!s) return;
      const d = Math.hypot(s[0] - x, s[1] - y);
      if (d > radiusPx) return;
      const score = d - bonus;
      if (score < bestScore) [bestScore, best] = [score, make];
    };
    const perRad = pxPerRad();
    // (Over the Sun, it's the world below you: a click on it picks it as the ground does.)
    if (!sky.sun.underfoot) consider(sky.sun.dir, Math.max(20, shownRadius(sky.sun) * perRad + 6), 10, selectSun);
    if (onPlanet()) {
      // (Points, like the planets, the Earth a little ahead of the Moon right beside it.)
      consider(sky.earth.dir, Math.max(18, shownRadius(sky.earth) * perRad + 6), 7, selectEarth);
      if (moonApart()) consider(sky.moon.dir, Math.max(14, shownRadius(sky.moon) * perRad + 6), 6, selectMoon);
    } else if (!onMoon()) consider(sky.moon.dir, Math.max(20, shownRadius(sky.moon) * perRad + 6), 10, selectMoon);
    else if (!isAloft()) consider(sky.earth.dir, Math.max(20, shownRadius(sky.earth) * perRad + 6), 10, selectEarth);
    for (const p of sky.planets)
      if (!p.underfoot)
        consider(p.dir, Math.max(18, shownExtent(p) * perRad + 6), 6, () => selectPlanet(p), isPlanetAbove(p));
    // (A little nearer than its planet wins: it's the moon you tapped by it.)
    for (const m of satellitesShown) consider(m.dir, 14, 8, () => selectSatellite(m), true);
    if (layers.spacecraft)
      for (const c of sky.spacecraft)
        if (craftShowing(c) && !againstEarth(c)) consider(c.dir, 16, 8, () => selectCraft(c.def));
    for (const s of catalog.stars) {
      if (s.mag > zoomedLimit() + 0.5) break; // sorted by magnitude
      consider(s.position(sky).dir, 14, Math.max(0, 4 - s.mag) * 1.5, () => selectStar(s));
    }
    // A cluster, nebula or galaxy you can see: anywhere on it (a star on it wins, nearby).
    if (layers.deepSky)
      for (const { o, dir } of deepSkyShown()) {
        const r = Math.min(80, Math.max(14, (o.major / 120) * D2R * perRad));
        consider(dir, r, -Math.min(r, 40) * 0.5, () => selectDeepSky(o));
      }
    if (best) return select(best());
    // Up above it: the world itself (the Earth, the Moon or Mercury). From over the Moon, the Earth beyond.
    const dir = view.dirAt(x, y);
    if (isAloft() && globe().mesh.visible && behindLand(dir, 0)) return select(selectWorld());
    if (onMoon() && isAloft()) {
      const r = Math.max(shownRadius(sky.earth), 14 / perRad);
      if (dir.angleTo(sky.earth.dir) < r) return select(selectEarth());
    }
    // Otherwise: which constellation is that patch of sky in?
    if (below(dir)) return select(null);
    const eqj = dir.clone().applyMatrix4(sky.eqjToWorld.clone().transpose());
    const ra = (Math.atan2(eqj.y, eqj.x) * R2D + 360) % 360;
    const dec = Math.asin(eqj.z) * R2D;
    const con = A.Constellation(ra / 15, dec);
    const c = catalog.constellations.find((cc) => cc.id === con.symbol);
    select(c ? selectConstellation(c) : null);
  }

  // ---- Paths that change slowly ----
  let sunHoursKey = "";
  let sunHours = [];
  let moonPathAt = 0;
  let moonPathLoc = "";
  let moonPathReal = 0;
  function updatePaths(now) {
    const dayStart = startOfLocalDay(clock.ms, loc);
    // (With whether the air bends light, so the paths are redrawn when it's turned off.)
    const locKey = `${loc.lat.toFixed(3)},${loc.lon.toFixed(3)},${refracting()}`;
    if (layers.sunPath) {
      const eqd = A.Equator(Body.Sun, sky.time, sky.obs, true, true);
      overlays.updateSunPath(eqd.dec);
      const key = `${dayStart}|${locKey}`;
      if (key !== sunHoursKey) {
        sunHoursKey = key;
        sunHours = overlays.sunHours(sky.obs, dayStart);
      }
    }
    if (
      layers.moonPath &&
      (Math.abs(clock.ms - moonPathAt) > 20 * 60000 || locKey !== moonPathLoc) &&
      now - moonPathReal > 150
    ) {
      overlays.updateMoonPath(sky.obs, clock.ms);
      moonPathAt = clock.ms;
      moonPathLoc = locKey;
      moonPathReal = now;
    }
  }

  // Off the Earth, a day lasts weeks or months: the Sun's path is drawn over a whole one,
  // centred on now, with dates along it (where the Earth's has hours). See `day` in worlds.js.
  const DAY = 86400000;
  const sunTowardsFromMoon = towardsBody(Body.Sun);
  const sunTowardsFromPlanet = towardsFrom(Body.Sun);
  let dayPathKey = "";
  let dayMarks = [];
  function updateDayPath() {
    const day = WORLDS[world].day;
    const def = day && { ...day, towards: onPlanet() ? sunTowardsFromPlanet : sunTowardsFromMoon };
    // (Gliding to another spot, drawn once for where you're going, not every frame on the way.)
    const spot = spotTween?.to ?? worldSpot;
    if (!layers.sunPath || !def || !spot) return;
    const dayStart = startOfLocalDay(clock.ms, loc);
    const key = `${world}|${dayStart}|${spot.lat.toFixed(3)},${spot.lon.toFixed(3)}`;
    if (key === dayPathKey) return;
    dayPathKey = key;
    const half = (def.days / 2) * DAY;
    const step = def.stepHours * 3600000;
    const times = [];
    for (let t = dayStart - half; t <= dayStart + half; t += step) times.push(t);
    const dir = (p) => dirFromAltAz(p.alt, p.az);
    overlays.updateDayPath(pathOn(world, spot, def.towards, times).map(dir));
    // (On every `markDays`th day, counting from 1970, so they stay put as time goes by.)
    const marks = [];
    for (let t = dayStart - half; t <= dayStart + half; t += DAY) {
      const d = startOfLocalDay(t, loc);
      if (Math.round(d / DAY) % def.markDays === 0) marks.push(d);
    }
    dayMarks = pathOn(world, spot, def.towards, [...new Set(marks)]).map((p) => ({ ms: p.ms, dir: dir(p) }));
  }

  // ---- Labels ----
  const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"].map((t, i) => ({
    key: `cmp${t}`,
    text: t,
    cls: t.length === 1 ? "compass" : "compass minor",
    dir: dirFromAltAz(0.6, i * 45),
  }));
  const tmp = new THREE.Vector3();

  /** How much bigger to draw the Sun and Moon, so they look the size they do to your eye (see eyeScale). */
  function bodyScale() {
    // (Where the switch is hidden, as it's of no use there, nothing's enlarged: see enlargesAnything.)
    return layers.bigBodies && enlargesAnything(world) ? eyeScale(view.state.fov) : 1;
  }
  /** How big a body's drawn (its angular radius): the world you're flying to as its globe is (see arriving). */
  const shownRadius = (body) =>
    arrivingNow && (body === sky.earth ? "earth" : body.id?.toLowerCase()) === arrivingNow.id
      ? arrivingNow.shown
      : // (Mars from Phobos: a quarter of the sky already, never enlarged. Nor Charon from Pluto,
        // drawn as its globe.)
        body.angularRadius * (isPlanetAbove(body) || globeInSky(body.id?.toLowerCase()) ? 1 : bodyScale());
  /** How far out a body reaches on the sky, as drawn: Saturn's rings reach well beyond its globe. */
  const planetDef = Object.fromEntries(PLANETS.map((p) => [p.id, p]));
  const shownExtent = (body) => shownRadius(body) * (body.id in planetDef ? discExtent(planetDef[body.id]) : 1);
  /** The screen's pixels per radian of sky, at its middle. */
  const pxPerRad = () => canvas.clientHeight / (view.state.fov * D2R);

  // ---- The planets' moons ----
  // They're there all the time, but only zoomed in far enough to split them from
  // their planet on the screen can you see them, as through binoculars or a
  // telescope. (Only worked out then, too.) Their distances from it are true to life.
  const SATELLITE_FROM = 8; // pixels from the planet's centre where they start to show
  const SATELLITE_TO = 16; // and where they're fully there
  // Pluto is so faint, its point so small, that Charon can be told apart much closer
  // in: just, at the closest zoom, when it's furthest out.
  const SPLIT = { Pluto: 1 / 3 };
  let satellitesShown = [];
  let lookWhenThere = false; // after jumping to a moon's next event (see onWhen)
  const HIDDEN = { mag: 99, trueDir: new THREE.Vector3(0, 1, 0) };

  // The moons of the world you're on (see nearDiscs): id → how far each has turned
  // from a point into a disc (0…1), for their points.
  let nearFades = {};
  /**
   * Draw the moons of the world you're on, if it has any, through its air (`atm`).
   * (Through eclipse glasses too: crossing the Sun, Phobos is a black shape on it, as
   * Perseverance filmed it through its solar filter. Their points, though, go.)
   */
  function updateNearMoons(atm) {
    const planet = nearPlanet();
    for (const [id, d] of Object.entries(nearDiscs)) d.group.visible = id === planet;
    const discs = nearDiscs[planet];
    if (!discs) return {};
    const moons = moonsOf(sky, planet);
    // (Each one's long end towards its planet, and its shortest up its orbit's pole.)
    for (const m of moons)
      m.axes = {
        x: m.offsetAU.clone().negate().normalize(),
        y: m.offsetAU.clone().cross(m.velocity).normalize(),
      };
    const fades = discs.update(moons, sky, {
      scale: bodyScale(),
      pxPerRad: pxPerRad(),
      exposure,
      // (Dark in its planet's shadow: Phobos is, for up to an hour, on most nights. Not the one
      // you're standing on, nor the one you're flying to: its globe takes over, as a planet's.)
      light: (m) => ({
        shown: !m.behind && arrivingNow?.id !== m.id.toLowerCase() && !globeInSky(m.id.toLowerCase()),
        transmit: throughAir(atm, m.trueDir),
        dim: m.light,
        // (From Deimos, Phobos crossing Mars: in front of its globe.)
        front: m.inFront,
      }),
    });
    return Object.fromEntries(moons.map((m, i) => [m.id, fades[i]]));
  }

  /**
   * Close by `planet` (above it, or one of its `moons`): it and its moons, as balls that
   * hide what's behind them (see moonOrbits.drawNear), the moons as big as they're drawn.
   */
  function ballsNear(planet, moons) {
    const def = planetDef[planet.id];
    const on = worldOf(planet.id);
    const balls = [
      {
        centre: planet.vecAU,
        radius: (on ? equatorKm(on) : def.radiusKm) / AU_KM,
        pole: planetPole(planet.id, sky),
        flattening: def.flattening ?? 0,
      },
    ];
    for (const m of moons) {
      const below = m.underfoot;
      const km = below ? globeRadiusKm(world) : (m.def.seenKm ?? m.def.radiusKm) * bodyScale();
      balls.push({ centre: m.vecAU, radius: km / AU_KM });
    }
    return balls;
  }

  /** Place the moons' points, and return the ones you can see (for names and tapping). */
  function updateSatellites() {
    const perRad = pxPerRad();
    const shown = [];
    const points = [];
    const fades = [];
    moonOrbits.hideAll();
    for (const [parent, defs] of Object.entries(MOONS_OF)) {
      const planet = sky.planets.find((p) => p.id === parent);
      if (parent === nearPlanet()) {
        // The planet you're on (or the one your moon goes round): its moons are all over the
        // sky, not by it (see updateNearMoons).
        const moons = moonsOf(sky, parent);
        const ahead = arrivingNow;
        for (const m of moons) {
          m.glare = 0;
          points.push({ trueDir: m.trueDir, mag: m.mag });
          // (The one you're flying to: taken over by its globe.)
          const fade = ahead?.id === m.id.toLowerCase() ? ahead.fade : (nearFades[m.id] ?? 0);
          fades.push(m.behind || glasses ? 1 : fade);
        }
        shown.push(...moons.filter((m) => !m.behind && m.light >= 0.5 && !glasses));
        // Up above it, or above one of them: their orbits, right round you.
        if (layers.moonOrbits && !glasses && inSpace > 0)
          moonOrbits.drawNear(planet, moons, ballsNear(planet, moons), inSpace);
        continue;
      }
      // (In pixels: from wherever you are, so from nearer, as from Mars, they spread wider.)
      const reach = (MOON_REACH_KM[parent] / (planet.dist * AU_KM)) * perRad;
      const at = screenOf(planet.dir);
      const near =
        at &&
        at[0] > -reach &&
        at[1] > -reach &&
        at[0] < canvas.clientWidth + reach &&
        at[1] < canvas.clientHeight + reach;
      const k = SPLIT[parent] ?? 1;
      const from = SATELLITE_FROM * k;
      const to = SATELLITE_TO * k;
      if (glasses || reach < from || !near) {
        points.push(...defs.map(() => HIDDEN));
        fades.push(...defs.map(() => 1));
        continue;
      }
      const moons = moonsOf(sky, parent);
      const apart = moons.map((m) => smooth(from, to, m.trueDir.angleTo(planet.trueDir) * perRad));
      // Lost in the planet's glare, as through a telescope: a faint moon close by it.
      for (const m of moons) m.glare = glare(m, planet);
      // (Crossing the planet, it's drawn on the disc instead: see planets.js. Zoomed in, so
      // much more shows that fading out has to cover more magnitudes.)
      moons.forEach((m, i) => {
        points.push({ trueDir: m.trueDir, mag: m.mag + m.glare });
        fades.push(m.behind || m.inFront ? 1 : 1 - apart[i]);
      });
      // Names: once they're apart from the planet, or crossing its disc once that's big.
      const disc = smooth(from, to, shownRadius(planet) * perRad);
      // (Not while it's dark in the planet's shadow: there's nothing there to name or tap.
      // Lost in the planet's glare, or too faint to show, it's still there: its name is
      // dimmed instead, so you can find it.)
      shown.push(...moons.filter((m, i) => !m.behind && m.light >= 0.5 && (m.inFront ? disc : apart[i]) > 0.5));
      // Their orbits, once they're big enough on the screen to tell from the planet.
      if (layers.moonOrbits) {
        const pole = planetPole(parent, sky);
        const size = (m) => (m.offsetAU.length() / planet.dist) * perRad;
        moonOrbits.draw(planet, moons, pole, planetDef[parent], (m) => smooth(from, to, size(m)));
      }
    }
    // From another planet (Mercury, Venus, Mars, Jupiter), the Moon's orbit round the Earth too, as the other
    // planets' moons' are: unless up above, where the Moon's orbit in space shows it already.
    if (layers.moonOrbits && sky.far && !glasses && !(inSpace > 0)) {
      const { earth, moon } = sky;
      const state = A.GeoMoonState(A.MakeTime(new Date(clock.ms)));
      const offsetAU = moon.vecAU.clone().sub(earth.vecAU);
      const velocity = new THREE.Vector3(state.vx, state.vy, state.vz).applyMatrix4(sky.eqjToWorld);
      const m = { id: "Moon", parent: "Earth", offsetAU, velocity };
      const size = (offsetAU.length() / earth.dist) * perRad;
      moonOrbits.draw(earth, [m], planetPole("Earth", sky), EARTH_DISC, () =>
        smooth(SATELLITE_FROM, SATELLITE_TO, size)
      );
    }
    satellitePoints.points.visible = fades.some((f) => f < 1);
    if (satellitePoints.points.visible) satellitePoints.update(points, fades, 16);
    return shown;
  }

  // ---- Spacecraft ----
  /** Only worked out while they're shown, or one's chosen (its card needs it). */
  // (A declaration, not a const: a link opened at the start can ask before this line runs.)
  function craftWanted() {
    return layers.spacecraft || selection?.type === "spacecraft";
  }
  /**
   * The spacecraft as seen from `from` (J2000, AU, from the Earth's centre), in a
   * sky's frame: where each one is in the sky, how bright, and whether it's in
   * sunlight. Only the ones whose orbits are in, and known for that time.
   */
  function spacecraftIn(s, from, air) {
    if (!craftWanted()) return [];
    const sun = sunFromEarth(s.ms);
    const out = [];
    for (const def of SPACECRAFT) {
      const orbit = craftOrbits[def.id];
      if (!knownAt(orbit, s.ms)) continue;
      const seen = craftSeen(def, orbit, s.ms, from, sun);
      if (!seen || seen.km < 1) continue; // (the one you're riding)
      const trueDir = new THREE.Vector3(seen.vec.x, seen.vec.y, seen.vec.z).applyMatrix4(s.eqjToWorld).normalize();
      const dir = air > 0 ? trueDir.clone().lerp(refract(trueDir.clone()), air).normalize() : trueDir;
      out.push({ ...seen, id: def.id, name: def.name, short: def.short, def, orbit, trueDir, dir, ...altAz(dir) });
    }
    return out;
  }
  /** Where you are, for the spacecraft: on the Earth's true shape on the ground, else wherever you are. */
  function craftViewpoint(above = abovePoint()) {
    if (above) return { from: above.posAU, air: above.air };
    const km = (skyline?.ground ?? 0) / 1000 + 0.002;
    return { from: groundPosition(loc.lat, loc.lon, km, clock.ms), air: 1 };
  }
  // From far off (out by the Webb telescope, say) the ones going round the Earth
  // are all within a few pixels of it, and their names would jostle on top of it.
  // Like the planets' moons, they're only named, or picked, once you can tell
  // them apart from it: zoomed in far enough.
  const CRAFT_APART_PX = 24;
  /** Too close to the Earth, on screen, to name? (From the ground, never: it's underfoot.) */
  function againstEarth(c) {
    const earthDir = offEarth() ? sky.earth?.dir : isAloft() ? aloft.belowDir : null;
    return !!earthDir && c.dir.angleTo(earthDir) * pxPerRad() < CRAFT_APART_PX;
  }
  /**
   * From Mercury, the Moon is a star right by the Earth: like the planets' moons, it's
   * only named, or picked, once you're zoomed in far enough to tell the two apart.
   */
  const moonApart = () => !onPlanet() || sky.moon.dir.angleTo(sky.earth.dir) * pxPerRad() >= CRAFT_APART_PX;
  /** In sunlight, and not round behind the Earth (as it goes, seen from the Moon). */
  const craftShowing = (c) => c.lit > 0 && !c.behind;
  /** Place their points: hidden in the Earth's shadow, where there's nothing to see. */
  function updateCraft() {
    const shown = SPACECRAFT.map((d) => sky.spacecraft.find((c) => c.id === d.id) ?? null);
    craftPoints.points.visible = layers.spacecraft && !glasses && shown.some((c) => c && craftShowing(c));
    if (craftPoints.points.visible) craftPoints.update(shown.map((c) => (c && craftShowing(c) ? c : HIDDEN)));
  }

  // A moon's name goes on the side away from its planet, clear of the planet's own
  // (Charon is only a few pixels from Pluto, even zoomed right in).
  function awayFromPlanet(m) {
    if (m.parent === nearPlanet()) return edgeOffset(m, 8);
    const at = screenOf(m.dir);
    const from = screenOf(sky.planets.find((p) => p.id === m.parent).dir);
    if (!at || !from) return [6, -6];
    const width = m.name.length * 7 + 4; // (as labels.js reckons it)
    return [at[0] < from[0] ? -width - 6 : 6, at[1] > from[1] ? 8 : -6];
  }

  // Put a disc's label just outside its edge, however far you zoom in.
  function edgeOffset(body, least = 12) {
    const px = shownExtent(body) * pxPerRad();
    const k = Math.max(least, px * 0.75 + 6);
    return [k, -k];
  }

  function buildLabels() {
    const items = [];
    /** How much a body's name shows (fading out on the way to it: see arriving). */
    const named = (id) => (arrivingNow?.id === id ? arrivingNow.label : 1);
    // (From Phobos, Mars hides a quarter of the sky: see behindPlanetAbove.)
    const hidden = (d) => behindLand(d) || behindPlanetAbove(d);
    if (layers.planetLabels) {
      // (Over the Sun, it's the world below you, and isn't named, as a planet you're on isn't.)
      if (!sky.sun.underfoot && !hidden(sky.sun.dir))
        items.push({
          key: "sun",
          text: "Sun",
          dir: sky.sun.dir,
          cls: "body sun",
          priority: 100,
          always: true, // (never left out: moved round its point if it can be, or else drawn anyway)
          crowd: true,
          offset: edgeOffset(sky.sun),
          pick: selectSun,
        });
      // From the Moon (or Mercury): the Earth too (standing on the Moon, it's under your feet).
      if (offEarth() && !hidden(sky.earth.dir))
        items.push({
          key: "earth",
          text: "Earth",
          dir: sky.earth.dir,
          cls: "body earth",
          priority: 99,
          crowd: true, // (moved round its point to make room, or left out till you zoom in)
          opacity: named("earth"),
          offset: edgeOffset(sky.earth),
          pick: selectEarth,
        });
      if (!onMoon() && moonApart() && !hidden(sky.moon.dir)) {
        // Near the Sun (as in a solar eclipse), put the Moon's name below its disc
        // rather than on top of the Sun's.
        const [dx, dy] = edgeOffset(sky.moon);
        const nearSun = sky.moon.dir.angleTo(sky.sun.dir) < 3 * (shownRadius(sky.sun) + shownRadius(sky.moon));
        items.push({
          key: "moon",
          text: "Moon",
          dir: sky.moon.dir,
          cls: "body moon",
          priority: 99,
          crowd: true, // (moved round its point to make room, or left out till you zoom in)
          opacity: named("moon"),
          offset: nearSun ? [dx, -dy] : [dx, dy],
          pick: selectMoon,
        });
      }
      for (const p of sky.planets) {
        if (p.underfoot || (isPlanetAbove(p) ? behindLand(p.dir) : hidden(p.dir))) continue;
        items.push({
          key: p.id,
          text: p.name,
          dir: p.dir,
          cls: `body${p.mag > zoomedLimit() ? " dim" : ""}`,
          priority: 90 - p.mag,
          crowd: true, // (moved round its point to make room, or left out till you zoom in)
          opacity: named(p.id.toLowerCase()),
          // (Mars from Phobos, a quarter of the sky: named in its middle, not off by its edge.)
          offset: isPlanetAbove(p) ? [8, -8] : edgeOffset(p, 8),
          pick: () => selectPlanet(p),
        });
      }
      for (const m of satellitesShown) {
        if (behindLand(m.dir)) continue; // (behind Mars, it isn't shown: crossing it, it's named)
        items.push({
          key: m.id,
          text: m.name,
          dir: m.dir,
          cls: `body small${m.mag + m.glare > zoomedLimit() ? " dim" : ""}`,
          priority: 80 - m.mag,
          offset: awayFromPlanet(m),
          pick: () => selectSatellite(m),
        });
      }
    }
    // The spacecraft, while they're in sunlight (in the Earth's shadow there's nothing to see).
    if (layers.planetLabels && layers.spacecraft)
      for (const c of sky.spacecraft) {
        if (c.lit < 0.5 || c.behind || hidden(c.dir) || againstEarth(c)) continue;
        items.push({
          key: `craft-${c.id}`,
          text: c.short,
          dir: c.dir,
          cls: `body small${c.mag > zoomedLimit() ? " dim" : ""}`,
          priority: 85 - c.mag,
          offset: [8, -8],
          pick: () => selectCraft(c.def),
        });
      }
    const zoomBoost = Math.max(0, Math.log2(70 / view.state.fov)) * 1.2;
    // (Hidden by Venus's clouds: only the Sun's, the planets' and the Earth's stay, to find them by.)
    const veiled = cloudVeil > 0.5;
    if (layers.starNames && !veiled) {
      const limit = Math.min(zoomedLimit(), 2.2 + zoomBoost);
      for (const s of catalog.named) {
        if (s.mag > limit) break;
        const d = s.position(sky).dir;
        if (hidden(d)) continue;
        const pick = () => selectStar(s);
        items.push({ key: `s${s.hip}`, text: s.proper, dir: d, cls: "star", priority: 50 - s.mag, pick });
      }
    }
    if (layers.deepSky && layers.deepSkyNames && !veiled) {
      const perRad = pxPerRad();
      for (const { o, dir, q } of deepSkyShown()) {
        // Ones known only by a number ("M36") only once zoomed in, unless they stand out.
        if (/^(M|NGC |IC |Collinder )\d/.test(o.name) && q < 3 && view.state.fov > 45) continue;
        // Below the middle of it, clear of its glow (or of the star at the heart of a cluster).
        const below = Math.min(60, Math.max(8, (o.major / 120) * D2R * perRad * 0.6));
        items.push({
          key: `d${o.id}`,
          text: o.name,
          dir,
          cls: "deepsky",
          priority: Math.min(48, 36 + 4 * Math.log10(q)),
          offset: [-o.name.length * 3, below + 4],
          pick: () => selectDeepSky(o),
        });
      }
    }
    if (layers.constellationNames && !veiled) {
      for (const c of catalog.constellationLabels) {
        const d = refract(eqVector(c.ra, c.dec, tmp).applyMatrix4(sky.eqjToWorld).normalize()).clone();
        if (hidden(d)) continue;
        items.push({
          key: c.key,
          text: c.name,
          dir: d,
          cls: "constellation",
          priority: 20,
          offset: [-c.name.length * 4, -6],
          pick: () => selectConstellation(c.constellation),
        });
      }
    }
    {
      for (const p of shownFeatures()) {
        p.dir ??= dirFromAltAz(p.alt, p.az);
        // Risen up, it has sunk with the land (see sinkLand).
        const dir = isAloft() ? dirFromAltAz(sinkAngle(p.alt, aloft.km, typicalDistance(skyline)), p.az) : p.dir;
        const chosen = selection?.type === "feature" && selection.feature === p;
        items.push({
          key: `f${p.id}`,
          text: p.name,
          dir,
          cls: `feature ${p.group} ${p.kind}${chosen ? " selected" : ""}`,
          priority: chosen ? 1000 : featurePriority(p),
          always: chosen,
          offset: [-p.name.length * 3, -16],
          pick: () => selectFeature(p),
        });
      }
    }
    if (layers.compass && onGround > 0.5) {
      for (const c of COMPASS) items.push({ ...c, priority: 200, always: true, offset: [-5, -14] });
    }
    // Up above the world: where you came from, carried round as it turns.
    if (isAloft() && globe().mesh.visible && layers.spot && !aloft.voyage) {
      const spot = yourSpot();
      if (spot)
        items.push({
          key: "you",
          text: here().name,
          dir: spot,
          cls: "you",
          priority: 300,
          always: true,
          offset: [-6, 0],
        });
    }
    // From the Moon: your place back home, on the Earth (once it's big enough on screen to point at).
    if (onMoon() && layers.spot && shownRadius(sky.earth) * pxPerRad() > 12) {
      const home = homeOnEarth();
      if (home && !hidden(home))
        items.push({
          key: "home",
          text: loc.name,
          dir: home,
          cls: "you",
          priority: 300,
          always: true,
          offset: [-6, 0],
        });
    }
    // The orbits' names, along them, in their own colours.
    if (inSpace > 0.5) {
      for (const o of orbits.names()) {
        const d = o.dir.clone().applyMatrix4(sky.eqjToWorld);
        if (hidden(d)) continue;
        items.push({ key: o.key, text: o.text, dir: d, cls: o.cls, priority: 27, offset: [6, -8] });
      }
    }
    // Where the Earth will be on the first of each month, along its orbit.
    for (const m of monthMarks) {
      const d = m.dir.clone().applyMatrix4(sky.eqjToWorld);
      if (m.hidden || hidden(d)) continue;
      items.push({ key: m.key, text: m.text, dir: d, cls: "month", priority: 28, offset: [-3, 0] });
    }
    if (layers.sunPath && onGround > 0.5 && !offEarth()) {
      for (const h of sunHours) {
        if (hidden(h.dir)) continue;
        items.push({
          key: `h${h.ms}`,
          text: `· ${formatTime(h.ms, loc)}`,
          dir: h.dir,
          cls: "hour",
          priority: 30,
          offset: [-3, 0],
        });
      }
    }
    if (layers.sunPath && onGround > 0.5 && offEarth()) {
      for (const m of dayMarks) {
        if (hidden(m.dir)) continue;
        const text = `· ${formatDateFrom(m.ms, loc, clock.ms)}`;
        items.push({ key: `d${m.ms}`, text, dir: m.dir, cls: "hour", priority: 30, offset: [-3, 0] });
      }
    }
    if (layers.seasonPaths && onGround > 0.5 && !offEarth()) {
      for (const s of overlays.seasonLabelDirs(loc.lat)) {
        if (hidden(s.dir)) continue;
        items.push({ key: s.key, text: s.text, dir: s.dir, cls: "path", priority: 25, offset: [6, -10] });
      }
    }
    const sd = selectionDir();
    // (A chosen mountain's name is highlighted instead of ringed. The Earth's only ringed from
    // Mercury, where it's a point like the planets; and never the world below you.)
    const ringed = (t) => !["constellation", "feature", "earth"].includes(t) || (t === "earth" && onPlanet());
    if (sd && ringed(selection.type) && !isWorldBelow(selection)) {
      const angR =
        selection.type === "moon"
          ? shownRadius(sky.moon)
          : selection.type === "earth"
            ? shownRadius(sky.earth)
            : selection.type === "sun"
              ? shownRadius(sky.sun)
              : selection.type === "planet"
                ? shownExtent(sky.planets.find((p) => p.id === selection.id))
                : // (Charon from Pluto: a globe nearly 4° across, like a planet.)
                  selection.type === "satellite" && globeInSky(selection.id.toLowerCase())
                  ? shownRadius(moonsOf(sky, selection.parent).find((m) => m.id === selection.id))
                  : 0;
      const px = angR * pxPerRad();
      if (px < 14)
        items.push({
          key: "sel",
          text: "",
          dir: sd,
          cls: "selected-ring",
          priority: 1000,
          always: true,
          noCollide: true,
          offset: [0, 7],
          width: 0,
        });
    }
    // Dark text where the sky behind a label is bright, light text where it's dark.
    for (const it of items) if (it.cls !== "selected-ring" && litBehind(it.dir)) it.cls += " lit";
    return items;
  }

  // ---- How bright the sky is behind labels ----
  // At dusk the glow over the sunset is far brighter than the sky overall, so each
  // label looks at the sky right behind it, sampled a few times a second on a
  // coarse grid (overhead, the top row stands in).
  const GLOW_ALTS = [1, 5, 12, 25, 45, 70];
  const GLOW_AZ = 24;
  const glow = new Float32Array(GLOW_AZ * GLOW_ALTS.length);
  let glowAt = -Infinity;
  function updateGlow(now, atm, lights, ambient) {
    if (now - glowAt < 300) return;
    glowAt = now;
    for (let j = 0; j < GLOW_ALTS.length; j++) {
      for (let i = 0; i < GLOW_AZ; i++) {
        dirFromAltAz(GLOW_ALTS[j], (i * 360) / GLOW_AZ, tmp);
        glow[j * GLOW_AZ + i] = luminance(skyRadiance(atm, tmp, lights, 8, 4, ambient));
      }
    }
  }
  function litBehind(dir) {
    const { alt, az } = altAz(dir);
    // Below the skyline it's the land behind the label (or the dark seen through it).
    if (alt < skylineAlt(az) - 0.3) return false;
    // Brightness on screen, before tone mapping: a mid-tone sky and up wants dark text.
    return skyBehind(alt, az) * exposure > 0.22;
  }
  /** The sky's luminance (cd/m²) at altitude `alt` and azimuth `az` (degrees), from the grid. */
  function skyBehind(alt, az) {
    const a = Math.min(GLOW_ALTS[GLOW_ALTS.length - 1] - 1e-6, Math.max(GLOW_ALTS[0], alt));
    let j = 0;
    while (a > GLOW_ALTS[j + 1]) j++;
    const fy = (a - GLOW_ALTS[j]) / (GLOW_ALTS[j + 1] - GLOW_ALTS[j]);
    const x = (az / 360) * GLOW_AZ;
    const i = Math.floor(x) % GLOW_AZ;
    const i2 = (i + 1) % GLOW_AZ;
    const fx = x - Math.floor(x);
    const row = (r) => glow[r * GLOW_AZ + i] * (1 - fx) + glow[r * GLOW_AZ + i2] * fx;
    return row(j) * (1 - fy) + row(j + 1) * fy;
  }

  // ---- Clusters, nebulae and galaxies: which you can see, and how easily ----
  /**
   * How easily you'd see it (see seeing() in deepsky.js: 1 is only just) towards `dir`,
   * against the sky behind it, zoomed in by `gain` magnitudes. Seen through the earth,
   * against the dark there, as if from above the air (like the stars).
   */
  function seenNow(o, dir, gain) {
    const { alt, az } = altAz(dir);
    const through = !isAloft() && !layers.ground && alt < skylineAlt(az);
    const L = through ? DARK_SKY : skyBehind(alt, az);
    const trans = 10 ** (-0.4 * shared.uExtK.value * (through ? 1 : airmass(alt)));
    return seeing(o, L, { trans, gain });
  }
  /**
   * For the info panel: how easily you'd see it now from where you stand, by eye and with
   * binoculars. Null if it's out of sight (below the skyline, even with the ground see-through),
   * or you're up above the Earth: the card talks about the sky from the ground (see
   * skyFromGround), and the sky's brightness here is only known for where you are.
   */
  function deepSkyNow(o) {
    // (On the Moon or Mercury by day, the sky's black but your eyes are full of the sunlit ground.)
    if (isAloft() || (airless() && sky.sun.alt > 0)) return null;
    const dir = o.position(sky).dir;
    const { alt, az } = altAz(dir);
    if (behindLand(dir, 0) || alt < skylineAlt(az)) return null;
    return { eye: seenNow(o, dir, 0), binoculars: seenNow(o, dir, BINOCULARS) };
  }
  /** The ones you can see right now, as drawn (zoomed in or not): [{ o, dir, q }], worked out once a frame. */
  let deepSkyCache = null;
  function deepSkyShown() {
    const gain = shared.uBoost.value;
    if (deepSkyCache?.sky === sky && deepSkyCache.gain === gain) return deepSkyCache.list;
    const list = [];
    for (const o of catalog.deepSky) {
      if (o.mag == null) continue;
      const dir = o.position(sky).dir;
      if (behindLand(dir) || behindPlanetAbove(dir)) continue;
      const q = seenNow(o, dir, gain);
      if (q >= 1) list.push({ o, dir, q });
    }
    deepSkyCache = { sky, gain, list };
    return list;
  }

  // ---- Resize ----
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    labels.resize(w, h);
    shared.uPixelRatio.value = renderer.getPixelRatio();
  }
  window.addEventListener("resize", resize);
  resize();

  // Handy from the browser console, e.g. planetarium.clock.set(Date.parse("2027-08-02T10:00Z"))
  window.planetarium = {
    clock,
    view,
    scene,
    setLocation: (l) => setLocation(l, true),
    getSky: () => sky,
    getSkyline: () => skyline,
    getAloft: () => aloft,
    goToEclipse: (body, ms, place) => goToEclipse(body, ms, place),
    goToWorld: (to) => goToWorld(to),
    where: () => ({ world, loc, worldSpot, aloft: isAloft(), km: aloft.km, stage: aloft.voyage?.stage ?? null }),
  };

  // ---- The land falling away as you rise ----
  // From h km higher, land d km away sinks from angle a to atan(tan a − h/d). The
  // whole skyline sinks together, as if it were all at the skyline's typical
  // distance, so it keeps its shape as it drops (the real near ridges would drop
  // faster than the far mountains beside them, tearing the skyline into walls).
  // With no hills, the land meets the sky about 5 km away (the horizon, standing).
  // Rising over it, though, its edge is the world's own: the horizon of the ball below
  // you (see belowRadius), where its globe's edge is, so the two meet as one fades
  // into the other. (Over the flat ground of Io, sinking as hills do, it would hang
  // level for a while, half faded, with Jupiter showing through it.)
  const FLAT_KM = 5;
  const sunk = new Float32Array(SKYLINE_SAMPLES);
  let landSunk = false;
  let landDistance = { profile: undefined, km: FLAT_KM };
  /** The skyline's typical distance (km): its median, within reason. */
  function typicalDistance(p) {
    if (landDistance.profile !== p) {
      const d = p ? Array.from(p.distance).filter((x) => x > 0) : [];
      d.sort((a, b) => a - b);
      landDistance = { profile: p, km: d.length ? Math.min(30, Math.max(3, d[d.length >> 1])) : FLAT_KM };
    }
    return landDistance.km;
  }
  /** The land's angle (degrees) seen from `km` higher than standing. */
  const sinkAngle = (deg, km, d) => Math.atan(Math.tan(deg * D2R) - km / d) * R2D;
  let sunkFor = { km: NaN, p: null };
  function sinkLand(km) {
    const p = skylineFade > 0.5 ? skyline : null;
    // (Only when something's changed: it uploads the whole skyline again. Flying,
    // the skyline itself changes every frame.)
    if (landSunk && !flight && km === sunkFor.km && p === sunkFor.p) return;
    sunkFor = { km, p };
    const d = typicalDistance(p);
    let top = -90;
    const dip = -(90 - Math.max(0, aloft.belowRadius) * R2D);
    for (let j = 0; j < SKYLINE_SAMPLES; j++) {
      sunk[j] = p ? sinkAngle(p.altitude[j], km, d) : dip;
      top = Math.max(top, sunk[j]);
    }
    ground.setSkylineAltitudes(sunk, Math.max(top, 0));
    landSunk = true;
  }

  // ---- Frame loop ----
  const ZENITH = new THREE.Vector3(0, 1, 0);
  const GROUND_ALBEDO = 0.11; // as drawn in bodies.js
  /**
   * How much light the ground you're on sends back, for the eye: at least the Earth's, as
   * drawn, but on Io, with its pale sulphur, five times as much, which would glare white.
   */
  const groundAlbedo = () => {
    const rock = WORLDS[world].rock;
    return rock ? Math.max(GROUND_ALBEDO, 0.2126 * rock[0] + 0.7152 * rock[1] + 0.0722 * rock[2]) : GROUND_ALBEDO;
  };
  let last = performance.now();
  let firstFrame = true;
  let lastNight = -1;
  let lastAverage = 0;
  const smooth = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  // ---- Light through the air ----
  const AIR_TOP_KM = 100; // (all but a millionth of the air is below this)
  const SPACE_GLOW = 0.35; // the share of the night sky's glow that isn't the air's own (see frame)
  const LEVEL = new THREE.Vector3(1, 0, 0);
  /**
   * The share of light (RGB) the air lets through from a direction. On the ground, or
   * low enough to still be in the air, that's the atmosphere's own model. Up above
   * it, light only passes through any air if its path skims the Earth's edge: then
   * it's dimmed as if seen level from the path's lowest point, twice (in, and out
   * again). So the Sun reddens as it sets behind the Earth, as from the space station.
   */
  function throughAir(atm, dir) {
    if (airless()) return [1, 1, 1];
    if (clouds()) return throughClouds(atm, dir);
    if (!isAloft() || aloft.km < 90) return transmittance(atm, dir);
    const cos = dir.dot(aloft.belowDir);
    if (cos <= 0) return [1, 1, 1]; // heading away from the Earth: no air ahead
    const r = EARTH_RADIUS_KM + aloft.km;
    const lowest = r * Math.sqrt(1 - cos * cos) - EARTH_RADIUS_KM;
    if (lowest >= AIR_TOP_KM) return [1, 1, 1];
    // (Lower than the ground, the Earth itself hides it.)
    const t = transmittance({ ...atm, observerHeight: Math.max(lowest, 0) }, LEVEL);
    return t.map((c) => c * c);
  }

  /**
   * On Venus: the thin air above its clouds, as throughAir (from their top, if you're
   * in or under them), and then the clouds themselves (and the thick air below),
   * through which almost nothing gets straight through (see cloudAbove).
   */
  function throughClouds(atm, dir) {
    if (!layers.atmosphere) return [1, 1, 1];
    const km = isAloft() ? aloft.km : 0;
    const top = clouds().top;
    const t =
      km - top < atm.height ? transmittance({ ...atm, observerHeight: Math.max(km - top, 0.01) }, dir) : [1, 1, 1];
    const depth = clouds().above(km);
    if (depth <= 0) return t;
    // (Titan's haze soaks up blue light more than red: see titanair.js.)
    const colours = clouds().colours ?? [1, 1, 1];
    return t.map((c, i) => c * Math.exp((-depth * colours[i]) / Math.max(dir.y, 0.03)));
  }
  /** How high the Sun is (degrees) over the place below you (or where you stand). */
  const sunUpBelow = () => {
    if (!isAloft()) return sky.sun.alt;
    const c = WORLDS[world].centre(clock.ms);
    const s = A.GeoVector(Body.Sun, A.MakeTime(new Date(clock.ms)), true);
    const toSun = toVector3({ x: s.x - c.x, y: s.y - c.y, z: s.z - c.z }).normalize();
    return Math.asin(Math.max(-1, Math.min(1, toSun.dot(aloft.dir)))) * R2D;
  };

  /** Whether the Earth's air bends the light you see: on or over the Earth, with its air shown. */
  const refracting = () => layers.atmosphere && layers.refraction && world === "earth";

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    clock.update(dt);
    updateLocationTween(dt);
    view.update(dt);
    projection.update(view.state.fov, camera.aspect);

    updateAloft(dt);
    updateVoyage(dt);
    updateRide(dt);
    turnWithWorld();
    setRefraction(refracting());
    sky = moonsOverSun(computeSky(clock.ms, loc, abovePoint()));
    const viewpoint = craftViewpoint();
    sky.spacecraft = spacecraftIn(sky, viewpoint.from, viewpoint.air);
    if (lookWhenThere) {
      lookWhenThere = false;
      lookAtSelection();
    }
    followSun();
    updateDrive();
    // Rising, you look out through less and less air: from about 100 km up, none.
    const km = isAloft() ? aloft.km : 0;
    const air = Math.exp(-km / 8);
    // (Over Venus, its air above the clouds is gone some 50 km over their top; over Jupiter, 150.)
    const deck = clouds();
    const skyFade = deck
      ? 1 - smooth(deck.top + deck.airTop[0], deck.top + deck.airTop[1], km)
      : 1 - smooth(60, 120, km);
    // The night sky's own faint glow: about two thirds of it is the air itself glowing
    // (airglow), which goes with the air; the rest, zodiacal light (sunlight off the dust
    // between the planets) and the light of countless faint stars, is there in space too.
    const glow = (airLeft) => ATMOSPHERES.earth.nightGlow.map((g) => g * (SPACE_GLOW + (1 - SPACE_GLOW) * airLeft));
    // Light pollution lights the air near the ground: rising, you soon leave most of it below.
    updateCityGlow(dt);
    const city = cityGlow ? { table: cityGlow, strength: cityFade * Math.exp(-km / 2) } : null;
    if (city) atmosphere.setCityGlow(city.table);
    // In and under Venus's or Jupiter's clouds: how much sunlight comes straight through
    // (none, soon), and the fog or overcast all round (see clouds.js, jupiterair.js).
    const venus = deck && layers.atmosphere ? deck.light(km) : null;
    // (The Earth's air, or Mars's thin, dusty air: see atmosphere.js.)
    const ownAir = ATMOSPHERES[world] ?? ATMOSPHERES.earth;
    const direct = venus ? Math.exp(-venus.depth) : 1;
    const atm = venus
      ? {
          ...ownAir,
          observerHeight: Math.min(Math.max(km - deck.top, 0.01), ownAir.height),
          // (Down low, the hot air's own glow, at night: see hotGlow in clouds.js. Deep in
          // Jupiter, it's all there is.)
          nightGlow: glow(skyFade).map((g, i) => g * direct + 0.7 * venus.glowTint[i] * venus.glow),
          overcast: venus.tint.map(
            (c) =>
              (c * venus.share * deck.sunShare(sunUpBelow()) * sky.sun.illuminance * sky.sun.visibleFraction) / Math.PI
          ),
          overcastShape: venus.shape,
        }
      : !layers.atmosphere || airless()
        ? { ...NONE, nightGlow: glow(0) }
        : km > 0
          ? {
              ...ownAir,
              observerHeight: Math.min(Math.max(km, 0.01), 90),
              nightGlow: glow(skyFade),
              cityGlow: city,
            }
          : { ...ownAir, cityGlow: city };
    atmosphere.setParams(atm);
    // (Refraction as the Earth's air bends light, fading as you rise, just as the planets and
    // moons are lifted on the CPU, by refract and computeSky's `air`.)
    shared.uRefract.value = refracting() ? air : 0;
    // (Over Venus, its thin upper air, and then its clouds: 1.086 magnitudes for each 1 of depth.)
    shared.uExtK.value = venus
      ? atm.extinctionK * Math.min(1, Math.exp(-(km - deck.top) / 5)) + 1.086 * Math.min(venus.depth, 100)
      : atm.extinctionK * air;

    // During an eclipse only the uncovered part of the Sun lights the sky. Even in
    // totality some light reaches us from beyond the Moon's shadow, so keep a little.
    const eclipse = sky.sun.visibleFraction < 1 ? Math.max(sky.sun.visibleFraction, 1e-5) : 1;
    const sunE = sky.sun.illuminance * eclipse;
    // Skylight illuminance for the multiple-scattering term (from last frame's sky).
    const ambient = layers.atmosphere ? Math.PI * lastAverage : 0;
    // (Standing on the Moon, it's no light in the sky: the Earth lights the night instead.
    // From Mercury, it's a faint star.)
    const moonE = offEarth() ? 0 : sky.moon.illuminance;
    const earthshine = onMoon() ? earthshineLux(earthFrom(youFromEarth(), clock.ms)) : 0;
    // (On Phobos or Deimos, Mars lights the ground as the Earth does the Moon's, but far more:
    // a full Mars overhead on Phobos, as much as a dull day at home. On Io, Jupiter.)
    const planetUp = planetAbove(world) ? sky.planets.find(isPlanetAbove) : null;
    const planetshine = planetUp
      ? planetshineLux(planetAbove(world), planetFrom(planetAbove(world), youFromEarth(), clock.ms))
      : 0;
    atmosphere.render(sky.sun.trueDir, sunE * skyFade * direct, sky.moon.trueDir, moonE * skyFade, ambient);

    // Eye adaptation from the average sky brightness.
    const lights = [
      { dir: sky.sun.trueDir, e: sunE * skyFade * direct },
      { dir: sky.moon.trueDir, e: moonE * skyFade },
    ];
    const { average, zenith, peak } = averageSkyLuminance(atm, lights, ambient);
    lastAverage = average;

    // Seen through the earth, the Sun and Moon are drawn as if from above the air.
    const throughEarth = (b) => !isAloft() && !layers.ground && b.alt < skylineAlt(b.az) - 0.3;
    const sunThrough = throughEarth(sky.sun);
    const moonThrough = throughEarth(sky.moon);
    const tSun = throughAir(atm, sunThrough ? ZENITH : sky.sun.trueDir);
    const tMoon = throughAir(atm, moonThrough ? ZENITH : sky.moon.trueDir);
    const tPlanet = planetUp && clouds() ? throughAir(atm, planetUp.trueDir) : null;
    const mean = (t) => (t[0] + t[1] + t[2]) / 3;
    // Direct light only reaches the ground once the Sun or Moon is over the hills.
    const overHills = (b) => smooth(-0.3, 0.3, b.alt - skylineAlt(b.az));
    // (With no air, only the part of the Sun that's risen lights the ground: from Mercury
    // its disc is so big, and rises so slowly, that it hangs half-up for days.)
    const sunUp = (b) =>
      airless() ? risenSun(b.alt - skylineAlt(b.az), b.angularRadius / D2R) : Math.max(0, b.trueDir.y) * overHills(b);
    const groundLight = (e) =>
      Math.PI * average +
      e * sunUp(sky.sun) * mean(tSun) +
      moonE * Math.max(0, sky.moon.trueDir.y) * mean(tMoon) * overHills(sky.moon) +
      (onMoon() ? earthshine * Math.max(0, sky.earth.trueDir.y) : 0) +
      // (However much of it is up: at Phobos's poles, half of it, though its middle's on the horizon.)
      // (Under Titan's haze, its light is dimmed on the way down, as the Sun's is.)
      (planetUp
        ? planetshine * risenSun(planetUp.alt, planetUp.angularRadius * R2D) * (clouds() ? mean(tPlanet) : 1)
        : 0);
    const groundE = groundLight(sunE);
    // Eye adaptation, worked out fresh every frame (no lag, so changing the time
    // never makes the sky dip and then brighten back). Adapting to the average
    // plus a share of the brightest part keeps brightness falling steadily
    // through sunset, rather than switching between the two.
    const adaptTo = (avg, pk) => avg + 0.25 * pk;
    let adapt = adaptTo(average, peak);
    // With no atmosphere the sky is black, so the eye adapts to the sunlit ground
    // instead, which would otherwise glare white. It shows a mid grey, as on the Moon.
    // (Only standing on it, or nearly: from high up it's the world in view that sets the eye,
    // below. It lets go gradually as you rise, so the sky doesn't flash white when it does:
    // see the end. And zoomed in, as through a telescope, only the ground in the
    // eyepiece counts: on Jupiter in the black sky, the eye adapts to Jupiter.)
    let groundAdapt = 0;
    const lowest = view.state.alt - view.state.fov / 2; // (the bottom edge of the view)
    const groundShare = (skylineAlt(view.state.az) - lowest) / view.state.fov;
    const groundHold = 1 - smooth(2, 40, km);
    if ((!layers.atmosphere || airless()) && layers.ground && groundHold > 0) {
      groundAdapt = 3 * ((groundAlbedo() * groundE) / Math.PI) * groundGlare(view.state.fov, groundShare);
    }
    // Up high, the eye adapts to the sunlit Earth as much of it as fills the view
    // (look away from it into the black, and the stars come out).
    updateGlobes(sunE, skyFade);
    let earthLight = 0; // (how bright the Earth in view is, for the eye)
    const look = dirFromAltAz(view.state.alt, view.state.az);
    const half = (view.state.fov / 2) * D2R;
    // (Out to the corners of the screen: a sunlit Earth glaring in a corner counts too.)
    const corner = Math.min(
      89 * D2R,
      Math.atan(Math.hypot(Math.tan(Math.min(half, 1.5)), Math.tan(Math.min(projection.halfFovX() * D2R, 1.5))))
    );
    /** How much a sunlit globe `rho` (radians) in radius, its centre in direction `dir`, sets the eye (0…1). */
    const inView = (rho, dir, sunlit = true) => {
      const overlap = Math.min(1, Math.max(0, (rho + corner - look.angleTo(dir)) / (2 * Math.min(rho, corner))));
      const fills = overlap * Math.min(1, (rho / half) ** 2);
      // (Only once it's a good part of the view: far off, a small bright globe is lit for
      // the eye on its own, as a planet is, rather than darkening the whole sky.)
      const sizeable = smooth(0.02, 0.1, rho / half);
      // (How much of it you can see is sunlit: see litPartInView.)
      const sunAway = Math.acos(Math.max(-1, Math.min(1, -sky.sun.trueDir.dot(dir))));
      return (0.85 * Math.sqrt(overlap) * sizeable + 0.15 * fills) * (sunlit ? litPartInView(rho, sunAway) : 1);
    };
    if (isAloft()) {
      // A bright Earth anywhere in view sets the eye (like the daytime sky does), more
      // so the more of the view it fills.
      // (The Moon's darker than the Earth: its rock sends back about a tenth of the light.
      // Close by, the eye adapts to the ground in the middle of the view, as a camera
      // would, so the Sahara isn't a glare, with a little held back so the sea stays dark.)
      // (Further out, the whole Earth's in view: a quarter, as from the Moon.)
      const far = WORLDS[world].albedo;
      const ground = offEarth() ? null : earth.albedoInView();
      const near = ground == null ? far : 0.03 + 1.4 * ground;
      const albedo = offEarth() ? far : near + (far - near) * smooth(2000, 20000, km);
      // (Over Venus, its clouds' top, once you're out of them.)
      earthLight =
        world === "sun"
          ? SUN_FACE * inView(aloft.belowRadius, aloft.belowDir, false)
          : smooth(1, 40, km) *
            overClouds(km) *
            ((albedo * sunE) / Math.PI) *
            inView(aloft.belowRadius, aloft.belowDir);
      // On the way to another world, before you change over to it, the one ahead too,
      // just as it will once you have (so the eye doesn't jump when you do), and from
      // the moment you set off (so it doesn't jump as the climb turns into the glide).
      const v = aloft.voyage;
      const ahead = v && v.stage !== "land" && v.to !== world ? v.to : null;
      if (ahead) {
        const c = WORLDS[ahead].centre(clock.ms);
        const you = youFromEarth();
        const dist = Math.hypot(c.x - you.x, c.y - you.y, c.z - you.z) * AU_KM;
        const rho = Math.asin(Math.min(1, globeRadiusKm(ahead) / dist));
        earthLight +=
          ahead === "sun"
            ? SUN_FACE * inView(rho, towardsWorld(ahead), false)
            : ((WORLDS[ahead].albedo * sunE) / Math.PI) * inView(rho, towardsWorld(ahead));
      }
    }
    // From Phobos or Deimos, Mars hangs huge in the sky, and sets the eye as the world below
    // you does from up above it (and Jupiter, from Io). (In full sunlight, even with the Sun
    // behind it from here. Only while any of it's up: with the ground turned off, too.)
    const planetSeen = planetUp && (isAloft() || planetUp.alt + planetUp.angularRadius * R2D > 0);
    if (planetSeen && !behindLand(planetUp.dir, planetUp.angularRadius * R2D))
      earthLight +=
        ((WORLDS[planetAbove(world)].albedo * sky.sun.illuminance) / Math.PI) *
        inView(planetUp.angularRadius, planetUp.trueDir);
    adapt += earthLight;
    // (Letting go of the ground evenly in brightness, a ratio at a time, as the eye does.)
    if (groundAdapt > adapt) adapt = (groundAdapt + 0.5) ** groundHold * (adapt + 0.5) ** (1 - groundHold) - 0.5;
    // The constant stops the eye "turning up the gain" too far on dark nights; without
    // it, faint moonlight scattered near the horizon shows as a grey glowing band.
    exposure = 0.7 / (adapt + 0.5);
    // A solar eclipse you can see: offer the glasses. Once on, they stay on until you take them off.
    // (Not for Saturn's rings dimming it: nothing's taking a bite out of its disc. See moonsOverSun.)
    const uncovered = sky.sun.visibleFraction / (sky.sun.behindRings?.through ?? 1);
    const eclipseUp = uncovered < 1 - ECLIPSE_SEEN && sky.sun.alt > -1 && !sunThrough;
    const offerGlasses = eclipseUp || glasses;
    if (glassesBtn.hidden === offerGlasses) glassesBtn.hidden = !offerGlasses;
    // In totality the glasses show nothing at all: it's the one time to take them off.
    const glassesText = !glasses
      ? "Eclipse glasses"
      : uncovered < 1e-4
        ? "Totality! Take them off"
        : "Take glasses off";
    if (glassesLabel.textContent !== glassesText) glassesLabel.textContent = glassesText;
    // Through the glasses the eye adapts to the Sun's disc itself; everything else is black.
    // (Floored, so a Sun that has set can't send it soaring.)
    if (glasses) exposure = 1.5 / (SUN_LUMINANCE * Math.max(mean(tSun), 1e-3));
    shared.uExposure.value = exposure;
    shared.uScotopic.value = 0.6 * (1 - smooth(0.005, 1, average + earthLight));
    // Labels and figures recede in daylight, like a printed overlay on a bright sky.
    const night = 1 - smooth(0.3, 300, average);
    cloudVeil = venus ? venus.fog : 0;
    if (Math.abs(night - lastNight) > 0.01 || Math.abs(cloudVeil - lastVeil) > 0.01) {
      lastNight = night;
      lastVeil = cloudVeil;
      const ghost = 1 - 0.8 * cloudVeil;
      overlays.layers.constellations.material.uniforms.uOpacity.value = (0.14 + 0.24 * night) * ghost;
      for (const key of SKY_LINES) setFade(overlays.layers[key], layers[key] ? ghost : 0);
    }
    globalLimit = limitingMag(zenith);
    // Stars, planets and moons alike (see the points' shader).
    shared.uBoost.value = telescopeGain(view.state.fov);
    deepSky.update(pxPerRad());
    updateGlow(now, atm, lights, ambient);

    updateSkyline(dt);
    // Light reaching the water for its glitter: through the air, and over the hills.
    const lightOn = (b, e, t) => ({ dir: b.trueDir, light: t.map((c) => c * e * overHills(b)) });
    // Rising, the hills, lakes and sea fall away below you, and once they're far
    // below, the land fades into the Earth beneath (and the other way coming down).
    const fall = landFall(world, km);
    ground.mesh.visible = fall < 1;
    shared.uSunk.value = isAloft() && fall < 1 ? 1 : 0;
    if (isAloft() && fall < 1) sinkLand(km);
    else if (landSunk && !isAloft()) {
      landSunk = false;
      ground.setSkyline(flight ? null : skyline); // back on the ground: the land as it is
    }
    const eyeKm = Math.max(GROUND_KM, ((skyline?.ground ?? 0) + 2) / 1000);
    const rise = isAloft() ? eyeKm / (eyeKm + km) : 1;
    ground.update(groundE, skylineFade, lightOn(sky.sun, sunE, tSun), lightOn(sky.moon, moonE, tMoon), {
      fall,
      floor: isAloft() ? -Math.PI / 2 : 0,
      rise,
      airless: airless(),
      rock: WORLDS[world].rock ?? null,
      // (Under Venus's clouds, lit by orange light, and lost in the haze a few km off. The
      // shader reckons the haze from eye height on the ground: higher up, it's as much
      // thicker as you are higher, so from tens of km up it's all haze.)
      tint: venus ? venus.tint : [1, 1, 1],
      hazeKm: venus ? 4 * rise : 0,
      // (The hot ground's own glow, which is there with the Atmosphere layer off too.)
      emit: deck ? (({ glow, glowTint }) => glowTint.map((c) => c * glow))(deck.light(0)) : [0, 0, 0],
    });
    // Up above, nothing is hidden by the land: the Earth itself hides what's behind it
    // (and the sky below the level shows the air's glow, not the dark of see-through ground).
    shared.uSeeThrough.value = layers.ground || isAloft() ? 0 : 1;

    // (With no air, its glare is only from the part of it that's up: it fades as it sets. As
    // drawn, so an enlarged Sun keeps its glow while it shows; the ground's lit by the real one.)
    const sunShows = airless() ? risenPart(sky.sun.alt - skylineAlt(sky.sun.az), shownRadius(sky.sun) / D2R) : 1;
    sun.update(sky.sun, tSun, exposure, camera, eclipse * sunShows, bodyScale(), sunThrough, glasses, isAloft());
    // (Over it, or flying there, it's its globe: see updateGlobes. Far out, a point in its glare again.)
    if (sunGlobe.mesh.visible && sky.sun.angularRadius * pxPerRad() > 4) sun.mesh.visible = false;
    // (On the way to it, as big as it's shown: see arriving.)
    const moonScale = arrivingNow?.id === "moon" ? arrivingNow.shown / sky.moon.angularRadius : bodyScale();
    moon.update(sky.moon, sky, tMoon, exposure, camera, moonScale, moonThrough, isAloft(), offEarth() ? 0 : skyFade);
    // On it, or over it (where it's drawn as the globe below you). From Mercury, it's a
    // point of light by the Earth (see farPoints).
    if (offEarth()) moon.mesh.visible = moon.glow.visible = false;
    // (The world you're flying to: its globe takes over from its point, not its disc.)
    const ahead = arrivingNow;
    const isAhead = (p) => ahead?.id === p.id.toLowerCase();
    const discs = planetDiscs.update(sky.planets, sky, {
      scale: bodyScale(),
      pxPerRad: pxPerRad(),
      exposure,
      light: (p) => {
        if (isAhead(p) || isPlanetAbove(p)) return { shown: false };
        const through = throughEarth(p);
        return {
          shown: through || isAloft() || p.alt > -3,
          transmit: throughAir(atm, through ? ZENITH : p.trueDir),
          // Its moons' shadows on it, and the moons crossing in front of it.
          casters: p.id in MOONS_OF ? moonsOf(sky, p.id) : undefined,
        };
      },
    });
    planetPoints.update(
      sky.planets,
      discs.map((f, i) => (isAhead(sky.planets[i]) ? ahead.fade : isPlanetAbove(sky.planets[i]) ? 1 : f))
    );
    // (From Mercury: the Earth and the Moon.)
    farPoints.points.visible = farDiscs.group.visible = !!sky.far && !glasses;
    if (sky.far) {
      const far = farDiscs.update(sky.far, sky, {
        scale: bodyScale(),
        pxPerRad: pxPerRad(),
        exposure,
        light: (p) => (isAhead(p) ? { shown: false } : { shown: isAloft() || p.alt > -3, transmit: [1, 1, 1] }),
      });
      farPoints.update(
        sky.far,
        far.map((f, i) => (isAhead(sky.far[i]) ? ahead.fade : f))
      );
    }
    nearFades = updateNearMoons(atm);
    satellitesShown = updateSatellites();
    updateCraft();
    overlays.updateFrames(sky);
    updatePlaceLayers(km);
    if (onGround > 0 && !offEarth()) updatePaths(now);
    if (onGround > 0 && offEarth()) updateDayPath();

    renderer.render(scene, camera);
    labels.render(buildLabels(), projection.project);

    timebar.update();
    info.update();
    const { alt, az } = view.state;
    const up = lookingUp();
    const changed = up || awayFromDefault();
    if (resetBtn.disabled === changed) resetBtn.disabled = !changed;
    const zoomed = isAloft() && zoomedAway();
    if (resetZoomBtn.disabled === zoomed) resetZoomBtn.disabled = !zoomed;
    // The − + buttons, off at their limits: zoom, and up above, height (where you're heading).
    const off = (id, on) => {
      const b = $(id);
      if (b.disabled !== on) b.disabled = on;
    };
    off("zoom-in", view.state.fov <= MIN_FOV * 1.001);
    off("zoom-out", view.state.fov >= MAX_FOV * 0.999);
    if (isAloft()) {
      const to = aloft.tween?.to ?? aloft.km;
      const stuck = !!aloft.voyage || !!aloft.ride || !!aloft.tween?.landing;
      off("alt-up", stuck || to >= heights().highest * 0.999);
      off("alt-down", stuck || to <= (heights().lowest ?? MIN_KM) * 1.001); // (over the Sun, 400 km)
    }
    if (up !== (lookUpBtn.getAttribute("aria-pressed") === "true")) {
      lookUpBtn.setAttribute("aria-pressed", String(up));
      lookUpBtn.querySelector("span").textContent = up ? "Back to horizon" : "Look up";
    }
    const hfov = 2 * projection.halfFovX();
    compass.update({
      az,
      alt,
      hfov,
      sunAz: sky.sun.az,
      sunAlt: sky.sun.alt,
      // (On the Moon it's under your feet: the Earth takes its place, as it does on Mercury.)
      moonAz: offEarth() ? sky.earth.az : sky.moon.az,
      moonAlt: offEarth() ? sky.earth.alt : sky.moon.alt,
      other: offEarth() ? "Earth" : "Moon",
    });
    const fov = view.state.fov;
    $("fov-label").textContent = `${fov < 1 ? fov.toFixed(2) : fov < 10 ? fov.toFixed(1) : fov.toFixed(0)}°`;
    updateOrientButton();
    if (isAloft()) $("alt-label").textContent = altitudeText(aloft.km);

    if (firstFrame) {
      firstFrame = false;
      view.lookTo(defaultView(sky));
      view.update(10);
      applyLink(link, { animate: false });
      $("loading").classList.add("done");
    } else updateLink(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Re-sync to the real clock when returning to a background tab.
  let wasFollowing = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) wasFollowing = clock.following;
    else if (wasFollowing) clock.set(Date.now(), { animate: false });
  });
}

main().catch((err) => {
  console.error(err);
  const box = $("loading");
  box.querySelector("p").textContent = `Sorry, the sky failed to load: ${err.message || err}`;
});

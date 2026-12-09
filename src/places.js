// The places on each world you can stand on besides the Earth, for its map and
// for naming where you are: its sites, its photo map, and the points where the
// Sun and the Earth are overhead.

import { A } from "./astro.js";
import { CALLISTO_SITES, callistoPlaceName, callistoSiteAt } from "./callisto.js";
import { CHARON_SITES, charonPlaceName, charonSiteAt } from "./charon.js";
import { DIONE_SITES, dionePlaceName, dioneSiteAt } from "./dione.js";
import { ENCELADUS_SITES, enceladusPlaceName, enceladusSiteAt } from "./enceladus.js";
import { EUROPA_SITES, europaPlaceName, europaSiteAt } from "./europa.js";
import { GANYMEDE_SITES, ganymedePlaceName, ganymedeSiteAt } from "./ganymede.js";
import { IAPETUS_SITES, iapetusPlaceName, iapetusSiteAt } from "./iapetus.js";
import { IO_SITES, ioPlaceName, ioSiteAt } from "./io.js";
import { JUPITER_SITES, jupiterPlaceName, jupiterSiteAt } from "./jupiter.js";
import { MOON_SITES, moonPlaceName, moonSiteAt, subEarthPoint, subSolarPoint } from "./lunar.js";
import { MARS_SITES, marsPlaceName, marsSiteAt } from "./mars.js";
import {
  DEIMOS_SITES,
  deimosPlaceName,
  deimosSiteAt,
  PHOBOS_SITES,
  phobosPlaceName,
  phobosSiteAt,
} from "./marsmoons.js";
import { MERCURY_SITES, mercuryPlaceName, mercurySiteAt } from "./mercury.js";
import { MIMAS_SITES, mimasPlaceName, mimasSiteAt } from "./mimas.js";
import { NEPTUNE_SITES, neptunePlaceName, neptuneSiteAt } from "./neptune.js";
import { PLUTO_SITES, plutoPlaceName, plutoSiteAt } from "./pluto.js";
import { RHEA_SITES, rheaPlaceName, rheaSiteAt } from "./rhea.js";
import { SATURN_SITES, saturnPlaceName, saturnSiteAt } from "./saturn.js";
import { SUN_SITES, sunPlaceName, sunSiteAt } from "./sun.js";
import { TETHYS_SITES, tethysPlaceName, tethysSiteAt } from "./tethys.js";
import { TITAN_SITES, titanPlaceName, titanSiteAt } from "./titan.js";
import { TRITON_SITES, tritonPlaceName, tritonSiteAt } from "./triton.js";
import { URANUS_SITES, uranusPlaceName, uranusSiteAt } from "./uranus.js";
import { URANUS_MOON_SITES, uranusMoonPlaceName, uranusMoonSiteAt } from "./uranusmoons.js";
import { VENUS_SITES, venusPlaceName, venusSiteAt } from "./venus.js";
import { latLonOf, WORLDS } from "./worlds.js";

/** Where the Sun is overhead on a world at an instant (from its centre), for day and night on its map. */
export function sunOverhead(world, ms) {
  if (world === "moon") return subSolarPoint(ms);
  const e = A.HelioVector(A.Body.Earth, A.MakeTime(new Date(ms)));
  const c = WORLDS[world].centre(ms);
  return latLonOf(world, { x: -(e.x + c.x), y: -(e.y + c.y), z: -(e.z + c.z) }, ms);
}

/** Where the Earth is overhead on a world (from its centre). */
export function earthOverhead(world, ms) {
  if (world === "moon") return subEarthPoint(ms);
  const c = WORLDS[world].centre(ms);
  return latLonOf(world, { x: -c.x, y: -c.y, z: -c.z }, ms);
}

const KINDS = {
  landing: "Landing",
  crater: "Crater",
  sea: "Sea",
  lake: "Lake",
  basin: "Basin",
  plain: "Plain",
  scarp: "Cliff",
  mountain: "Mountains",
  volcano: "Volcano",
  highland: "Highland",
  channel: "Channel",
  chasma: "Rift valley",
  corona: "Corona",
  patera: "Caldera",
  mesa: "Hill",
  ridge: "Ridge",
  region: "Region",
  ring: "Impact rings",
  chaos: "Chaos",
  macula: "Dark spot",
  sulcus: "Grooved band",
  facula: "Pale patch",
  catena: "Crater chain",
  stripe: "Tiger stripe",
  plume: "Geyser",
  storm: "Storm",
  track: "Storm track",
  belt: "Belt",
  jet: "Jet stream",
  cap: "Haze",
  drift: "Cloud track",
  zone: "Zone",
  point: "",
};

/**
 * Per world: `sites`, `siteAt(lat, lon)` and `placeName(lat, lon)` (see
 * sites.js), its `map` (a photo map, 0° in the middle as the globe's), the
 * search box's hint, how to describe each site in the map's list, and the
 * points worth a dot of their own that move (where the Sun or Earth is
 * overhead).
 */
export const PLACES = {
  moon: {
    sites: MOON_SITES,
    siteAt: moonSiteAt,
    placeName: moonPlaceName,
    map: "textures/moon.jpg",
    search: "Search the Moon: Apollo 11, Tycho…",
    mapName: "Map of the Moon",
    hint: "Click a dot to stand at that place (landings, craters, seas, the poles), or anywhere else for that exact spot. The near side, always facing the Earth, is in the middle. Scroll or pinch to zoom, and drag to move around. The shading shows where it is night right now.",
    describe: (s) => (s.kind === "landing" ? `Landing · ${s.year}` : KINDS[s.kind]),
    overhead: [{ name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => subEarthPoint(ms) }],
  },
  mercury: {
    sites: MERCURY_SITES,
    siteAt: mercurySiteAt,
    placeName: mercuryPlaceName,
    map: "textures/mercury.jpg",
    search: "Search Mercury: Caloris, Kuiper…",
    mapName: "Map of Mercury",
    hint: "Click a dot to stand at that place (craters, basins, cliffs, the hot poles), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. The shading shows where it is night right now: a night on Mercury lasts almost three months.",
    describe: (s) => (s.kind === "landing" ? `Crashed · ${s.year}` : KINDS[s.kind]),
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("mercury", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("mercury", ms) },
    ],
  },
  // (Its map is Magellan's radar, which sees through the clouds: bright where the ground's
  // rough, tinted like the light down there. No eye could see it like this.)
  venus: {
    sites: VENUS_SITES,
    siteAt: venusSiteAt,
    placeName: venusPlaceName,
    map: "textures/venus.jpg",
    search: "Search Venus: Maxwell Montes, Venera 13…",
    mapName: "Radar map of Venus",
    hint: "Click a dot to stand at that place (landings, mountains, volcanoes, highlands, craters), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. It’s Magellan’s radar map, which sees through the clouds: bright where the ground is rough, and tinted like the dim orange light down there. The shading shows where it is night right now: a night on Venus lasts two months.",
    describe: (s) => (s.kind === "landing" ? `Landing · ${s.year}` : KINDS[s.kind]),
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon, above the clouds", at: (ms) => sunOverhead("venus", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("venus", ms) },
    ],
  },
  // (Its map is Viking's, in colour: the rusty dust, the darker rock where wind sweeps it
  // clean, and the ice caps, as they were in the late 1970s.)
  mars: {
    sites: MARS_SITES,
    siteAt: marsSiteAt,
    placeName: marsPlaceName,
    map: "textures/mars.jpg",
    search: "Search Mars: Olympus Mons, Curiosity…",
    mapName: "Map of Mars",
    hint: "Click a dot to stand at that place (landings, volcanoes, canyons, craters, the poles), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. The shading shows where it is night right now: a day on Mars lasts 24 hours and 40 minutes.",
    describe: (s) => (s.kind === "landing" ? `Landing · ${s.year}` : KINDS[s.kind]),
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("mars", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("mars", ms) },
    ],
  },
  // (Mars's moons: Mars is always overhead at 0° N 0° E, the middle of the map, which is
  // one of their sites.)
  phobos: {
    sites: PHOBOS_SITES,
    siteAt: phobosSiteAt,
    placeName: phobosPlaceName,
    map: "textures/phobos.jpg",
    search: "Search Phobos: Stickney, Hall…",
    mapName: "Map of Phobos",
    hint: "Click a dot to stand at that place (craters, the poles, under Mars), or anywhere else for that exact spot. The side always facing Mars is in the middle. Scroll or pinch to zoom, and drag to move around. Phobos is a lumpy 27 km long, drawn here as if it were round. The shading shows where it is night right now: a day on Phobos lasts 7 hours 39 minutes.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("phobos", ms) }],
  },
  deimos: {
    sites: DEIMOS_SITES,
    siteAt: deimosSiteAt,
    placeName: deimosPlaceName,
    map: "textures/deimos.jpg",
    search: "Search Deimos: Voltaire, Swift…",
    mapName: "Map of Deimos",
    hint: "Click a dot to stand at that place (its two named craters, the poles, under Mars), or anywhere else for that exact spot. The side always facing Mars is in the middle. Scroll or pinch to zoom, and drag to move around. Deimos is a lumpy 16 km long, drawn here as if it were round, and its southern part was hardly photographed. The shading shows where it is night right now: a day on Deimos lasts 30 hours.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("deimos", ms) }],
  },
  // (Its map is Hubble's, of the tops of its clouds in December 2025: they change from
  // year to year, and the storms drift, so it's a snapshot.)
  jupiter: {
    sites: JUPITER_SITES,
    siteAt: jupiterSiteAt,
    placeName: jupiterPlaceName,
    map: "textures/jupiter.jpg",
    search: "Search Jupiter: Great Red Spot, Galileo probe…",
    mapName: "Map of Jupiter’s clouds",
    hint: "Click a dot to go over that place (storms, belts, where things fell in, the poles), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. It’s Hubble’s map of the tops of the clouds from December 2025: they change from year to year, and drift at different speeds, so the map turns with the Great Red Spot. The shading shows where it is night right now: a day on Jupiter lasts under 10 hours.",
    describe: (s) =>
      s.kind === "landing" ? `${s.id === "sl9" ? "Comet impacts" : "Probe"} · ${s.year}` : KINDS[s.kind],
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("jupiter", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("jupiter", ms) },
    ],
  },
  // (Its map is Hubble's, of the tops of its clouds in 2026, with the north from 2022,
  // when the rings didn't hide it: a snapshot, as Jupiter's is.)
  saturn: {
    sites: SATURN_SITES,
    siteAt: saturnSiteAt,
    placeName: saturnPlaceName,
    map: "textures/saturn.jpg",
    search: "Search Saturn: Hexagon, Cassini…",
    mapName: "Map of Saturn’s clouds",
    hint: "Click a dot to go over that place (the poles, the hexagon, where storms break out, where Cassini dived in), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. It’s Hubble’s map of the tops of the clouds from 2026, with the far north from 2022: they change with the seasons, and drift at different speeds. The shading shows where it is night right now: a day on Saturn lasts under 11 hours.",
    describe: (s) =>
      s.kind === "landing" ? `Spacecraft · ${s.year}` : s.year ? `${KINDS[s.kind]} · ${s.year}` : KINDS[s.kind],
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("saturn", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("saturn", ms) },
    ],
  },
  // (Its map is Hubble's, of the tops of its clouds in 2025: the north, facing the Sun now,
  // with the south, in the dark, filled in from the north's bands.)
  uranus: {
    sites: URANUS_SITES,
    siteAt: uranusSiteAt,
    placeName: uranusPlaceName,
    map: "textures/uranus.jpg",
    search: "Search Uranus: Polar cap, Berg…",
    mapName: "Map of Uranus’s clouds",
    hint: "Click a dot to go over that place (the poles, the cap of haze round the north pole, where storms have been seen), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. It’s Hubble’s map of the tops of the clouds from 2025, when only the north could be seen: the south, in a night decades long, is filled in from the north’s bands. The shading shows where it is night right now: a day on Uranus lasts 17 hours, but now much of the north has the Sun all day, and the south none.",
    describe: (s) => (s.year ? `${KINDS[s.kind]} · ${s.year}` : KINDS[s.kind]),
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("uranus", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("uranus", ms) },
    ],
  },
  // (Its map is Hubble's, of the tops of its clouds in 2026: the south, tipped towards the
  // Sun now, with the far north, in the dark, filled in from the south.)
  neptune: {
    sites: NEPTUNE_SITES,
    siteAt: neptuneSiteAt,
    placeName: neptunePlaceName,
    map: "textures/neptune.jpg",
    search: "Search Neptune: Great Dark Spot, Scooter…",
    mapName: "Map of Neptune’s clouds",
    hint: "Click a dot to go over that place (the poles, where storms have been seen), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. It’s Hubble’s map of the tops of the clouds from 2026, when its bright clouds were few: they come and go, and the dark storms drift, so the storms’ dots are only along their tracks. The far north couldn’t be seen, and is filled in from the south. The shading shows where it is night right now: a day on Neptune lasts 16 hours, but north of about 70° N it’s a night that lasts until about 2046.",
    describe: (s) => (s.year ? `${KINDS[s.kind]} · ${s.year}` : KINDS[s.kind]),
    overhead: [
      { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("neptune", ms) },
      { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("neptune", ms) },
    ],
  },
  // (Its map is the USGS's, from Galileo's and Voyager's pictures, with Galileo's colour.
  // Its volcanoes change it from year to year. Jupiter is always overhead at 0° N 0° E,
  // the middle of the map, which is one of its sites.)
  io: {
    sites: IO_SITES,
    siteAt: ioSiteAt,
    placeName: ioPlaceName,
    map: "textures/io.jpg",
    search: "Search Io: Loki, Pele…",
    mapName: "Map of Io",
    hint: "Click a dot to stand at that place (volcanoes, mountains, under Jupiter, the poles), or anywhere else for that exact spot. The side always facing Jupiter is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Galileo’s and Voyager’s pictures, up to 2001: Io’s volcanoes have changed it since. The shading shows where it is night right now: a day on Io lasts 42 hours.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("io", ms) }],
  },
  // (Its map is the USGS's, from Galileo's and Voyager's pictures, in grey: only a few
  // of Galileo's were in colour. Its south pole was never photographed.)
  europa: {
    sites: EUROPA_SITES,
    siteAt: europaSiteAt,
    placeName: europaPlaceName,
    map: "textures/europa.jpg",
    search: "Search Europa: Pwyll, Conamara Chaos…",
    mapName: "Map of Europa",
    hint: "Click a dot to stand at that place (craters, impact scars, patches of chaos, dark spots, under Jupiter, the poles), or anywhere else for that exact spot. The side always facing Jupiter is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Galileo’s and Voyager’s pictures, in grey: the sharp patches are where Galileo looked closely, and its south pole was never photographed. The long dark lines are its cracks and ridges. The shading shows where it is night right now: a day on Europa lasts three and a half days.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("europa", ms) }],
  },
  // (Its map is the USGS's, from Galileo's and Voyager's pictures, in grey.)
  ganymede: {
    sites: GANYMEDE_SITES,
    siteAt: ganymedeSiteAt,
    placeName: ganymedePlaceName,
    map: "textures/ganymede.jpg",
    search: "Search Ganymede: Galileo Regio, Osiris…",
    mapName: "Map of Ganymede",
    hint: "Click a dot to stand at that place (craters, grooved bands, dark regions, under Jupiter, the poles), or anywhere else for that exact spot. The side always facing Jupiter is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Galileo’s and Voyager’s pictures, in grey: the sharp patches are where Galileo looked closely. The dark regions are Ganymede’s oldest ground, and the paler bands, crossed by grooves, younger. The shading shows where it is night right now: a day on Ganymede lasts a week.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("ganymede", ms) }],
  },
  // (Its map is the USGS's, from Galileo's and Voyager's pictures, in grey. Its south
  // pole was never photographed.)
  callisto: {
    sites: CALLISTO_SITES,
    siteAt: callistoSiteAt,
    placeName: callistoPlaceName,
    map: "textures/callisto.jpg",
    search: "Search Callisto: Valhalla, Asgard…",
    mapName: "Map of Callisto",
    hint: "Click a dot to stand at that place (impact scars, craters, a chain of craters, under Jupiter, the poles), or anywhere else for that exact spot. The side always facing Jupiter is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Galileo’s and Voyager’s pictures, in grey: the sharp patches are where Galileo looked closely, and its south pole was never photographed. The bright spots are the fresh ice of young craters. The shading shows where it is night right now: a day on Callisto lasts nearly 17 days.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("callisto", ms) }],
  },
  // (Its map is NASA's, from Cassini's pictures, in grey: see tools/fetch-saturn-moon-maps.sh.)
  mimas: {
    sites: MIMAS_SITES,
    siteAt: mimasSiteAt,
    placeName: mimasPlaceName,
    map: "textures/mimas.jpg",
    search: "Search Mimas: Herschel, Arthur…",
    mapName: "Map of Mimas",
    hint: "Click a dot to stand at that place (Herschel, craters, valleys, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Cassini’s pictures, in grey. The shading shows where it is night right now: a day on Mimas lasts under 23 hours.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("mimas", ms) }],
  },
  // (The USGS's map, from Cassini's pictures, in grey.)
  enceladus: {
    sites: ENCELADUS_SITES,
    siteAt: enceladusSiteAt,
    placeName: enceladusPlaceName,
    map: "textures/enceladus.jpg",
    search: "Search Enceladus: Baghdad Sulcus, Ali Baba…",
    mapName: "Map of Enceladus",
    hint: "Click a dot to stand at that place (the tiger stripes the jets come from, grooved bands, plains, craters, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Cassini’s pictures, in grey: the tiger stripes are along the bottom edge, round the south pole. The shading shows where it is night right now: a day on Enceladus lasts 33 hours.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("enceladus", ms) }],
  },
  // (The USGS's map, from Cassini's pictures, in grey.)
  tethys: {
    sites: TETHYS_SITES,
    siteAt: tethysSiteAt,
    placeName: tethysPlaceName,
    map: "textures/tethys.jpg",
    search: "Search Tethys: Odysseus, Ithaca Chasma…",
    mapName: "Map of Tethys",
    hint: "Click a dot to stand at that place (Odysseus, the canyon Ithaca Chasma, craters, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Cassini’s pictures, in grey. The shading shows where it is night right now: a day on Tethys lasts 45 hours.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("tethys", ms) }],
  },
  // (The USGS's map, from Cassini's and Voyager's pictures, in grey.)
  dione: {
    sites: DIONE_SITES,
    siteAt: dioneSiteAt,
    placeName: dionePlaceName,
    map: "textures/dione.jpg",
    search: "Search Dione: Padua Chasmata, Evander…",
    mapName: "Map of Dione",
    hint: "Click a dot to stand at that place (bright ice cliffs, a long ridge, craters, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Cassini’s and Voyager’s pictures, in grey: the bright cliffs are on the right, on the side Dione trails behind it. The shading shows where it is night right now: a day on Dione lasts 2 days 18 hours.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("dione", ms) }],
  },
  // (The USGS's map, from Cassini's and Voyager's pictures, in grey.)
  rhea: {
    sites: RHEA_SITES,
    siteAt: rheaSiteAt,
    placeName: rheaPlaceName,
    map: "textures/rhea.jpg",
    search: "Search Rhea: Inktomi, Tirawa…",
    mapName: "Map of Rhea",
    hint: "Click a dot to stand at that place (Inktomi’s bright rays, old basins, ice cliffs, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Cassini’s and Voyager’s pictures, in grey. The shading shows where it is night right now: a day on Rhea lasts four and a half days.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("rhea", ms) }],
  },
  // (Cassini's near-infrared map of its ground, through the haze, from the USGS.)
  titan: {
    sites: TITAN_SITES,
    siteAt: titanSiteAt,
    placeName: titanPlaceName,
    map: "textures/titan.jpg",
    search: "Search Titan: Kraken Mare, Huygens…",
    mapName: "Map of Titan",
    hint: "Click a dot to stand at that place (where Huygens landed, the seas and lakes, dunes, craters, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s Cassini’s map of the ground in near-infrared light, which gets through the haze: no eye could see it from above. The dark patches round the equator are seas of dunes, the bright ones uplands; the seas of methane are in the far north. The shading shows where it is night right now: a day on Titan lasts 16 days.",
    describe: (s) => (s.kind === "landing" ? `Landing · ${s.year}` : KINDS[s.kind]),
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("titan", ms) }],
  },
  // (The USGS's map, from Cassini's and Voyager's pictures, in grey.)
  iapetus: {
    sites: IAPETUS_SITES,
    siteAt: iapetusSiteAt,
    placeName: iapetusPlaceName,
    map: "textures/iapetus.jpg",
    search: "Search Iapetus: Cassini Regio, Turgis…",
    mapName: "Map of Iapetus",
    hint: "Click a dot to stand at that place (the dark side, the bright lands, the ridge round the equator, basins, under Saturn, the poles), or anywhere else for that exact spot. The side always facing Saturn is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Cassini’s and Voyager’s pictures, in grey: the dark side, on the left, is the side Iapetus leads with. The shading shows where it is night right now: a day on Iapetus lasts 80 days.",
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("iapetus", ms) }],
  },
};

// Uranus's five big moons: their maps are from Voyager 2's pictures, made by the USGS, in
// grey. Voyager saw only their southern halves: the north is filled in, made up (see
// tools/fetch-uranus-moon-maps.sh).
const URANUS_MOON_PLACES = {
  miranda: [
    "Verona Rupes, Inverness Corona",
    "the tallest cliff known, coronae of ridges and grooves, old cratered ground, under Uranus, the poles",
    "34 hours",
  ],
  ariel: ["Kachina Chasmata, Yangoor", "rift valleys, craters, under Uranus, the poles", "two and a half days"],
  umbriel: ["Wunda, Wokolo", "Wunda’s bright ring, craters, under Uranus, the poles", "four days"],
  titania: [
    "Messina Chasmata, Gertrude",
    "rift valleys, a long cliff, craters, under Uranus, the poles",
    "nearly nine days",
  ],
  oberon: [
    "Hamlet, Mommur Chasma",
    "dark-floored craters, a rift valley, under Uranus, the poles",
    "13 and a half days",
  ],
};
for (const [world, [search, what, day]] of Object.entries(URANUS_MOON_PLACES)) {
  const name = WORLDS[world].name;
  PLACES[world] = {
    sites: URANUS_MOON_SITES[world],
    siteAt: uranusMoonSiteAt(world),
    placeName: uranusMoonPlaceName(world),
    map: `textures/${world}.jpg`,
    search: `Search ${name}: ${search}…`,
    mapName: `Map of ${name}`,
    hint: `Click a dot to stand at that place (${what}), or anywhere else for that exact spot. The side always facing Uranus is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Voyager 2’s pictures, in grey: it saw only the southern half, in 1986, so the northern half is made up, filled in from the south. The shading shows where it is night right now: ${name} turns once in ${day}, but it lies on its side, so most of the south is in a night that lasts until about 2050.`,
    describe: (s) => KINDS[s.kind],
    overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead(world, ms) }],
  };
}

// Triton: its map is the USGS's colour mosaic from Voyager 2's pictures. Voyager saw only the
// south, and the north as far as 45° N in places: the rest is made up, filled in from the
// ground seen south of it (see tools/fetch-triton-map.sh).
PLACES.triton = {
  sites: TRITON_SITES,
  siteAt: tritonSiteAt,
  placeName: tritonPlaceName,
  map: "textures/triton.jpg",
  search: "Search Triton: Hili, Uhlanga Regio…",
  mapName: "Map of Triton",
  hint: "Click a dot to stand at that place (the geysers Voyager 2 saw erupting, the south polar cap, the cantaloupe terrain, frozen lakes of icy slush, under Neptune, the poles), or anywhere else for that exact spot. The side always facing Neptune is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from Voyager 2’s pictures of 1989, with its colours softened: it saw only the south and a little of the north, so the far north is made up, filled in from the ground south of it. The shading shows where it is night right now: Triton turns once in five days 21 hours, but in 2026 the Sun never sets over the far south, and never rises over the far north.",
  describe: (s) => KINDS[s.kind],
  overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("triton", ms) }],
};

// Pluto and Charon: Pluto's map is NASA's colour map from New Horizons' pictures (in blue,
// red and near-infrared, so stronger than the eye's colours); Charon's the USGS's mosaic, in
// black and white, tinted. New Horizons saw only the north of each, and the south as far as about 30° S
// in places: the rest is made up, filled in from the ground north of it (see
// tools/fetch-pluto-maps.sh).
PLACES.pluto = {
  sites: PLUTO_SITES,
  siteAt: plutoSiteAt,
  placeName: plutoPlaceName,
  map: "textures/pluto.jpg",
  search: "Search Pluto: Sputnik Planitia, Wright Mons…",
  mapName: "Map of Pluto",
  hint: "Click a dot to stand at that place (the heart, its plain of nitrogen ice, mountains of water ice, perhaps ice volcanoes, under Charon, the poles), or anywhere else for that exact spot. The side always facing Charon is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from New Horizons’ pictures of 2015, in colours a little stronger than the eye would see, as it took them partly in infrared light: it saw the far side closely, this side dimly, and none of the far south, so that’s made up, filled in from the ground north of it. The shading shows where it is night right now: Pluto turns once in six days nine hours, but the Sun never sets over the far north, and never rises over the far south.",
  describe: (s) => KINDS[s.kind],
  overhead: [
    { name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("pluto", ms) },
    { name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("pluto", ms) },
  ],
};
PLACES.charon = {
  sites: CHARON_SITES,
  siteAt: charonSiteAt,
  placeName: charonPlaceName,
  map: "textures/charon.jpg",
  search: "Search Charon: Argo Chasma, Kubrick Mons…",
  mapName: "Map of Charon",
  hint: "Click a dot to stand at that place (its dark red polar cap, canyons, mountains in moats, under Pluto, the poles), or anywhere else for that exact spot. The side always facing Pluto is in the middle. Scroll or pinch to zoom, and drag to move around. It’s from New Horizons’ pictures of 2015, in black and white, tinted: it saw none of the far south, so that’s made up, filled in from the ground north of it. The shading shows where it is night right now: Charon turns once in six days nine hours, but the Sun never sets over the far north, and never rises over the far south.",
  describe: (s) => KINDS[s.kind],
  overhead: [{ name: "Sun overhead", note: "Where it’s noon", at: (ms) => sunOverhead("charon", ms) }],
};

// The Sun: no map of its marks, which come and go (sunspots last days or weeks), just its
// granulated face, drawn with no darkening towards its edge, and no night side: it's
// lit all round by its own light (`allDay`).
PLACES.sun = {
  sites: SUN_SITES,
  siteAt: sunSiteAt,
  placeName: sunPlaceName,
  map: "textures/sun.svg",
  search: "Search the Sun: North pole…",
  mapName: "Map of the Sun",
  hint: "Click a dot to go over that place (the poles, where going up shows the planets’ orbits from above or below), or anywhere else for that exact spot. Scroll or pinch to zoom, and drag to move around. Its sunspots come and go in days or weeks, so none are shown: only its belts, by latitude. It has no night side: it shines all over with its own light. It turns once in about 25 days at its equator, and 35 near its poles.",
  describe: (s) => KINDS[s.kind],
  allDay: true,
  overhead: [{ name: "Earth overhead", note: "Where the Earth is straight up", at: (ms) => earthOverhead("sun", ms) }],
};

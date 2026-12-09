// Standing on Pluto: the places on it worth knowing, and the numbers for its days and
// years. Latitudes and longitudes are from the IAU's gazetteer of planetary names, as
// east longitudes, from −180° to 180°, with the north pole up Charon's orbit's pole, as
// the IAU has it; 0° N 0° E is the middle of the side that always faces Charon. `km` is
// how big a place is across.
//
// Only one spacecraft has been here: New Horizons, which flew past in July 2015. It saw
// the side facing away from Charon closely, the other side only dimly, and the south not
// at all, past about 30° S: it was in a night decades long. So every named place is north
// of there. Many are named after explorers, of the Earth and of space, and the
// spacecraft they flew; and the troughs and valleys after journeys to the underworld.

import { PLUTO_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/** How long Pluto takes to go round the Sun, in Earth days (248 years). */
export const PLUTO_YEAR_DAYS = 90560;
/** How long it takes to turn once against the stars, backwards (6 days 9 hours 18 minutes). */
export const PLUTO_SPIN_DAYS = 6.3872304;
/** Sunrise to sunrise. */
export { PLUTO_DAY_DAYS } from "./constants.js";
/** Nearest the Sun, and furthest from it (million km). */
export const PLUTO_PERIHELION_MKM = 4437;
export const PLUTO_APHELION_MKM = 7376;
/** Its size (km across), its pull at the ground (times the Earth's), and how fast you'd need to go to leave it (m/s). */
export const PLUTO_FACTS = { size: [2377], gravity: 0.063, escapeMs: 1212 };

/**
 * `kind`: region, plain (planitia), highland (terra), mountain (montes), volcano (a
 * mountain that may be an ice volcano), ridge (dorsa), chasma (a fossa: a long trough),
 * crater, or point.
 */
export const PLUTO_SITES = [
  {
    id: "subcharon",
    name: "Under Charon",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Charon, where Charon hangs straight overhead, nearly 4° across: seven times as wide as the full Moon from home. It never moves from there, while the stars wheel past behind it. New Horizons saw this side only dimly, from far off.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Charon: from here Charon is never seen. It’s in Sputnik Planitia, the plain of nitrogen ice that’s the left half of Pluto’s heart.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Pluto’s north pole, in Lowell Regio. Since 1988 the Sun has circled the sky here without setting, and it won’t set again until 2109. Charon is never seen from here: it stays just below the horizon.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Pluto’s south pole, never seen: when New Horizons flew past in 2015 it was in a night that began in 1988 and lasts until 2109. Charon is never seen from here: it stays just below the horizon.",
  },
  {
    id: "tombaugh",
    name: "Tombaugh Regio",
    kind: "region",
    lat: 7.62,
    lon: -176.78,
    km: 1800,
    note: "Pluto’s heart: the bright patch, nearly 2,000 km across, that made New Horizons’ first close pictures famous. Its left half is Sputnik Planitia, a plain of nitrogen ice; its right, uplands frosted with nitrogen. Named after Clyde Tombaugh, who found Pluto in 1930. Some of his ashes are aboard New Horizons.",
  },
  {
    id: "sputnik",
    name: "Sputnik Planitia",
    kind: "plain",
    lat: 19.51,
    lon: 178.69,
    km: 1492,
    note: "A great basin, 1,000 km across and a few kilometres deep, filled with soft nitrogen ice that slowly churns, warmed from below: its surface is cut up into cells 20 to 30 km across, each welling up in the middle and sinking at its edges, over hundreds of thousands of years. Not a single crater has been found on it. Glaciers of nitrogen flow into it from the uplands to the east. Its weight may have rolled Pluto round until it lay opposite Charon.",
  },
  {
    id: "belton",
    name: "Belton Regio",
    kind: "region",
    lat: -9.21,
    lon: 91.42,
    // (It's 3,300 km long, but only a few hundred wide: taken as round, as much as fits.)
    km: 1200,
    note: "A long, dark band along the equator, the shape of a whale, which the New Horizons team nicknamed Cthulhu. It’s old, cratered ground, darkened a reddish brown by a tar that sunlight and the Sun’s wind slowly make of the methane in Pluto’s air.",
  },
  {
    id: "wright",
    name: "Wright Mons",
    kind: "volcano",
    lat: -21.36,
    lon: 173.24,
    km: 165,
    note: "A mountain about 150 km across and 4 km high, with a great hollow at its top, its slopes heaped with lumpy hills. It may be an ice volcano, which erupted slushy ice instead of lava, not long ago: it has hardly any craters. Named after the Wright brothers.",
  },
  {
    id: "piccard",
    name: "Piccard Mons",
    kind: "volcano",
    lat: -35.26,
    lon: 176.79,
    km: 257,
    note: "Another great mountain with a hollow at its top, south of Wright Mons, perhaps an ice volcano too. It was already past sunset when New Horizons flew by: it was seen only by the faint light of Pluto’s haze.",
  },
  {
    id: "tenzing",
    name: "Tenzing Montes",
    kind: "mountain",
    lat: -15.61,
    lon: 177.38,
    km: 283,
    note: "Jagged mountains on the edge of Sputnik Planitia, the highest on Pluto, up to about 6 km. Nitrogen ice is too soft to stand so high: they must be water ice, as hard as rock here, poking up through it. Named after Tenzing Norgay, who climbed Everest with Edmund Hillary in 1953.",
  },
  {
    id: "alidrisi",
    name: "Al-Idrisi Montes",
    kind: "mountain",
    lat: 33.99,
    lon: 156.01,
    km: 383,
    note: "Huge blocks of water ice, crowded together at the north-west edge of Sputnik Planitia, perhaps floating in its denser nitrogen ice like icebergs. Named after al-Idrisi, the 12th-century geographer who made one of the finest maps of the world of his day.",
  },
  {
    id: "tartarus",
    name: "Tartarus Dorsa",
    kind: "ridge",
    lat: 8.5,
    lon: -126.91,
    km: 850,
    note: "Bladed ground: rows of sharp blades of methane ice, hundreds of metres high and a few kilometres apart, like a giant snakeskin, high on the ground east of the heart. They may have grown as the ice turned straight to gas and back over millions of years.",
  },
  {
    id: "sleipnir",
    name: "Sleipnir Fossa",
    kind: "chasma",
    lat: 23.7,
    lon: -125.49,
    km: 508,
    note: "A long trough, where Pluto’s icy crust has cracked and pulled apart. Named after Odin’s eight-legged horse, which carried him into the underworld.",
  },
  {
    id: "virgil",
    name: "Virgil Fossae",
    kind: "chasma",
    lat: 5.23,
    lon: 122.76,
    km: 710,
    note: "Long troughs, stained red round one stretch, where New Horizons found frozen ammonia: it doesn’t last long in the sunlight, so it must have welled up from inside Pluto lately, perhaps from an ocean under the ice. Named after Virgil, Dante’s guide through the underworld.",
  },
  {
    id: "burney",
    name: "Burney",
    kind: "crater",
    lat: 45.68,
    lon: 133.79,
    km: 296,
    note: "A great crater, nearly 300 km across, with rings of cliffs round it. Named after Venetia Burney, who was 11 when she suggested the name Pluto, in 1930.",
  },
  {
    id: "elliot",
    name: "Elliot",
    kind: "crater",
    lat: 12.04,
    lon: 138.86,
    km: 96,
    note: "A crater named after James Elliot, who found Pluto’s air in 1988, watching the light of a star fade gently as Pluto passed in front of it, rather than blinking out.",
  },
  {
    id: "hayabusa",
    name: "Hayabusa Terra",
    kind: "highland",
    lat: 46.07,
    lon: -130.12,
    km: 1115,
    note: "Uplands north-east of the heart, cut by long troughs and pocked with deep pits, frosted with methane. Named after the Japanese spacecraft that brought back the first pieces of an asteroid.",
  },
  {
    id: "lowell",
    name: "Lowell Regio",
    kind: "region",
    lat: 86,
    lon: -22,
    km: 1215,
    // (Named round the pole, from about 60° N.)
    area: { lat: 90, lon: 0, km: 1215 },
    note: "The far north, frosted pale yellow with methane, and bluish grey at its edges. Since 1988 the Sun hasn’t set here. Named after Percival Lowell, who searched for a planet beyond Neptune for years: Pluto was found at his observatory in 1930, 14 years after he died.",
  },
];

/** The site you're at or near (a mountain, a crater, the heart: see sites.js), or null. */
export const plutoSiteAt = (lat, lon) => siteAt(PLUTO_SITES, PLUTO_RADIUS_KM, lat, lon);

/** A name for a place on Pluto: the site it's at, on, near or in, or else its latitude and longitude. */
export const plutoPlaceName = (lat, lon) => placeNameFrom(PLUTO_SITES, PLUTO_RADIUS_KM, lat, lon);

// Standing on Venus: the places on it worth knowing, and the numbers for its
// slow, backwards days. Latitudes and longitudes are as the IAU's gazetteer of
// planetary names has them (east longitudes, here from −180° to 180°), and the
// landings as NASA's records give them; `km` is how big a place is across (or,
// for a long highland or channel, roughly how far round it its name still
// fits).

import { VENUS_RADIUS_KM } from "./constants.js";
import { formatLatLon, placeNameFrom, siteAt } from "./sites.js";

/** How long Venus takes to go round the Sun, in Earth days. */
export const VENUS_YEAR_DAYS = 224.701;
/** How long it takes to turn once against the stars, backwards: longer than its year. */
export const VENUS_SPIN_DAYS = 243.02;
/** Sunrise to sunrise. */
export { VENUS_DAY_DAYS } from "./constants.js";
/** At the ground: the air's pressure (times the Earth's at sea level) and temperature (°C). */
export const VENUS_GROUND = { bar: 92, celsius: 465 };

/**
 * `kind`: landing (where a spacecraft came down), mountain, volcano, patera (a
 * volcano's collapsed crater), highland (a continent of high ground), corona (a great
 * ring, where hot rock welled up and sank back), chasma (a rift valley), plain,
 * crater, channel or point. Almost every place on
 * Venus is named after a woman, real or from myth: only Maxwell Montes and the two
 * regions first seen by radar, Alpha and Beta Regio, are not.
 */
export const VENUS_SITES = [
  {
    id: "venera7",
    name: "Venera 7",
    kind: "landing",
    lat: -5,
    lon: -9,
    year: 1970,
    note: "The first spacecraft to land on another planet and send back word from its surface, on 15 December 1970. It came down hard, on its side, and for 23 minutes its faint signal reported the heat and the crushing air: 475 °C, and 90 times the pressure at home.",
  },
  {
    id: "venera8",
    name: "Venera 8",
    kind: "landing",
    lat: -10.7,
    lon: -24.75,
    year: 1972,
    note: "Landed on 22 July 1972, just after sunrise, and measured how much light gets down through the clouds: about as much as on a dull, overcast day at home. That was enough to take pictures by, so the next landers took cameras. It lasted 50 minutes.",
  },
  {
    id: "venera9",
    name: "Venera 9",
    kind: "landing",
    lat: 31.01,
    lon: -68.36,
    year: 1975,
    note: "The first pictures from the surface of another planet, on 22 October 1975: a slope of flat, sharp-edged rocks, lit about as brightly as a cloudy day at home. It lasted 53 minutes before the heat silenced it.",
  },
  {
    id: "venera10",
    name: "Venera 10",
    kind: "landing",
    lat: 15.42,
    lon: -68.49,
    year: 1975,
    note: "Venera 9’s twin landed three days after it, on 25 October 1975, and sent back the second picture from the surface: flatter, smoother slabs of rock than Venera 9’s, like great pancakes, with dark soil between. It was built to last 30 minutes and lasted 65.",
  },
  {
    id: "pioneerday",
    name: "Pioneer Venus day probe",
    kind: "landing",
    lat: -31.3,
    lon: -43,
    year: 1978,
    note: "One of four probes NASA dropped into Venus’s air on 9 December 1978 to measure it on the way down. None was built to survive hitting the ground, but this one did, and went on sending back word from the surface for 67 minutes.",
  },
  {
    id: "venera12",
    name: "Venera 12",
    kind: "landing",
    lat: -7,
    lon: -66,
    year: 1978,
    note: "Landed four days before its twin, Venera 11, on 21 December 1978, and lasted 110 minutes. Its cameras’ covers stuck too, so it sent back no pictures, but on the way down it also heard the crackle of what may have been lightning.",
  },
  {
    id: "venera11",
    name: "Venera 11",
    kind: "landing",
    lat: -14,
    lon: -61,
    year: 1978,
    note: "Landed on Christmas Day 1978 and lasted 95 minutes, but sent back no pictures: the covers on both its cameras stayed stuck on. On the way down, it heard bursts of radio crackle, like a thunderstorm’s, and may have found the first lightning on Venus.",
  },
  {
    id: "venera13",
    name: "Venera 13",
    kind: "landing",
    lat: -7.55,
    lon: -56.31,
    year: 1982,
    note: "The first colour pictures from Venus, on 1 March 1982: flat slabs of dark rock and soil under an orange light, the sky glowing the same orange. It drilled out a sample of the rock (basalt, like the Earth’s ocean floors) and lasted 127 minutes, more than twice as long as planned.",
  },
  {
    id: "venera14",
    name: "Venera 14",
    kind: "landing",
    lat: -13.06,
    lon: -49.81,
    year: 1982,
    note: "Venera 13’s twin landed here four days after it, on 5 March 1982, and photographed a flat plain of layered rock. Its arm, meant to test the soil, landed on its own lens cap.",
  },
  {
    id: "vega1",
    name: "Vega 1",
    kind: "landing",
    lat: 7.2,
    lon: 177.8,
    year: 1985,
    note: "Landed on 11 June 1985, on its way to Halley’s Comet, north of Aphrodite Terra. A jolt of turbulence 20 km up set off its experiments for the ground too soon, so its drill bored into thin air. Like Vega 2, it dropped a balloon into the clouds, which floated for two days.",
  },
  {
    id: "vega2",
    name: "Vega 2",
    kind: "landing",
    lat: -7.14,
    lon: 177.67,
    year: 1985,
    note: "The last spacecraft to land on Venus, in June 1985, on its way to Halley’s Comet. On the way down it dropped a balloon, which floated for two days in the clouds, 54 km up, blown a third of the way round the planet.",
  },
  {
    id: "maxwell",
    name: "Maxwell Montes",
    kind: "mountain",
    lat: 65.2,
    lon: 3.3,
    km: 797,
    note: "The highest mountains on Venus, 11 km above the average ground: higher than Everest stands above the sea. Their tops shine brightly to radar, probably from a frost of metals, which turn to vapour in the heat below and condense up here, where it’s cooler. Named after James Clerk Maxwell, whose sums describe radio waves, which is how Venus has been mapped.",
  },
  {
    id: "cleopatra",
    name: "Cleopatra",
    kind: "crater",
    lat: 65.8,
    lon: 7.1,
    km: 105,
    note: "A deep crater high on the slopes of Maxwell Montes, its floor 2.5 km below its rim, with a channel where lava once spilt out through a gap in its side.",
  },
  {
    id: "sacajawea",
    name: "Sacajawea Patera",
    kind: "patera",
    lat: 64.3,
    lon: -24.6,
    km: 233,
    note: "A great oval hollow in the high plain of Lakshmi Planum, 215 km long and up to 2 km deep, where the ground fell in as the magma below drained away. Named after Sacagawea, the Shoshone woman who guided Lewis and Clark across North America.",
  },
  {
    id: "lakshmi",
    name: "Lakshmi Planum",
    kind: "plain",
    lat: 68.6,
    lon: -20.7,
    km: 2345,
    note: "A high plateau, about 4 km above the average ground, ringed by the highest mountains on Venus: about as big as the Tibetan Plateau.",
  },
  {
    id: "ishtar",
    name: "Ishtar Terra",
    kind: "highland",
    lat: 70.4,
    lon: 27.5,
    km: 5610,
    note: "One of Venus’s two highland continents, about the size of Australia, in the far north. Most of it is the high plateau of Lakshmi Planum, and the mountains round it.",
  },
  {
    id: "aphrodite",
    name: "Aphrodite Terra",
    kind: "highland",
    lat: -5.8,
    lon: 104.8,
    km: 5000,
    note: "The bigger of Venus’s two highland continents, about 10,000 km long, along its equator: about the size of South America, crossed by deep rift valleys.",
  },
  {
    id: "maat",
    name: "Maat Mons",
    kind: "volcano",
    lat: 0.5,
    lon: -165.4,
    km: 395,
    note: "The highest volcano on Venus, 8 km above the average ground. Its lava flows look young, and in 2023 scientists comparing Magellan’s radar pictures found a vent on its side that grew and filled with lava over eight months in 1991: a volcano erupting on another planet.",
  },
  {
    id: "sapas",
    name: "Sapas Mons",
    kind: "volcano",
    lat: 8.5,
    lon: -171.7,
    km: 217,
    note: "A broad volcano with two flat-topped hills at its summit, its lava flows overlapping round its sides like petals.",
  },
  {
    id: "gula",
    name: "Gula Mons",
    kind: "volcano",
    lat: 21.9,
    lon: -1,
    km: 276,
    note: "A volcano 3 km high, its lava flows reaching hundreds of kilometres across the plains, with its twin, Sif Mons, about 650 km to the west.",
  },
  {
    id: "sif",
    name: "Sif Mons",
    kind: "volcano",
    lat: 22,
    lon: -7.6,
    km: 300,
    note: "A broad volcano 2 km high, named after Sif, the Norse goddess with hair of gold. In 2024, scientists comparing Magellan’s radar pictures, taken months apart in the early 1990s, found new lava flows on its western side: Venus’s second caught erupting, after Maat Mons.",
  },
  {
    id: "beta",
    name: "Beta Regio",
    kind: "highland",
    lat: 25.3,
    lon: -77.2,
    km: 2000,
    note: "A great dome of high ground split down the middle by a rift valley, with a volcano, Theia Mons, on it: probably pushed up by hot rock rising from deep below. It was one of the first places on Venus found by radar from the Earth, and named before the rule that its places be named after women.",
  },
  {
    id: "theia",
    name: "Theia Mons",
    kind: "volcano",
    lat: 22.7,
    lon: -79,
    km: 226,
    note: "A huge volcano at the heart of Beta Regio, where three great rift valleys meet, splitting the ground apart round it. Named after Theia, the Titan who in Greek myth was mother of the Sun, the Moon and the Dawn.",
  },
  {
    id: "alpha",
    name: "Alpha Regio",
    kind: "highland",
    lat: -28,
    lon: 4.4,
    km: 1500,
    note: "The first place on Venus picked out by radar from the Earth, in 1964: a plateau of crumpled, criss-crossed ground called tessera, some of the oldest on the planet.",
  },
  {
    id: "artemis",
    name: "Artemis Corona",
    kind: "corona",
    lat: -35,
    lon: 135,
    km: 2600,
    note: "The biggest corona on Venus, 2,600 km across: a vast ring of ridges and trenches, where hot rock welled up from below and the crust round it sank back. Some think its rim is where the crust is being pulled down into the planet, as at the edges of the Earth’s plates. Diana Chasma, named after Artemis’s Roman twin, is to the north.",
  },
  {
    id: "diana",
    name: "Diana Chasma",
    kind: "chasma",
    lat: -15.4,
    lon: 154.4,
    km: 900,
    note: "A rift valley about 900 km long, cut deep into the southern edge of Aphrodite Terra, with some of the deepest places on Venus, about 3 km below the average ground. Named after the Roman goddess of the hunt.",
  },
  {
    id: "mead",
    name: "Mead",
    kind: "crater",
    lat: 12.5,
    lon: 57.2,
    km: 270,
    note: "The biggest crater on Venus, 270 km across, with two rings, named after Margaret Mead. Venus has only about a thousand craters, and none smaller than a few kilometres: small meteors break up in its thick air before they hit. Lava seems to have covered the whole planet about half a billion years ago, wiping out the older ones.",
  },
  {
    id: "dickinson",
    name: "Dickinson",
    kind: "crater",
    lat: 74.6,
    lon: 177.3,
    km: 69,
    note: "A crater 69 km across with a broken ring of hills on its floor, named after the poet Emily Dickinson. What its impact threw out lies all round it except to the west, so whatever hit it probably came in low, from the west.",
  },
  {
    id: "baltis",
    name: "Baltis Vallis",
    kind: "channel",
    lat: 37.3,
    lon: 161.4,
    km: 1200,
    note: "The longest channel known in the solar system: about 6,800 km long, longer than the Nile, and only a couple of kilometres wide. It was carved by lava, of an unusually runny sort, flowing across the plains.",
  },
  {
    id: "ariadne",
    name: "Ariadne",
    kind: "crater",
    lat: 43.97,
    lon: 0,
    km: 22,
    note: "A small crater that sets where longitude 0° is on Venus: the line runs through the peak in its middle.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Venus turns the other way from the Earth and most planets: seen from above this pole, which is on the same side as the Earth’s north pole, it turns clockwise, so the Sun rises in the west. It’s hardly tilted, so there are no seasons. High above, the winds whirl round the pole in a huge vortex.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "As at the north pole, the Sun only ever skims round the horizon here, and behind the clouds you’d never see it. Down at the ground, it’s as hot as anywhere: the thick air carries the heat all round the planet.",
  },
];

export const venusSiteAt = (lat, lon) => siteAt(VENUS_SITES, VENUS_RADIUS_KM, lat, lon);
export const venusPlaceName = (lat, lon) => placeNameFrom(VENUS_SITES, VENUS_RADIUS_KM, lat, lon);
export const formatVenusLatLon = formatLatLon;

// What you find at each of the height buttons' stops over Venus (see `stops` in worlds.js).
const HEIGHT_NOTES = {
  75: "Just above the clouds: their tops are a bright, endless floor below you, under a pale sky.",
  66: "Into the top of the clouds, at −30 °C: thick fog, and the Sun, if it’s high, a dim white disc.",
  60: "In the middle of the clouds: fog all round you, and the Sun gone. Its droplets are sulphuric acid, not water.",
  52: "Near the bottom of the clouds, where the air’s nearly as thick as at home, at about 60 °C.",
  40: "Below the clouds: a dull, yellowish overcast, in air already at 140 °C.",
  20: "Twenty kilometres up: the air twenty times as thick as at home, at 300 °C, and the light turning orange.",
  5: "Nearly down: the ground through an orange haze, at over 400 °C.",
  1: "A kilometre above the ground, in air nearly ninety times as thick as at home.",
};

/** A few words on what's round you `km` above Venus, at the nearest of the height stops. */
export function heightNote(km) {
  const stop = Object.keys(HEIGHT_NOTES).reduce((a, b) => (Math.abs(b - km) < Math.abs(a - km) ? b : a));
  return HEIGHT_NOTES[stop];
}

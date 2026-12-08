// Standing on Ganymede, the third of Jupiter's four big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names,
// as east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that
// always faces Jupiter. `km` is how big a place is across.
//
// Ganymede is the biggest moon in the Solar System. A third of it is dark, old ground
// crowded with craters (its regiones, named after astronomers who found Jupiter's
// moons); the rest, paler bands of ridges and grooves (its sulci, named after places
// in the myths of the Middle East, and in the Greek myth of Ganymede, the Trojan
// prince carried off by Zeus, as an eagle, to pour the gods' wine). Its craters are
// named after gods and heroes of Egypt, Mesopotamia and the Middle East.

import { GANYMEDE_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Jupiter's middle it goes round (km), its
 * pull at the ground (times the Earth's), and how fast you'd need to go to leave it
 * (km/s).
 */
export const GANYMEDE_FACTS = { size: [5268], orbitKm: 1070400, gravity: 0.146, escapeKms: 2.74 };

/**
 * `kind`: crater, catena (a chain of craters), sulcus (a band of ridges and grooves),
 * facula (a pale patch: here, the ghost of a flattened crater), region, or point.
 */
export const GANYMEDE_SITES = [
  {
    id: "subjupiter",
    name: "Under Jupiter",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Jupiter, where Jupiter hangs straight overhead, more than 7½° across: fifteen times as wide as the full Moon from home. It never moves from there. Only its light changes, from a thin crescent to full and back every seven days, as Ganymede goes round it, and once each time round, at noon, it hides the Sun for between an hour and a half and three and a half hours.",
  },
  {
    id: "farside",
    name: "Far side",
    kind: "point",
    lat: 0,
    lon: 180,
    note: "The middle of the side that always faces away from Jupiter: from here Jupiter is never seen, and it never covers the Sun.",
  },
  {
    id: "north",
    name: "North pole",
    kind: "point",
    lat: 90,
    lon: 0,
    note: "Ganymede’s north pole, under a cap of pale frost that reaches down to about 40° north. Jupiter sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Ganymede’s south pole, under a cap of pale frost like the north’s. Jupiter sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "galileo",
    name: "Galileo Regio",
    kind: "region",
    lat: 45,
    lon: -127,
    km: 4439,
    note: "The biggest stretch of Ganymede’s dark, old ground, about four billion years old and crowded with craters. Long curving furrows cross it, perhaps the last traces of rings left round a huge impact. It’s named after Galileo Galilei, who found Jupiter’s four big moons in January 1610.",
  },
  {
    id: "marius",
    name: "Marius Regio",
    kind: "region",
    lat: 2.5,
    lon: 172.3,
    km: 4940,
    note: "A great dark stretch of the far side from Jupiter. It’s named after Simon Marius, who saw Jupiter’s big moons at about the same time as Galileo, and gave them the names they have now, suggested by Johannes Kepler.",
  },
  {
    id: "nicholson",
    name: "Nicholson Regio",
    kind: "region",
    lat: -33.1,
    lon: -6.4,
    km: 3900,
    note: "Dark, old ground, south of the middle of the side facing Jupiter. It’s named after Seth Nicholson, who found four of Jupiter’s little outer moons between 1914 and 1951.",
  },
  {
    id: "perrine",
    name: "Perrine Regio",
    kind: "region",
    lat: 34,
    lon: -28,
    km: 3800,
    note: "Dark, old ground, north of the middle of the side facing Jupiter. It’s named after Charles Perrine, who found Himalia, in 1904, and Elara, in 1905: two of Jupiter’s little moons far out.",
  },
  {
    id: "barnard",
    name: "Barnard Regio",
    kind: "region",
    lat: -6.8,
    lon: -11.6,
    km: 3200,
    note: "Dark, old ground near the middle of the side facing Jupiter. It’s named after Edward Emerson Barnard, who found Amalthea in 1892: the first moon of Jupiter found since Galileo’s four, and the last found by eye at a telescope.",
  },
  {
    id: "melotte",
    name: "Melotte Regio",
    kind: "region",
    lat: -12,
    lon: 115,
    km: 4100,
    note: "Dark, old ground on the side Ganymede trails behind it as it goes round. It’s named after Philibert Melotte, who found Pasiphae, one of Jupiter’s little outer moons, in 1908, on a photograph.",
  },
  {
    id: "uruk",
    name: "Uruk Sulcus",
    kind: "sulcus",
    lat: 3.4,
    lon: -160,
    km: 2200,
    note: "A band of the paler, younger ground, crossed by long parallel ridges and grooves, where the ice was pulled apart. It was the first place Galileo looked at closely, in June 1996. It’s named after the city in what is now Iraq where Gilgamesh was king.",
  },
  {
    id: "harpagia",
    name: "Harpagia Sulcus",
    kind: "sulcus",
    lat: -11.8,
    lon: 46.5,
    km: 1400,
    note: "In May 2000 Galileo photographed part of this grooved band from closer than anywhere else on Ganymede, making out things 20 metres across. It’s named after the place where, in some tellings, Zeus, as an eagle, carried Ganymede off.",
  },
  {
    id: "phrygia",
    name: "Phrygia Sulcus",
    kind: "sulcus",
    lat: 12,
    lon: -20.6,
    km: 3700,
    note: "A long band of grooved ground, crossing the side facing Jupiter. It’s named after the kingdom in what is now Turkey where Ganymede was born.",
  },
  {
    id: "tros",
    name: "Tros",
    kind: "crater",
    lat: 11.14,
    lon: -27.26,
    km: 94,
    note: "A young crater 94 km across, with bright rays of fresh ice splashed out round it, one of the brightest spots on Ganymede. It’s named after Ganymede’s father, the king who gave his name to Troy.",
  },
  {
    id: "osiris",
    name: "Osiris",
    kind: "crater",
    lat: -38,
    lon: -166.31,
    km: 107,
    note: "One of Ganymede’s youngest big craters, 107 km across, its bright rays stretching hundreds of kilometres over the ground round it. It’s named after the Egyptian god of the dead.",
  },
  {
    id: "gilgamesh",
    name: "Gilgamesh",
    kind: "crater",
    lat: -62.84,
    lon: -124.83,
    km: 153,
    note: "A big impact basin far in the south, 150 km across. It’s named after the king of Uruk in one of the oldest stories ever written down, who went in search of a way never to die.",
  },
  {
    id: "achelous",
    name: "Achelous",
    kind: "crater",
    lat: 61.9,
    lon: -11.78,
    km: 40,
    note: "A crater 40 km across, raised on a low platform of the ice it threw out, like a pedestal. Its neighbour Gula is just to the north. It’s named after the Greek river god, Ganymede’s grandfather.",
  },
  {
    id: "kittu",
    name: "Kittu",
    kind: "crater",
    lat: 0.4,
    lon: 25.4,
    km: 15,
    note: "A small crater, 15 km across, with dark rays instead of bright ones, perhaps rock from whatever hit here, or from below the ice. It’s named after the Babylonian god of justice.",
  },
  {
    id: "neith",
    name: "Neith",
    kind: "crater",
    lat: 29.45,
    lon: -6.97,
    km: 90,
    note: "An old crater with a dome of ice in its middle, ringed by rough ground and a faint rim: the ice was too soft to keep a crater’s shape. It’s named after the Egyptian goddess of war and weaving.",
  },
  {
    id: "enki",
    name: "Enki Catena",
    kind: "catena",
    lat: 38.84,
    lon: -13.86,
    km: 160,
    note: "A chain of 13 craters in a line 160 km long, from a comet that passed close to Jupiter, was torn into pieces by its pull, and hit Ganymede one piece after another, as Comet Shoemaker–Levy 9 hit Jupiter in 1994. It’s named after the Sumerian god of fresh water.",
  },
  {
    id: "memphis",
    name: "Memphis Facula",
    kind: "facula",
    lat: 14.1,
    lon: -131.91,
    km: 361,
    note: "The ghost of a huge, ancient crater: a pale, round patch 360 km across, its rim and pit long since flattened as the ice it was made in slowly flowed, like a footprint in mud. It’s named after the ancient capital of Egypt.",
  },
];

export const ganymedeSiteAt = (lat, lon) => siteAt(GANYMEDE_SITES, GANYMEDE_RADIUS_KM, lat, lon);
export const ganymedePlaceName = (lat, lon) => placeNameFrom(GANYMEDE_SITES, GANYMEDE_RADIUS_KM, lat, lon);

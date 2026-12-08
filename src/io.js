// Standing on Io, the innermost of Jupiter's four big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names,
// turned round to east longitudes, from −180° to 180° (it gives Io's in west
// longitudes); 0° N 0° E is the middle of the side that always faces Jupiter. `km`
// is how big a place is across.
//
// Io is the most volcanic place known: Jupiter's tides, stretching and squeezing it as
// it goes round, keep its insides molten, and hundreds of volcanoes are erupting at
// once. Its yellows, oranges, reds and whites are sulphur and its frosts; the black
// spots, fresh lava. Its volcanoes are named after gods of fire, the Sun, thunder and
// smiths; its wide regions after places the Io of Greek myth wandered through, turned
// into a cow by Zeus and chased by a gadfly Hera sent.

import { IO_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its shape (km across: towards Jupiter, along its orbit, and up through its poles,
 * from Galileo's pictures), how far out from Jupiter's middle it goes round (km), its
 * pull at the ground (times the Earth's), and how fast you'd need to go to leave it
 * (km/s).
 */
export const IO_FACTS = { size: [3659, 3639, 3631], orbitKm: 421700, gravity: 0.183, escapeKms: 2.56 };

/**
 * `kind`: volcano (where a volcano's erupting, or has been, seen from a spacecraft or
 * the Earth), patera (a volcano's sunken floor, often a lake of lava), mountain,
 * region, plain or point.
 */
export const IO_SITES = [
  {
    id: "subjupiter",
    name: "Under Jupiter",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Jupiter, where Jupiter hangs straight overhead, nearly 20° across: nearly forty times as wide as the full Moon from home. It never moves from there. Only its light changes, from a thin crescent to full and back every 42 hours, as Io goes round it, and once each time round, at noon, it hides the Sun for over two hours.",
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
    note: "Io’s north pole. Jupiter sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Io’s south pole. Jupiter sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "loki",
    name: "Loki Patera",
    kind: "patera",
    lat: 13.01,
    lon: 51.21,
    km: 227,
    note: "The most powerful volcano in the Solar System: a lake of lava 200 km across, with a dark crust that cracks and sinks, and a raft of cooler rock in the middle. Every year or two, the crust founders from one side of the lake to the other, and Loki glows brighter for months. It’s named after the Norse trickster god.",
  },
  {
    id: "pele",
    name: "Pele",
    kind: "volcano",
    lat: -18.71,
    lon: 104.72,
    km: 30,
    note: "The first volcano seen erupting anywhere but the Earth. In March 1979, Linda Morabito, an engineer on Voyager 1, spotted a cloud over Io’s edge in a picture taken to steer by: Pele’s plume, 300 km high. What it throws up falls in a red ring 1,200 km across, round a lake of lava. It’s named after the Hawaiian goddess of volcanoes.",
  },
  {
    id: "prometheus",
    name: "Prometheus",
    kind: "volcano",
    lat: -1.52,
    lon: -153.94,
    km: 100,
    note: "Io’s Old Faithful: Voyager saw its plume, 100 km high, in 1979, and Galileo found it still going 20 years later, though it had moved 80 km west, to the end of a new lava flow boiling the frost away. It’s named after the Titan who stole fire for people.",
  },
  {
    id: "tvashtar",
    name: "Tvashtar Paterae",
    kind: "patera",
    lat: 62.76,
    lon: -123.53,
    km: 305,
    note: "A chain of sunken volcanic floors near the north pole. In 1999 Galileo caught a curtain of lava fountains here, 25 km long; in 2007 New Horizons, passing on its way to Pluto, filmed a plume 330 km high rising from it. It’s named after the Hindu smith of the gods.",
  },
  {
    id: "thor",
    name: "Thor",
    kind: "volcano",
    lat: 39.2,
    lon: -133.12,
    km: 100,
    note: "In August 2001 Galileo saw a plume rise 500 km above it, the tallest ever seen on Io, where nobody had seen a volcano before. It’s named after the Norse god of thunder.",
  },
  {
    id: "surt",
    name: "Surt",
    kind: "volcano",
    lat: 45.37,
    lon: 22.79,
    km: 75,
    note: "In February 2001, astronomers using the Keck telescope in Hawaii saw it erupt, from the Earth: the most powerful eruption anyone had seen anywhere. It’s named after the Icelandic fire giant.",
  },
  {
    id: "pillan",
    name: "Pillan Patera",
    kind: "patera",
    lat: -12.3,
    lon: 116.71,
    km: 69,
    note: "In 1997 it burst into life, throwing up a plume 140 km high, and within months a dark patch 400 km across had spread over part of Pele’s red ring. Galileo measured its lava hotter than any erupting on the Earth today, as hot as the Earth’s was billions of years ago. It’s named after the thunder and volcano god of the Mapuche, in Chile and Argentina.",
  },
  {
    id: "amirani",
    name: "Amirani",
    kind: "volcano",
    lat: 25.02,
    lon: -115.18,
    km: 100,
    note: "The longest active lava flow known, over 300 km long, still spreading as Galileo watched it. It’s named after a Georgian god of fire.",
  },
  {
    id: "masubi",
    name: "Masubi",
    kind: "volcano",
    lat: -50.29,
    lon: -57.3,
    km: 100,
    note: "A volcano far to the south whose dark lava flows spread hundreds of kilometres, and Galileo saw a plume rising from them. It’s named after a Japanese fire god.",
  },
  {
    id: "culann",
    name: "Culann Patera",
    kind: "patera",
    lat: -19.88,
    lon: -160.11,
    km: 29,
    note: "One of Io’s most colourful volcanoes: dark lava flows, with red and green deposits round them, in a pale yellow ring. It’s named after the Celtic smith god.",
  },
  {
    id: "boosaule",
    name: "Boösaule Montes",
    kind: "mountain",
    lat: -3.75,
    lon: 90.89,
    km: 540,
    note: "Io’s highest mountains: the southern peak is about 18 km high, twice as high as Everest. Io’s mountains aren’t volcanoes. As lava piles up, the crust under it is squeezed, and blocks of it are pushed up, tilted, and slowly slump. It’s named after the cave where Io gave birth to Epaphus, Zeus’s son.",
  },
  {
    id: "haemus",
    name: "Haemus Montes",
    kind: "mountain",
    lat: -70.12,
    lon: -46.61,
    km: 331,
    note: "A mountain 10 km high near the south pole, with bright frost on it. It’s named after the Balkan mountains, one of the places Io passed in her wanderings.",
  },
  {
    id: "euboea",
    name: "Euboea Montes",
    kind: "mountain",
    lat: -47.94,
    lon: 24.22,
    km: 275,
    note: "A mountain over 10 km high, one side of it slumped in a vast landslide, its rubble spread out beneath. It’s named after the Greek island, one of the places Io passed in her wanderings.",
  },
  {
    id: "hiiaka",
    name: "Hiʻiaka Montes",
    kind: "mountain",
    lat: -4.68,
    lon: -81.96,
    km: 500,
    note: "Two mountains whose matching shapes suggest they were once one, broken and slid apart. It’s named after the sister of Pele, the Hawaiian goddess of volcanoes.",
  },
  {
    id: "colchis",
    name: "Colchis Regio",
    kind: "region",
    lat: 2.47,
    lon: 151.58,
    km: 2860,
    note: "A great stretch of the far side from Jupiter, named after the land by the Black Sea that Io passed through in her wanderings.",
  },
  {
    id: "bosphorus",
    name: "Bosphorus Regio",
    kind: "region",
    lat: -2.3,
    lon: -120.57,
    km: 1607,
    note: "Named after the strait at Istanbul: its name means “cow’s ford”, after Io, who swam across it as a cow.",
  },
  {
    id: "media",
    name: "Media Regio",
    kind: "region",
    lat: 10.62,
    lon: -59.9,
    km: 2628,
    note: "A great stretch of the side Io leads with as it goes round Jupiter, named after an ancient land in what is now Iran, which Io passed through in her wanderings.",
  },
  {
    id: "tarsus",
    name: "Tarsus Regio",
    kind: "region",
    lat: -36.69,
    lon: -53.4,
    km: 1499,
    note: "Named after the city in Turkey, which Io passed through in her wanderings.",
  },
  {
    id: "chalybes",
    name: "Chalybes Regio",
    kind: "region",
    lat: 56.88,
    lon: -84.67,
    km: 760,
    note: "Named after the Chalybes, ironworkers by the Black Sea, whose land Io passed through in her wanderings.",
  },
  {
    id: "illyrikon",
    name: "Illyrikon Regio",
    kind: "region",
    lat: -70.88,
    lon: -177.77,
    km: 1000,
    note: "Named after Illyria, on the eastern shore of the Adriatic, which Io passed by in her wanderings.",
  },
  {
    id: "nemea",
    name: "Nemea Planum",
    kind: "plain",
    lat: -72.33,
    lon: 94.18,
    km: 888,
    note: "A high plain near the south pole, named after the valley in Greece where, in one telling, Zeus turned Io into a cow and gave her to Hera.",
  },
];

export const ioSiteAt = (lat, lon) => siteAt(IO_SITES, IO_RADIUS_KM, lat, lon);
export const ioPlaceName = (lat, lon) => placeNameFrom(IO_SITES, IO_RADIUS_KM, lat, lon);

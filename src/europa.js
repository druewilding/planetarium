// Standing on Europa, the second of Jupiter's four big moons: the places on it worth
// knowing. Latitudes and longitudes are from the IAU's gazetteer of planetary names,
// as east longitudes, from −180° to 180°; 0° N 0° E is the middle of the side that
// always faces Jupiter (the IAU's longitudes put the little crater Cilix at 182° W).
// `km` is how big a place is across.
//
// Europa is a shell of ice over an ocean. Its surface is young, so it has few craters:
// mostly long cracks and ridges (its lineae, thousands of kilometres long, left out
// here, as they don't fit a place's middle and size), and patches of chaos, where the
// ice broke up and froze again. Its craters and wide regions are named after Celtic
// gods, heroes and places; its other features after people and places in the Greek
// myth of Europa, carried off by Zeus from Tyre, and her brothers' search for her.

import { EUROPA_RADIUS_KM } from "./constants.js";
import { placeNameFrom, siteAt } from "./sites.js";

/**
 * Its size (km across), how far out from Jupiter's middle it goes round (km), its
 * pull at the ground (times the Earth's), and how fast you'd need to go to leave it
 * (km/s).
 */
export const EUROPA_FACTS = { size: [3122], orbitKm: 671100, gravity: 0.134, escapeKms: 2.03 };

/**
 * `kind`: crater, ring (the rings of cracks round a big impact), chaos (a patch where
 * the ice broke up and froze again), macula (a dark spot), region, or point.
 */
export const EUROPA_SITES = [
  {
    id: "subjupiter",
    name: "Under Jupiter",
    kind: "point",
    lat: 0,
    lon: 0,
    note: "The middle of the side that always faces Jupiter, where Jupiter hangs straight overhead, 12° across: twenty-three times as wide as the full Moon from home. It never moves from there. Only its light changes, from a thin crescent to full and back every three and a half days, as Europa goes round it, and once each time round, at noon, it hides the Sun for nearly three hours.",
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
    note: "Europa’s north pole. Jupiter sits on the horizon here, half of it hidden, and never sets.",
  },
  {
    id: "south",
    name: "South pole",
    kind: "point",
    lat: -90,
    lon: 0,
    note: "Europa’s south pole, never photographed close up: Galileo’s map has a blank here. Jupiter sits on the horizon, half of it hidden, and never sets.",
  },
  {
    id: "pwyll",
    name: "Pwyll",
    kind: "crater",
    lat: -25.2,
    lon: 88.6,
    km: 45,
    note: "One of the youngest big craters on Europa, 45 km across, with a peak in its middle. Bright rays of ice it threw out reach more than 1,000 km across Europa, lying over everything else. It’s named after Pwyll, the Welsh lord who traded places with the king of the otherworld for a year.",
  },
  {
    id: "cilix",
    name: "Cilix",
    kind: "crater",
    lat: 2.6,
    lon: 178.1,
    km: 15,
    note: "A small crater, 15 km across, that marks where Europa’s longitudes are measured from: it’s at 182° W, by definition, as the crater Airy-0 is at 0° on Mars. It’s named after one of Europa’s brothers, sent out to search for her.",
  },
  {
    id: "manannan",
    name: "Manannán",
    kind: "crater",
    lat: 3.1,
    lon: 120.3,
    km: 30,
    note: "A young crater 30 km across, which Galileo photographed close up. It’s named after the Irish god of the sea.",
  },
  {
    id: "taliesin",
    name: "Taliesin",
    kind: "crater",
    lat: -22.8,
    lon: -138,
    km: 50,
    note: "One of Europa’s biggest craters, 50 km across. It’s named after the bard of Welsh legend.",
  },
  {
    id: "tyre",
    name: "Tyre",
    kind: "ring",
    lat: 33.6,
    lon: -146.6,
    km: 149,
    note: "The scar of a big impact: rings of cracks and ridges 150 km across, round a smooth middle. Whatever hit here may have almost broken through the ice. It’s named after the city on the coast of what is now Lebanon, from where, in the Greek myth, Zeus, as a white bull, carried Europa off.",
  },
  {
    id: "callanish",
    name: "Callanish",
    kind: "ring",
    lat: -16.7,
    lon: 25.5,
    km: 107,
    note: "Another impact scar: rings of troughs 100 km across, as if the ice gave way like a skin over softer ice below. It’s named after the standing stones on the Isle of Lewis, in Scotland.",
  },
  {
    id: "conamara",
    name: "Conamara Chaos",
    kind: "chaos",
    lat: 9.7,
    lon: 87.3,
    km: 144,
    note: "The best known of Europa’s patches of chaos: rafts of ice, some of them kilometres across, broken apart, shifted and turned, and frozen into a jumble, as if they’d floated in slush or water below. Galileo photographed it close up in 1997. It’s named after Connemara, in the west of Ireland.",
  },
  {
    id: "murias",
    name: "Murias Chaos",
    kind: "chaos",
    lat: 22.4,
    lon: -83.8,
    km: 116,
    note: "A patch of chaos raised above the plains round it, nicknamed the Mitten for its shape. It’s named after one of the four cities of the Tuatha Dé Danann, the gods of Irish myth.",
  },
  {
    id: "thera",
    name: "Thera Macula",
    kind: "macula",
    lat: -46.7,
    lon: 178.8,
    km: 95,
    note: "A dark, jumbled patch, sunk below the plains round it. There may be a lake of water under it, inside the ice, a few kilometres down, holding as much as the Great Lakes of North America. It’s named after the island of Santorini, where Europa’s brother Cadmus stopped in his search for her.",
  },
  {
    id: "thrace",
    name: "Thrace Macula",
    kind: "macula",
    lat: -45.9,
    lon: -172.1,
    km: 180,
    note: "A dark patch where something from below seems to have welled up and flooded over the plains. It’s named after the land in northern Greece where Cadmus stopped in his search for Europa.",
  },
  {
    id: "tara",
    name: "Tara Regio",
    kind: "region",
    lat: -10,
    lon: -75,
    km: 1780,
    note: "In 2019, astronomers using the Hubble Space Telescope found table salt here, yellowed by Jupiter’s radiation: probably from the ocean, welled up through the ice. It’s named after the hill of Tara, where the High Kings of Ireland were crowned.",
  },
  {
    id: "annwn",
    name: "Annwn Regio",
    kind: "region",
    lat: 20,
    lon: 40,
    km: 2300,
    note: "A great stretch of the side facing Jupiter, named after Annwn, the otherworld of Welsh myth.",
  },
  {
    id: "dyfed",
    name: "Dyfed Regio",
    kind: "region",
    lat: 10,
    lon: 110,
    km: 1750,
    note: "Named after the old kingdom in south-west Wales, where Pwyll was lord.",
  },
  {
    id: "falga",
    name: "Falga Regio",
    kind: "region",
    lat: 30,
    lon: 150,
    km: 2500,
    note: "Named after Falga, an island of Irish myth, perhaps the Isle of Man, where the god Midir had a stronghold.",
  },
  {
    id: "powys",
    name: "Powys Regio",
    kind: "region",
    lat: 0,
    lon: -145,
    km: 2000,
    note: "Named after the old kingdom of mid-Wales.",
  },
  {
    id: "balgatan",
    name: "Balgatan Regio",
    kind: "region",
    lat: -50,
    lon: -30,
    km: 2500,
    note: "A great stretch of the south, named after the pass in Irish myth where the Tuatha Dé Danann, the old gods, drew back before battle.",
  },
];

export const europaSiteAt = (lat, lon) => siteAt(EUROPA_SITES, EUROPA_RADIUS_KM, lat, lon);
export const europaPlaceName = (lat, lon) => placeNameFrom(EUROPA_SITES, EUROPA_RADIUS_KM, lat, lon);

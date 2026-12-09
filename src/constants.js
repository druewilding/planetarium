// Sizes and distances shared by the astronomy, the eclipse geometry and the
// drawing, kept in one place so they can't drift apart.

export const AU_KM = 149597870.7;
export const SUN_RADIUS_KM = 695700;
export const MOON_RADIUS_KM = 1737.4;
export const EARTH_RADIUS_KM = 6371; // mean
export const MERCURY_RADIUS_KM = 2439.7; // mean
export const VENUS_RADIUS_KM = 6051.8; // mean, to the ground (its clouds are 50 to 70 km above that)
export const MARS_RADIUS_KM = 3389.5; // mean

// How long a day lasts, sunrise to sunrise, in Earth days.
export const MOON_DAY_DAYS = 29.530589; // (a month: new Moon to new Moon)
export const MERCURY_DAY_DAYS = 175.94; // (two of its years)
export const VENUS_DAY_DAYS = 116.75; // (it turns backwards, slowly: the Sun rises in the west)
export const MARS_DAY_DAYS = 1.0274912; // (a sol: 24 hours 39 minutes)

// Mars's two little moons: lumpy, so these are their mean radii (see `shapeKm` in
// satellites.js), and a day is from one sunrise to the next. Each keeps one face to
// Mars, as the Moon does to the Earth, so it turns once each time round it.
export const PHOBOS_RADIUS_KM = 11.08;
export const DEIMOS_RADIUS_KM = 6.2;
export const PHOBOS_DAY_DAYS = 0.31906; // (7 hours 39 minutes)
export const DEIMOS_DAY_DAYS = 1.26476; // (30 hours 21 minutes)

// Jupiter: a ball of hydrogen and helium with no ground, squashed by its fast turning.
// Its size is where the pressure is the same as the Earth's at sea level (1 bar), about
// where its clouds are; across the equator it's 7% wider than from pole to pole.
export const JUPITER_RADIUS_KM = 69911; // mean
export const JUPITER_EQUATOR_KM = 71492;
export const JUPITER_POLAR_KM = 66854;
// What's at its middle is still argued over. The usual answer is a core of rock and
// ice, a few times the Earth's size; Juno's measurements of its pull suggest the core
// is fuzzy, dissolved into the hydrogen far out from the middle. Here it's a ball of
// that size, for something to stand on (see WORLDS.jupiter).
export const JUPITER_CORE_KM = 10000;
export const JUPITER_DAY_DAYS = 0.41358; // (9 hours 56 minutes: the shortest day of any planet)

// Io, the innermost of Jupiter's four big moons: its mean radius (it's a little
// stretched towards Jupiter, by 15 km), and a day, sunrise to sunrise. It keeps one
// face to Jupiter, so it turns once each time round it, in 42 hours 28 minutes; going
// round the Sun with Jupiter adds about a minute to that.
export const IO_RADIUS_KM = 1821.6;
export const IO_DAY_DAYS = 1.769861; // (42 hours 29 minutes)

// Europa, the next one out: smaller than the Moon, an ice shell over an ocean. It
// keeps one face to Jupiter too, going round in 3 days 13 hours.
export const EUROPA_RADIUS_KM = 1560.8;
export const EUROPA_DAY_DAYS = 3.554094; // (3 days 13 hours 18 minutes)

// Ganymede, the third: the biggest moon in the Solar System, bigger than Mercury. It
// keeps one face to Jupiter, going round in 7 days 3¾ hours.
export const GANYMEDE_RADIUS_KM = 2634.1;
export const GANYMEDE_DAY_DAYS = 7.166387; // (7 days 4 hours)

// Callisto, the outermost: nearly as big as Mercury, and the most cratered world known.
// It keeps one face to Jupiter too, going round in 16 days 16 hours.
export const CALLISTO_RADIUS_KM = 2410.3;
export const CALLISTO_DAY_DAYS = 16.753553; // (16 days 18 hours)

// Saturn: like Jupiter, a ball of hydrogen and helium with no ground, and squashed even
// more by its turning: across the equator it's 11% wider than from pole to pole. Its
// size is where the pressure is the same as the Earth's at sea level (1 bar), just
// below the tops of its clouds.
export const SATURN_RADIUS_KM = 58232; // mean
export const SATURN_EQUATOR_KM = 60268;
export const SATURN_POLAR_KM = 54364;
// As for Jupiter (see JUPITER_CORE_KM), a ball for something to stand on: the Cassini
// spacecraft, watching Saturn's insides make its rings ripple, found its core fuzzy,
// its rock and ice spread through more than half of Saturn.
export const SATURN_CORE_KM = 12000;
export const SATURN_DAY_DAYS = 0.444027; // (10 hours 39 minutes, as its magnetic field turns)

// Saturn's seven big moons, from the inside out: their mean radii, and a day on each,
// sunrise to sunrise. Each keeps one face to Saturn, so it turns once each time it
// goes round; going round the Sun with Saturn adds a little to that (a minute on
// Mimas, nearly 14 hours on Iapetus).
//
// Mimas: the smallest round moon, with one huge crater, Herschel.
export const MIMAS_RADIUS_KM = 198.2;
export const MIMAS_DAY_DAYS = 0.942505; // (22 hours 37 minutes)
// Enceladus: brilliant white ice, over an ocean that sprays out of its south pole.
export const ENCELADUS_RADIUS_KM = 252.1;
export const ENCELADUS_DAY_DAYS = 1.370393; // (32 hours 53 minutes)
// Tethys: nearly pure ice, split by a canyon three quarters of the way round it.
export const TETHYS_RADIUS_KM = 531.1;
export const TETHYS_DAY_DAYS = 1.888134; // (45 hours 19 minutes)
// Dione: cratered ice, streaked with bright cliffs.
export const DIONE_RADIUS_KM = 561.4;
export const DIONE_DAY_DAYS = 2.737612; // (2 days 18 hours)
// Rhea: Saturn's second biggest moon, old and cratered.
export const RHEA_RADIUS_KM = 763.5;
export const RHEA_DAY_DAYS = 4.5194; // (4 days 12 hours)
// Titan: the biggest, bigger than Mercury, under air thicker than the Earth's.
export const TITAN_RADIUS_KM = 2574.7;
export const TITAN_DAY_DAYS = 15.969115; // (15 days 23 hours)
// Iapetus: far out, one side bright, the other dark, with a ridge round its middle.
export const IAPETUS_RADIUS_KM = 734.3;
export const IAPETUS_DAY_DAYS = 79.920281; // (79 days 22 hours)

// Uranus: an ice giant. Under a few thousand km of hydrogen and helium, a hot, dense
// fluid of water, ammonia and methane makes up most of it, round a core of rock. It's
// hardly squashed (2% wider across the equator than from pole to pole); its size is
// where the pressure is the same as the Earth's at sea level (1 bar), just under the
// tops of its clouds.
export const URANUS_RADIUS_KM = 25362; // mean
export const URANUS_EQUATOR_KM = 25559;
export const URANUS_POLAR_KM = 24973;
// As for Jupiter (see JUPITER_CORE_KM), a ball for something to stand on: models put a
// core of rock and iron about the Earth's size at its middle, though no one knows how
// sharp its edge is.
export const URANUS_CORE_KM = 5000;
// (It turns backwards, as Venus does: once in 17 hours 14 minutes. Its year is so long
// that sunrise to sunrise, near the equator, is only a second or two shorter.)
export const URANUS_DAY_DAYS = 0.71832; // (17 hours 14 minutes)

// Uranus's five big moons, from the inside out: their mean radii, and how long each takes
// to turn once (each keeps one face to Uranus, so it turns once each time it goes round).
// Uranus lies on its side, and so do they: for decades at a time the Sun circles over one
// pole, so a day, sunrise to sunrise, is that long only in the years around the equinoxes.
//
// Miranda: small and patched together, with cliffs 10 km high.
export const MIRANDA_RADIUS_KM = 235.8;
export const MIRANDA_DAY_DAYS = 1.413479; // (33 hours 55 minutes)
// Ariel: the brightest, its ground split by valleys.
export const ARIEL_RADIUS_KM = 578.9;
export const ARIEL_DAY_DAYS = 2.520379; // (2 days 12 hours)
// Umbriel: the darkest, old and cratered.
export const UMBRIEL_RADIUS_KM = 584.7;
export const UMBRIEL_DAY_DAYS = 4.144177; // (4 days 3 hours)
// Titania: the biggest, cracked by canyons.
export const TITANIA_RADIUS_KM = 788.9;
export const TITANIA_DAY_DAYS = 8.705872; // (8 days 17 hours)
// Oberon: the outermost, old and cratered, with a mountain on its edge.
export const OBERON_RADIUS_KM = 761.4;
export const OBERON_DAY_DAYS = 13.463239; // (13 days 11 hours)

// Neptune: the other ice giant, a little smaller than Uranus but heavier. As in Uranus,
// a hot, dense fluid of water, ammonia and methane under a few thousand km of hydrogen and
// helium makes up most of it, round a core of rock. It's squashed by 1.7%; its size is
// where the pressure is the same as the Earth's at sea level (1 bar), just under the tops
// of its clouds.
export const NEPTUNE_RADIUS_KM = 24622; // mean
export const NEPTUNE_EQUATOR_KM = 24764;
export const NEPTUNE_POLAR_KM = 24341;
// As for Uranus (see URANUS_CORE_KM), a ball for something to stand on: a core of rock and
// iron a little smaller than the Earth, though no one knows how sharp its edge is.
export const NEPTUNE_CORE_KM = 5000;
// (It turns once in 15 hours 58 minutes, the IAU's rate, which is the same as the turn of
// two long-lived marks near its south pole: Voyager 2's radio measurements gave 16 hours
// 7 minutes. Its year is so long that sunrise to sunrise is less than a second longer.)
export const NEPTUNE_DAY_DAYS = 0.66527; // (15 hours 58 minutes)

// Triton: Neptune's one big moon, going round backwards, probably caught from beyond
// Neptune long ago. It keeps one face to Neptune, so it turns once each time it goes
// round, backwards too. For decades at a time the Sun circles over one pole, so a day,
// sunrise to sunrise, is that long only near the equator, or in the years around the
// equinoxes.
export const TRITON_RADIUS_KM = 1353.4;
export const TRITON_DAY_DAYS = 5.876854; // (5 days 21 hours)

// Pluto: a dwarf planet out in the Kuiper belt, a little smaller than the Moon, rock under
// ice. It and Charon, half its size, go round a point between them, 2,100 km out from
// Pluto's middle, each keeping one face to the other: so each turns once each time
// round, backwards. Its year is so long that sunrise to sunrise is well under a minute
// shorter than a turn.
export const PLUTO_RADIUS_KM = 1188.3;
export const PLUTO_DAY_DAYS = 6.38678; // (6 days 9 hours)

// Charon: Pluto's big moon, kept face to face with it.
export const CHARON_RADIUS_KM = 606.0;
export const CHARON_DAY_DAYS = PLUTO_DAY_DAYS;
// (How much of the pair's weight is Charon's: so how far out from Pluto's middle, as a share
// of the way to Charon's, the point they go round is. Pluto: 870.3 km³/s²; Charon: 106.1.)
export const CHARON_SHARE = 106.1 / (870.3 + 106.1);

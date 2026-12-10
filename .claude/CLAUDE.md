# planetarium

An accurate, explorable sky in the browser: stand anywhere on Earth (or the Moon, Mercury, Venus, Mars, Phobos, Deimos, Jupiter's four big moons, Saturn's seven, Uranus's five, Triton, Pluto, Charon, or in Jupiter, Saturn, Uranus or Neptune) at any moment, or lift off above it, or float over the Sun. Plain HTML,
CSS and JS modules with **no build step**, served as-is on GitHub Pages and installable as an offline app. The README is
kept short: a two-paragraph overview, controls, the link format, running it, and the data and credits. Keep those in
step (a new world or a big feature may need a few words in the overview; new data always needs a credit), but don't
add feature-by-feature detail or a project structure back.

The goal behind it all: point a phone at the real sky and learn what's there. Accuracy to the eye on a phone comes
first.

## Working on it

- **Node comes from fnm:** run `eval "$(fnm env)"` before any `node`, `npm` or `npx`.
- **Never commit or branch.** Suggest a conventional commit message with a capitalised description instead.
- **Checks before calling anything done:** `npm test` (Vitest), `npm run lint:check`, `npm run format:check`. Look at
  the whole lint output, not just its last line.
- **ESLint and Prettier disagree about quotes.** ESLint wants double quotes and rejects template literals with nothing
  in them; Prettier turns a string full of `"` into single quotes. For HTML in strings, leave attributes unquoted
  (`<p class=note>`), use single quotes inside (`title='…'`), or `"`.
- **Every file the page loads goes in `APP_SHELL` in `sw.js`.** A test fails if one is missing.
- **Libraries come from a CDN** through the import map in `index.html`. `three` and `astronomy-engine` are exact dev
  dependencies too, for the tests; `npm run importmap` keeps the two in step.

## Tests

- Tests live in `test/` (singular), one file per module.
- `src/main.js` needs WebGL and a page, so it can't be tested. Put logic in small pure modules that it calls
  (`tonight.js`, `trail.js`, `deepsky.js`, `overviewZoom` in `ui/view.js`, `searchMatches` in `ui/panels.js`) and test
  those. New behaviour gets tests.
- Check against the real thing where you can: published eclipse and moon-event times, Horizons positions, guidebook
  answers (what's visible by eye).

## Looking at it

- Serve the folder (`npm run dev`, or any static server) and drive headless Chrome over the DevTools protocol
  (`--remote-debugging-port`), waiting for the sky to load. A one-shot `chrome --headless --screenshot` never finishes
  the network fetches.
- Check a desktop size (1280×800) and a phone (390×844), and watch for console errors. A shader that fails to compile
  only shows up there.
- GLSL has reserved words that JavaScript doesn't (`half`, `input`, `output`…).
- A Chrome profile that has opened the app before keeps its service worker, which can serve a stale mix of old and
  new files after `sw.js` changes (a `?nocache=` query doesn't get past it). If something looks broken that the code
  doesn't explain, serve the folder on a fresh port before believing it.

## How the sky works

- **Frames:** the stars, constellations, Milky Way and deep-sky objects sit in J2000 equatorial coordinates inside
  `overlays.eqj`, which turns with the sky. The world frame is the horizon: y up, −z north, x east.
- **Real brightness:** everything is in cd/m² and lux, and the eye adapts (`exposure`). Whether anything faint shows
  comes from the sky's brightness right behind it: Schaefer's limiting magnitude for points, and surface contrast with
  Ricco's area for extended things (`deepsky.js`). With no air (or Atmosphere off), the eye adapts to the sunlit
  ground, as bright as the world's `rock` (`groundAlbedo`: no darker than the Earth's, as drawn), so pale Io doesn't glare white.
- **JavaScript and GLSL twins:** the same sums live in JS (for labels, picking, the info panel) and in shaders (for
  drawing): `airmass` and `limitingMag` in `deepsky.js` and `glsl.SEEING`, `seeing()` and `scene/deepsky.js`, the
  projection in `projection.js` and `glsl.PROJECTION`, the red ring round the Earth in `eclipses.js` (`ringLight`) and
  `bentSun` in `scene/earth.js`, the rings' profile and shadow in `rings.js` (`ringSums`, `ringCrossing`) and `RING_LOOKUP` in
  `scene/rings.js`, Enceladus's jets in `plume.js` (`jetsDensity`, `broadDensity`, `phase`) and `scene/jets.js`. Change both together.
- **Distances** go through `space.js`'s Sun-centred J2000 frame, never Earth-only shortcuts: everything should work
  from any viewpoint (the Moon, Mercury, Venus, Mars, Phobos, Deimos, Jupiter and its four big moons, Saturn and its seven, Uranus and its five, Neptune and Triton, Pluto and Charon).
- **Worlds:** `world` in `main.js` is "earth", "moon", "mercury", "venus", "mars", "phobos", "deimos", "jupiter", "io", "europa", "ganymede", "callisto", "saturn", "mimas", "enceladus", "tethys", "dione", "rhea", "titan", "iapetus", "uranus", "miranda", "ariel", "umbriel", "titania", "oberon", "neptune", "triton", "pluto", "charon" or "sun". Check a name from outside (a link) with `isWorld`, never `WORLDS[name]`, which is true for "constructor". `loc` is always your place on the Earth (its time
  zone runs the clock, and Go home goes there); anywhere else, `worldSpot` is where you stand, and `here()` is whichever
  applies. `worlds.js` places you on any world and gives its horizon frame; `computeSky`'s `above` carries `world`.
  From the Moon it adds `sky.earth`, has the Earth cover the Sun, and marks the Moon as underfoot. From a planet
  (Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto: `isPlanetWorld`) it works everything out from there (`skyFromPlanet`: light-time from where you are,
  magnitudes and phases lit as seen from there), marks that planet `underfoot` in `sky.planets`, and puts the Earth
  and the Moon in `sky.far`, drawn as planets are. A planet with moons of its own (Mars, Jupiter, Saturn, Uranus, Neptune, Pluto: `moons` in its `WORLDS`
  entry) has them overhead: `moonsOf` treats the planet you're on (`underfoot`) as the ground, not a disc beside
  them, `updateNearMoons` draws them as lumpy ellipsoids (`shapeKm` in `satellites.js`), and `moonsOverSun` takes
  what they cover out of the Sun's light. Up above such a planet or one of its moons, their orbits are drawn in
  perspective (`drawNear` in `scene/moonorbits.js`, split finer where they pass near you, hidden behind the balls from
  `ballsNear`); from further off, flat on the sky round the planet (`draw`). The Moon's orbit and the Earth's are in
  `scene/orbits.js`, under the same two settings as the other moons' and planets' (`moonOrbits`, `planetOrbits`). Close by a planet,
  the stretch of its orbit beside it is drawn from samples an hour or so apart (`localRing`): the ring's own, two days
  apart, are up to 15 km off between them, which bends the line from Phobos. The sharp turn that's left, where the near
  stretch meets the rest of the orbit at the point the planet is heading for (and the one it's coming from), is true
  perspective, like railway lines meeting at the horizon, not a bug. A planet's moon you can stand on (Phobos, Deimos, Jupiter's big four, Saturn's seven, Uranus's five, Triton, Charon: `orbits` and `satellite`
  in its `WORLDS` entry, `planetAbove`, `MOON_WORLDS`) is out among the planets too (`isPlanetWorld`): its centre and axes come
  from its orbit (`moonOffset` in `satellites.js`; x towards the planet, as the IAU's longitudes have it), and the
  planet it goes round, a quarter of the sky from Phobos, is drawn as that planet's globe at true size (never
  enlarged: `shownRadius`), not a disc; it hides what's behind it (`behindPlanetAbove`, and close up `satelliteGeometry`
  works with true angles), can cover the Sun (`skyFromPlanet`), lights the ground (`planetshineLux` in `planetshine.js`)
  and helps set the eye. Its globe's radius there is `globeRadiusKm` (Jupiter's clouds, not its core). The card's
  text for each such moon is data (`ON_MOON_WORLD`, `FROM_SIBLING` in `ui/info.js`; Saturn's and Uranus's moons seen from each other are worked out from their orbits, `siblingNote`), so a new one is mostly an entry there, with its sites file, map and `SEARCH` and `SIBLING_SEARCH` (its globe is made from `MOON_WORLDS`). The moon you stand on is `underfoot` in `moonsOf`. Place names scale with the world's size
  (`siteAt`). Each world's settings are in its `WORLDS` entry (whether it's `airless`, its `albedo`
  from above, how high you go over it, `heights`, and how long its `day` is), so a new world is mostly one entry
  there. `airless()` in `main.js` (`hasAir` in `worlds.js`) is for anything about air: the black sky by day, twilight,
  refraction, the eye set by the ground, the haze. `offEarth()` is for whatever only makes sense on the Earth (its
  terrain, light pollution, the Sun's path today (off it, `updateDayPath` draws it through a whole day there), Tonight, Earth rise/set searches); `onMoon()` and `onPlanet()` for the
  rest. Rise and set off the Earth come from `riseSetOn` in `sites.js`; each world's places and map are in
  `places.js` (`lunar.js`, `mercury.js`, `venus.js`, `mars.js`, `marsmoons.js`, `jupiter.js`, `saturn.js`, `uranus.js`, `neptune.js`, `io.js`, `europa.js`, `ganymede.js`, `callisto.js`, `mimas.js`, `enceladus.js`, `tethys.js`, `dione.js`, `rhea.js`, `titan.js`, `iapetus.js`, and Uranus's five together in `uranusmoons.js`, `triton.js`, `pluto.js` and `charon.js`). Each world with air has its own entry in
  `ATMOSPHERES` (`scene/atmosphere.js`): Mars's dust scatters differently in each colour (`mie`, `mieExtinction` and
  `mieG` can each be one number or three). The sky texture is half floats (at most 65,504 cd/m²), so an atmosphere whose sky gets brighter than that sets `store` to keep it smaller there (Mars: an eighth), and `skyAt` scales it back up. Flights between the planets swing round the Sun (`voyage.js`). Each glide ends a third of the destination's `glideEnd` over it, or, over a world you hover above, a third of the way down from it to `arrive` (`glideEndKm`, `ARRIVE_NEARER`); from a moon to its own planet it's never further out than the moon (a guard: the way would head back through it). On the way, the world ahead is drawn as its own globe long before you change over to it (`arriving` in `main.js`: enlarged like a planet's disc, easing to true size slowly enough that it never shrinks on screen (`enlargedOnArrival`), cross-faded from its point, lit as it will be close up), so nothing swaps; and far from the Earth (`OUT_AU`), `computeSky` places bodies by the light reaching you there, not the Earth.
- **Clouds** (`clouds()` in `main.js`: a world's `clouds` deck, Venus's `VENUS_CLOUDS` in `clouds.js`, and
  Jupiter's `JUPITER_CLOUDS`, Saturn's `SATURN_CLOUDS`, Uranus's `URANUS_CLOUDS` and Neptune's `NEPTUNE_CLOUDS`, all made by `giantAir` in `giantair.js` from each planet's
  numbers in `jupiterair.js`, `saturnair.js`, `uranusair.js` and `neptuneair.js`, and Titan's haze, `TITAN_HAZE` in `titanair.js`, each with the same functions;
  Titan's also has `colours`, how much thicker it is in red, green and blue, so the Sun shows through it orange, and
  `word`, "haze", for words on screen): above them, the thin air is drawn
  as the Earth's is (`ATMOSPHERES[world]`, its ground the clouds' top, which is also its globe's radius,
  `globeRadiusKm`). In and below them, `deck.light` gives the fog or overcast (the `overcast` term in the sky shader
  and `skyRadiance`) and the hot air's own glow, and `deck.above` dims everything straight through
  (`throughClouds`, `uExtK`). A flight there hovers at `heights.arrive`, and the height buttons step through
  `heights.stops` (`nextHeight`), with a note at each (`heightNote`, `jupiterHeightNote`, `saturnHeightNote`, `uranusHeightNote`, `neptuneHeightNote`, `titanHeightNote`). Titan is both a moon world and a
  clouded one: its globe from above is the top of its haze (`hazeTopsMap`), not its map, which is only for the map
  panel. Seen from another moon, it's as big as its haze top too (`seenKm` in `satellites.js`); from under the haze,
  Saturn's globe is hidden (`cloudVeil`) and its light on the ground dimmed by the haze.
- **Jupiter, Saturn, Uranus and Neptune** (`GIANTS` in `worlds.js`, `giant()` in `main.js`; their cards share `giantUnderfoot`,
  `giantOverview` and `sunOnGiant`, from the `GIANT` table in `ui/info.js`) have no ground. **Jupiter**'s `radiusKm`
  is its core's, 60,000 km below the clouds (`JUPITER_CORE_KM`; Saturn's, 46,000 km; Uranus's, 20,000 km; Neptune's, 19,600 km), so heights over it are from
  there (`belowTops` turns them into depths below the clouds, and `jupiterDepthText` into
  words on screen, for both the status line and the card). Use
  `globeRadiusKm` for its size anywhere it's a globe (voyages, arriving, what's in view), never `radiusKm`. It's
  squashed: `surfaceLift` raises the surface over its equator and lowers it at the poles (`positionOn`,
  `abovePoint`, `glide`), and `earth.js` draws its globe as an ellipsoid (`equatorKm`, `squash`), with its big
  moons' shadows (`casters`). Anything in `main.js` that treats it as a ball under you (`inGlobeRadii`,
  `belowRadius`) uses the ball that fits its surface right there, `globeRadiusKm + surfaceLift`, so you're never
  inside it near the poles. Its map turns with the Great Red Spot (`jupiterSpin`), not System III. In the air of a
  clouded world (`carriedRound`), `turnWithWorld` carries you round with it (`worldTurn`) instead of holding you
  still against the stars; a link written meanwhile keeps the moment that started (`carriedFrom`), and opening one
  takes off now, over the same place. The card's sky "from the ground" (`skyFromGround`) is where you are in a giant's
  air, and its cloud tops above that, never its core.
- **Uranus** lies on its side and turns backwards: its axes are the IAU's (`uranusAxes`), whose north pole is the
  one on the north side of the Solar System's plane, 82° from the ecliptic's, so the Sun rises in the west, and for
  decades at a time it never sets over one pole's half and never rises over the other's. Hubble sees only its north
  now: the south of its map is the north's bands, mirrored (`tools/fetch-uranus-map.sh`). Its sky's methane is
  drawn as the Earth's ozone is (`ozone` in `ATMOSPHERES.uranus`, a layer over the clouds), and its globe's billows
  are fainter (`billows` in `HAZES`, `earth.js`). Its rings are drawn by the same shader as Saturn's (`scene/rings.js`), from a profile built from a table of its rings (`URANUS_RINGS`, `uranusRingProfile` in `rings.js`, a km a step); each ringed planet has its own profile textures (`RING_UNIFORMS[planet]`) and parts (`RING_SYSTEMS`), and `ringMeshes` in `main.js` holds one mesh each. They're as dark as they really are, so only the epsilon ring shows much.
- **Neptune** is Uranus's twin in the code (`neptune.js`, `neptuneair.js`, `ATMOSPHERES.neptune`, `HAZES.neptune`),
  but upright: its axes are the IAU's (`neptuneAxes`), turning once in 15 hours 58 minutes (astronomy-engine's rate,
  which matches the cloud marks Karkoschka timed, not Voyager 2's radio 16 hours 7 minutes). Hubble sees only a
  little past its equator now: its map's far north is the south, mirrored and blended in from 20° N
  (`tools/fetch-neptune-map.sh`). Its rings aren't drawn (no `rings` in its `WORLDS` entry): the Adams ring's arcs
  would need a profile that changes round the ring, which `ringSums` can't do.
- **Triton** goes round backwards, so it's set up as Uranus's moons are (`lockedAxes(id, ms, true)`): its north pole
  is the IAU's (checked in its test), on Neptune's north side, and its leading side is at 90° E. It has a whiff of
  nitrogen air, far too thin to light the sky, so it's `airless`. Its seasons are strong (the Sun 50° south of its
  equator in 2000, 29° in 2026, crossing it around 2046), so its card's day, Neptune-shine and eclipse notes are its
  own (`ON_MOON_WORLD.triton` in `ui/info.js`: `dayNote`, `planetText`). Voyager 2 saw only the south: its map's
  north is made up by stretching the ground seen south of each gap northwards, blurred along the rows
  (`tools/fetch-triton-map.sh`), not flipped from the south as Uranus's moons' are, since its bright polar cap
  would have shown twice. Its geysers are `plume` sites (`siteAt` treats them as points). With no other moon of
  Neptune's to stand on, its card has no Moons section (`moonWorldOverview`).
- **Pluto and Charon** are set up as Mars and Phobos are (`plutoGlobe` beside `marsGlobe` in `main.js`; `plutoUnderfoot`,
  `plutoOverview`, `sunOnPluto` and `ON_MOON_WORLD.charon` in `ui/info.js`). astronomy-engine's Pluto is the point it and
  Charon go round, 2,100 km from Pluto's middle: `satellites.js` registers the shift to its middle with
  `setCentreShift` in `astro.js`, which `helioVector` (and so `seenFrom`) and `WORLDS.pluto.centre` use; without it,
  Pluto would be 6° out from Charon. Pluto's axes are Charon's orbit (`plutoAxes`: x towards Charon, z up its pole,
  the IAU's north), Charon's the usual `lockedAxes`. Charon is 3.8° across from Pluto, so it's drawn as its own
  globe there (`globeInSky` in its `WORLDS` entry, `globeInSky()` in `main.js`: never enlarged, its disc hidden, its
  map loaded with Pluto's, ringed and zoomed to as a planet is; up above Pluto, moved behind Pluto's shell whenever it's further off than Pluto, `BEHIND_PLANET_SHELL`), and its card from Pluto says it never moves
  (`STILL_MOONS`). Pluto's map is NASA's colour map from New Horizons (enhanced colour), Charon's the black and white mosaic,
  tinted; both have their unseen south filled in from the north (`tools/fetch-pluto-maps.sh`). Long, narrow places (Belton Regio, 3,300 km by a few hundred) get a smaller
  `km` than the gazetteer's, since `siteAt` takes them as round.
- **The Sun** (`WORLDS.sun`, `star`; `sun.js`) has no ground: its `radiusKm` is the photosphere, you're always up
  (no Land: `riseBtn` hidden), a flight there comes in over its north pole (`heights.over`, `arrivalSpot`) at
  Parker Solar Probe's closest, its glide ending right there (`glideEndKm`), with no coming down or turning after
  it: `settleOver` swaps to your spot's own frame and turns the view to match, so nothing moves on screen, and
  the height buttons step through `SUN_STOPS`, never below `heights.lowest`
  (400 km, where − is greyed out), with a note at each (`sunHeightNote`). `isPlanetWorld` counts it (the sky's from the Sun, as from a
  planet), and `skyFromPlanet` marks `sky.sun.underfoot`: not picked or named, as a planet you're on isn't (a click on it picks it through `selectWorld`, and `isWorldBelow` counts it). A link there with no `up` (one written on the way in) goes aloft anyway (`applyLink`), and `comeDown` does nothing there. `sun.js` imports only `constants.js`: `worlds.js` needs it. Close up it's its own globe (`createEarth` with
  `glowing`: no map, its face as bright as it is, darker and redder towards its edge, its granules cellular noise
  fading in by pixel size, and the corona as an added shell, Baumbach's sums by how close the line of sight passes);
  `sun.mesh` (the flat disc) is hidden while the globe is more than a few pixels across. Its face sets the eye
  (`SUN_FACE`, not lit by anything, so no `litPartInView`), and the globe's `local` shows it as dazzling as its
  disc is from home, a little dimmer once it fills the view so the granules show. Its cards are `sunBelow` and
  `sunOverview` in `ui/info.js`; over it, `position` and `moonRows` are left out (no horizon). Its map
  (`textures/sun.svg`) is plain, and has no night side (`allDay` in `PLACES.sun`). No sunspots or prominences:
  they come and go in days.
- **Uranus's moons** turn backwards with it: `lockedAxes(id, ms, true)` puts their north poles down their orbits'
  poles, as the IAU has them (Uranus's side), so their leading sides are at 90° E, not 90° W. The Sun circles over
  one pole for decades, so their cards' day, Uranus-shine and eclipse notes come from `uranusMoon` in `ui/info.js`
  (`dayNote`, `planetText`), not the usual ones. Voyager 2 saw only their south: their maps' north is made up from
  it (`tools/fetch-uranus-moon-maps.sh`). How each looks from the others is worked out, as for Saturn's (`siblingNote`, `MOON_LOOKS`).
- **Saturn's rings** close up (`scene/rings.js`): a shell round you at 912 (in front of the giants' globes at 915,
  behind a moon's at 910), drawn after the Sun and the planets (`renderOrder` 6.5) so they dim what's behind them;
  whatever's in front (the globe, the moons in `uMoons`) is left out per pixel. Each pixel meets the ring plane,
  averages the profile (`data/saturn-rings.json`, Cassini's radio occultation, every 10 km) over the span it covers
  from running sums (`ringSums`), and is lit by the single-scattering sums for a layer of particles, from the Sun's
  side or through them, with Saturn's shadow. From far off, on the sky, they're still `scene/planets.js`'s. Their
  shadow on the clouds is in `earth.js` (`ringed`); on you, `moonsOverSun` takes it out of the Sun's light and sets
  `sky.sun.behindRings` for the card. The profile loads at start; until it's in, there are no rings close up.
  Once it's in, `setRingsOf` hands it to `satellites.js` too: a moon's `light` then includes the rings' shadow
  (`ringLight` is their share alone; "dark in Saturn's shadow" is `light / ringLight < 0.5`), and moonEventsBetween
  finds `rings` events, in it but out of Saturn's. Saturn's moons' globes draw it per pixel (`ringedPlanet` in
  `earth.js`, with `ringAxes`). Only Mimas, Tethys, Rhea, Titan and Iapetus ever get it (`ringShadow` in their
  ON_MOON_WORLD entries); Enceladus's and Dione's orbits are too flat.
- **Enceladus's jets** (`scene/jets.js`): a shell at 905 (in front of its globe at 910, behind the ground at 900),
  added on top (`renderOrder` 6.6), shown on or above Enceladus or flying in. Each pixel steps through the jets
  (fine, even steps, only in the little room over the pole they're in) and the broad plume (coarser, packed round
  where the line of sight comes nearest the ground) separately: the jets are a few km wide, and coarser steps show as
  grain or bands. Anything with a hard edge shows that way too, so the plume's edge and Enceladus's shadow are soft.
  `plumeStrength` is how strong they are along Enceladus's orbit; `lit` its sunlight past Saturn and its rings.
- **Spacecraft** (the ISS, Tiangong, Hubble) are in `spacecraft.js`; "satellite" in the code means a planet's moon.
  Their orbits are CelesTrak's two-line elements (from the sister project `planetarium-orbits`, which gathers
  them every few hours, `ORBITS_URL`; CelesTrak itself only for any it hasn't), run through SGP4 (`satellite.js`, loaded as jsDelivr's one-file
  `+esm`). SGP4's frame goes through the Earth's axes to J2000, and from the ground you stand on the Earth's flattened
  shape (`groundPosition`), not the sphere `worlds.js` uses: at 400 km the difference is degrees. An orbit is only
  trusted for `KNOWN_FOR_DAYS` either side of its date. What each is over comes from `groundTrack` and `regions.js`
  (Natural Earth's countries and seas, `data/regions.json`, fetched the first time a card wants it). The Webb telescope (`far`) is out at L2, where SGP4 doesn't
  work: its path is a table from Horizons (`data/jwst.json`, `pathOrbit`), with its own card (no passes). Checked against Horizons (`-170`, ask for `TIME_TYPE=UT`).
  Go there rides one (`ride.js`, `aloft.ride` in `main.js`; from another world, the voyage glides high over where it is, or straight out to Webb, `to.pos` in `voyage.js`): you're up aloft as in Lift off, but `updateRide` sets
  your place and frame from the craft every frame, and the ridden craft drops out of `sky.spacecraft` (under 1 km).
  Anything that takes you elsewhere calls `stepOff`.
- **Up above the Earth or the Moon** (Lift off) the view is held still against the stars. The info panel still talks about the
  sky from your spot on the ground (`skyFromGround`) for what's up and when it rises, but distances, sizes and
  brightness in its Facts come from where you really are (`here`, via `fromYou` in `info.js`). `computeSky` with
  `above` corrects the Moon's and planets' brightness for the viewpoint (astronomy-engine's `Illumination` is
  geocentric). Rising, the land sinks (`sinkLand`) and fades into the globe below (`landFall`): hills as if all at
  their typical distance, flat ground to the globe's own horizon (`belowRadius`), so the two meet as one fades;
  `uSunk` makes the shaders use the sunk edge (`landAlt`) with no hills too. Globes are drawn on shells whose
  distance decides what's in front (`shellOrder` in `earth.js`): a planet with moons is behind the moons' globes.
- **Brave adds noise to pixels read through a canvas.** Never read data images that way: PNG tiles are decoded by
  hand (`png.js`). (Averaging a picture is fine: `earth.js` reads the day map at 1° for the eye's adaptation.)
- **The Earth close up** (`earthpatch.js`, `scene/earthpatch.js`): an 8 × 8 patch of NASA GIBS tiles (Blue Marble,
  Black Marble) where the middle of the view meets the Earth, at the zoom where a map pixel is about a screen pixel.
  The whole-Earth maps are the same layers (`tools/fetch-earth-maps.mjs`), so they blend. Close up, the eye adapts
  to the ground in view (`albedoInView`); from 2,000 to 20,000 km it hands back to a fixed quarter. In shaders, a
  pixel just off a discarded edge still computes for its neighbours' derivatives: keep its sums finite.
- **Elevation tiles can't tell sea from land;** water comes from OpenFreeMap's map tiles instead.

## Data

- `data/` is generated by the scripts in `tools/` (each says how to run it at the top). `data/` is in
  `.prettierignore`: keep the files compact.
- `textures/milkyway.jpg` has the blurry glows of clusters and galaxies filled in (`tools/clean-milkyway.py`), since
  the deep-sky layer draws them. Re-run it if objects are added to `data/deepsky.json`.
- Place and mountain names come from the sister project `planetarium-labels` (static JSON squares). Don't add
  calls to Overpass.

## Words on screen

- Plain British English for anyone curious, not astronomers: explain a term the first time ("light-years", "Ricco's
  area"), or leave it out. Sentence case. Curly apostrophes (’) in visible text.
- Notes in the info panel link any planet, moon, constellation, named star or named deep-sky object they mention, by
  name (`linkMentions`), so write names out in full.
- Speeds of time are capped at ±12 hours a second: anything faster on the Earth felt sickening (see `PLAN.md` for
  letting it run faster where the sky turns more slowly).

## Other places

- Blog notes about building it are in `../druewilding.github.io/_drafts/planetarium-notes.md`. Add to them only when
  asked, in that repo's voice (lowercase "i").

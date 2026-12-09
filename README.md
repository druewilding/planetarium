# Planetarium

An accurate, explorable sky in the browser. Stand anywhere on Earth (or on the Moon, Mercury, Venus, Mars, Mars's little moons Phobos and Deimos, in Jupiter's clouds, or on its four big moons, or in Saturn's clouds, under its rings, or on its seven big moons, down through Titan's haze, or in Uranus's clouds, or on its five big moons, or in Neptune's clouds, or on Triton, or on Pluto or Charon, or high over the Sun itself) at any moment and see where the Sun, Moon, planets and
stars are, with a physically based sky and real brightness. Built to help understand the phases of the Moon, the motion
of the planets and how the Sun's daily path changes with the seasons and your latitude.

Pure HTML/CSS/JS with no build step, so it can be hosted directly on GitHub Pages.
You can also install it as an app from the browser. It keeps a copy of everything it needs, so it opens and shows the
sky with no connection (the hills and place names need one the first time you visit a place).

## What it does (Milestone 1: the sky from where you are)

- **Opens on now, here.** It starts with the current time and your location: a guess from your time zone, then the
  browser's location if you allow it.
- **Accurate positions:** Sun, Moon and planets from [astronomy-engine](https://github.com/cosinekitty/astronomy)
  (accurate to about an arcminute), including topocentric parallax, aberration, precession and atmospheric refraction.
- **5,000 naked-eye stars** coloured by temperature, plus all 88 constellation figures, with labels.
- **A physically based sky:** single scattering, with an approximate multiple-scattering term (Rayleigh, Mie and ozone)
  for blue skies, red sunsets and twilight, moonlit nights included. Stars fade in and out according to how bright the
  sky is behind them (Schaefer's limiting-magnitude relation), and they dim near the horizon through atmospheric
  extinction.
- **Real brightness:** everything is computed in cd/m² and lux, then an "eye" adapts its exposure the way yours does.
- **The Milky Way:** NASA's all-sky map of its glow, dust lanes and Magellanic Clouds included. Like the stars, it
  shows only where it stands out from the sky, so it's at its best on dark, moonless nights and washes out under a
  bright Moon or twilight.
- **Clusters, nebulae and galaxies:** all 110 of Messier's, and the best of the southern sky (Omega Centauri, 47
  Tucanae, the Carina Nebula, the Jewel Box, the Magellanic Clouds…), each a soft glow true to its size and tilt.
  Whether you can see one comes from how bright it is against the sky behind it: a small one by its total light,
  like a star, and a big one by how much brighter its surface is than the sky, since the eye pools faint light
  over a patch about a degree across. So the Andromeda Galaxy and the Orion Nebula show from a dark site and fade
  over a city or under a bright Moon, the Hercules Cluster only just shows by eye on a dark night, and the Ring
  Nebula needs a telescope: zoom right in and it appears. A cluster's bright stars are drawn as stars, so only the
  light of its fainter ones glows. Tap one, or search for it by name or number (M31, NGC 5139), for how far away
  it is, how big it really is, how long its light has been travelling (Andromeda's set off before our species
  existed), whether you can see it right now, and whether you'd need binoculars or a telescope. Each
  constellation's card lists the ones in it.
- **Light pollution:** the glow of towns and cities, worked out from NASA's Black Marble (the VIIRS satellite's
  picture of the Earth at night) for 300 km around you. A single-scattering model, like the one behind Falchi's World
  Atlas of night sky brightness, sends each town's light up into the air and haze and back down to you, so a city
  turns the whole sky grey and washes out the Milky Way, while from the country you see domes of light over the towns
  on the horizon. It's fitted to come out near the atlas: about 18 mag/arcsec² in the middle of Oslo, 20.6 ten km
  outside Hamar, 22 in Jotunheimen. The info panel says where that puts the sky on the Bortle scale, and where the
  glow is brightest. Turn it off under Layers for the sky with no lights at all. Rising, you leave it below you.
- **The Moon:** a lit 3D sphere with a NASA LRO texture, so its phase, tilt, libration and earthshine all come straight
  from the geometry. On a dark night it glows, the way haze and your own eyes make it dazzle. Zoomed out, the Sun and
  Moon are drawn larger, so they look the size they do to your eye: a wide view squeezes the sky onto a screen that
  takes up much less of your vision (about 23°), and this undoes that, up to 4 times. Zoom in past that and they're
  true to size, as if through a telescope (or turn off **Enlarge Sun & Moon**). The phase icon in the info panel is turned the way the
  Moon looks in your sky right now, so near the equator a crescent lies on its back.
- **The planets up close:** to the eye they're points of light, but zoom right in and each becomes a disc, true to size
  and lit from the Sun's direction, as through a telescope: Venus and Mercury go through phases, Mars is gibbous,
  Jupiter is striped and squashed at the poles, and Saturn has its rings, tilted the way they are that year (nearly
  edge-on in 2025–26, wide open by 2029), with the globe's shadow across them. **Look at it** on a planet zooms right in
  (to 0.1°, or further by hand); in a transit, Mercury or Venus crosses the Sun as a black dot.
- **Jupiter's moons:** Io, Europa, Ganymede and Callisto, where they really are round Jupiter (as they were when the
  light we see left them, 33 to 54 minutes ago). Too faint and too close to Jupiter to pick out by eye, they appear once
  you zoom in far enough to tell them apart from it, as through binoculars or a telescope, which also shows fainter
  things than your eyes can. They hide behind Jupiter as they go round, cross in front of it (bright Io almost vanishes
  against the clouds, dark Callisto shows as a grey smudge), cast small black shadows on its clouds, and fade out for a
  couple of hours in its shadow. Tap one, or search for it, for how far it is from Jupiter, how long it takes to go
  round, and when its next shadow, crossing, eclipse and disappearance behind Jupiter are: tap one to go there. Jupiter's own card lists the four, and where each one is now.
- **The other planets' moons:** little Phobos and Deimos round Mars; Jupiter's Amalthea and Thebe close in and Himalia
  and Elara far out; Saturn's seven big, round ones (Titan, Rhea, Iapetus,
  Dione, Tethys, Enceladus and Mimas); Uranus' five big ones (Miranda, Ariel, Umbriel, Titania and Oberon); Neptune's
  Triton, which goes round backwards; and Pluto's Charon. They work just like Jupiter's (shadows, crossings, eclipses,
  next events), but they're placed by an average orbit for each one, fitted to JPL's ephemerides for 1950 to 2100:
  within a kilometre for Charon, about 100 km for Phobos, a thousand for Titan and Mimas (whose tug-of-war with Tethys swings it 43° back and forth along its orbit every 71 years), and 13,000 for far-out Iapetus (still
  only 2″ from the Earth). Each moon's card says how far out it can be. Iapetus is two-toned, snow-bright on one side
  and coal-dark on the other, so it's much brighter west of Saturn than east of it. Titan's shadow only crosses Saturn
  in the years round Saturn's equinoxes (2024–2025, then 2038–2039), when we see its rings edge-on. Charon, never
  more than 0.9″ from Pluto, only just splits from it at the closest zoom. **Look at it** on something too faint to
  show at 0.1°, like Pluto, or Phobos lost in Mars's glare, zooms all the way in, and a moon's name sits on the side away from its planet.
  Himalia and Elara, pulled about by the Sun, can't follow an average orbit: they start from JPL's own positions,
  kept every 512 days, are moved on from the ones either side by Jupiter's and the Sun's pull, and blended between
  them (within 360 km).
- **Lost in the glare:** a faint moon right beside its bright planet doesn't show, as through a telescope. The
  closer in and the fainter, the harder: Amalthea and Thebe are lost beside Jupiter, and Phobos only shows when
  it's out at the far side of its little orbit, near one of Mars's close oppositions. Its name still shows, dimmed,
  so you know where to look.
- **Moons' orbits:** each moon's path round its planet, drawn true to size once you zoom in close enough to see it:
  edge-on lines across Jupiter, Saturn's tipped ovals, Uranus' near-circles (it lies on its side). Behind the
  planet they're hidden, and Saturn's rings pass in front of them. From Mercury or Venus, where the Earth is a
  planet too, the Moon's orbit round it shows the same way. Up above a planet with moons, or one of its moons (say
  you lift off from Callisto), they're drawn in perspective, right round you: your own moon's orbit running past
  beneath you, and the others' round the planet, hidden where the planet or a moon is in front of them. Turn them
  off in Layers (**Moons' orbits round their planets**, which also covers the Moon's round the Earth, up in space).
- **Zoom in to see fainter things:** a view narrower than the screen is like looking through binoculars or a
  telescope, and each zoom shows as faint as the one it stands for would: about 2½ magnitudes fainter at a few degrees,
  and at the closest zoom (0.04°) about 8, like a 30 cm telescope. Stars, planets and moons alike: under a bright Moon
  or a city sky, zooming in brings back the stars it hid (the Pleiades, all named, at a few degrees).
- **Pluto:** a dwarf planet, far too faint for the eye (magnitude 14½), it just shows at the closest zoom, a tiny
  point, from a dark site with Pluto high up. **Look at it** on Pluto zooms all the way in, and on a star it zooms in
  to 3°, as through binoculars: the star among its fainter neighbours.
- **The International Space Station:** a bright point gliding across the sky in a few minutes, as it does after dusk
  and before dawn, then fading out in seconds as it slips into the Earth's shadow (except for a few days at a time, a
  few times a year, when its orbit turns side-on to the Sun and it stays in sunlight all the way round, as its card
  says). Tiangong (China's space station) and the Hubble Space Telescope too. Where each one is comes from its latest orbit, published daily by
  [CelesTrak](https://celestrak.org) (gathered every few hours by the sister project
  [planetarium-orbits](https://github.com/druewilding/planetarium-orbits), with CelesTrak itself as a fallback) and
  worked forward with SGP4 (to within a few hundredths of a degree of JPL's
  Horizons); you're placed on the Earth's true, flattened shape, which matters with something only 400 km up. Their
  cards say how high, how fast and how bright they are now, which country (and continent) or sea they're over and
  which way they're heading, and list the passes you can see in the next three days
  (sunlit, with your sky dark): tap one to go there. The overview's **Tonight** lists them too. The orbits are kept for
  offline use, and each is only trusted for ten days either side of when it was measured. **Satellites** in the
  layers turns them all off (the Webb telescope too). From far off (the Moon, or out by Webb) they're only named once you've zoomed in far enough to tell them apart from
  the Earth. Round behind the Earth they're hidden, as from the Moon, where
  the ISS loops round the Earth's edge every hour and a half.
- **The James Webb Space Telescope:** far out beyond the Moon, a million and a half kilometres away at the Sun–Earth
  L2 point, roughly opposite the Sun, so it's up at night. At about magnitude 16 it's far too faint to see, so it shows
  as a dimmed name; its card gives its distance and how long its light takes. Its path comes from JPL's Horizons, as
  flown and then as planned, to November 2031 (`tools/fetch-jwst.mjs`; run it again now and then to swap the forecast
  for what it really did).
- **Riding a spacecraft:** **Go there** on a spacecraft's card flies you up to it and catches it up wherever it's got to:
  from the ground, rising as in Lift off only as high as its orbit, then sweeping round the Earth to meet it; from the
  Moon, Mercury or Venus, across to high over the Earth where it is and on down to it, or, to the Webb telescope,
  straight out to it without going by the Earth. On the ISS, Tiangong or Hubble you go round the Earth with it,
  turning with its orbit as the crew do: the Earth stays below you, the way it's flying stays ahead, and the stars
  stream past, once round every hour and a half. Out with the Webb telescope you float still against the stars, the
  Earth small below you with the Moon's orbit round it. The height buttons are off while you ride; **Land** brings you
  back down to your place, and choosing another place leaves you floating where the ride left you. If the clock runs
  outside the days its orbit is known for, you're left floating there too.
- **Eclipses:** in a solar eclipse the Moon covers the Sun and the sky darkens with it. Even with most of the Sun
  covered, what's left still dazzles, so **Eclipse glasses** appear: like the real thing, they black out everything
  but the Sun, and the Moon's bite finally shows (in totality they show nothing, which is your cue to take them off). In a lunar eclipse the Earth's
  shadow creeps across the Moon, which turns a dim copper red: the only sunlight reaching it has been bent through the
  Earth's air. The shadow's size comes from the same geometry as the eclipse predictions, so the two agree. The info
  panel lists the next solar and lunar eclipses you can see from where you are, and the next total solar eclipse
  anywhere; tap one to go to its peak (or to its centre line). Risen up above the Earth, a solar eclipse is the Moon's
  shadow on the Earth: tapping one glides you round to look down on it, a dark spot with a soft grey edge where the Sun
  is partly covered. A lunar eclipse turns you to the red Moon, which looks the same from up there.
- **Time tracks:** drag along a 24-hour track shaded by where the Sun is (night, twilight, day), or along a date track
  shaded by day length through the year. Dots mark the solstices, the equinoxes and the eclipses you can see from where
  you are on the date track, and an eclipse's moment on the time track (with a band for how long it lasts). Hover for what each one is, or tap to go there.
  Time can play from −12 hours/s to +12 hours/s.
- **Wide views without distortion:** zoomed in, the view uses ordinary perspective. Zoom out past about 70° and it
  blends into a stereographic ("fisheye") projection, which keeps circles round, so the Sun's daily arc reads
  correctly. **Look up** shows the whole sky as a dome; press it again to return to the horizon.
- **Compass:** shows where you're facing, your field of view, and the Sun and Moon on its rim. Drag it to turn, or
  tap a direction, the Sun or the Moon to face it.
- **Location:** a world map showing live day/night shading, a search over 1,250 cities (with correct local time zones
  and daylight saving), or typed coordinates. The map zooms and pans (scroll, pinch or drag), and shows the cities as
  dots: the biggest when zoomed out, more as you zoom in. Dots swell as the pointer comes near, and clicking one stands
  you in that city. The North and South Poles and 0° N 0° E are pale blue dots. Changing location glides smoothly.
- **Lift off:** rise straight off the ground, still looking the way you were (zoomed back out, if you were zoomed in). You're a kilometre up in half a second: the hills, with their names, and the lakes and sea fall away below you as the far land comes into view, then the sky
  darkens to black as the air thins. The view tips down a little, as far as it can while what you were looking at stays in sight:
  turn round (or press Face the Earth) to see the Earth below you, lit by the Sun, with city lights on its night side and your spot marked.
  Close up, wherever the middle of your view meets the Earth, sharp map tiles take over from the whole-Earth map
  (NASA's Blue Marble by day and Black Marble's city lights by night, down to about half a kilometre a pixel), so
  from the ISS you can make out valleys, coasts and towns. Along the Earth's edge glows the thin band of the air:
  pale near the ground, deepening to blue, orange over the sunset, and on the night side the faint green airglow,
  about 95 km up. The eye adapts to the ground you're looking at, as a camera would, so the Sahara isn't a glare
  and the sea stays dark. The stars, the Moon, the planets and their
  labels stay with you. Up there you float still against the stars, so the sky stops turning and the Earth turns
  beneath you instead, carrying your spot round into the night and back into the day. There's no up or down in
  space, so dragging slides the sky freely under your finger; drag on the Earth instead and it turns like a ball, with the sky turning with it, carrying you round to look down on anywhere. The Moon, being near, shifts against the stars as you
  climb. Choosing another place while you're up glides you round the Earth until you're floating straight over it. The upper − + set how high you are, from 1 km to 250,000 km, and the lower ones zoom (**Reset zoom** zooms back out, still looking the same way); **Face the Earth** turns it back to the middle of the view and zooms back out. Up here the Earth is in the search too, or tap it, for what's below you and how much of it is lit. **North up** turns the Earth in place, with the sky turning round it, until its north is at the top, and then offers **South up** (the one it offers first depends on which hemisphere you're in). The layers
  change to suit space: the horizon, the compass and the Sun's path fade out, and the orbits fade in: the Moon's round
  the Earth, the Earth's round the Sun (with where it will be on the first of each month) and the planets', each
  named in its own colour and fading with distance (in Layers, the Moon's goes with the other moons' orbits, and the
  Earth's with the other planets'), so the far side of an orbit is a ghost of its near side, and further-off orbits are fainter overall
  (where the Moon's crosses Venus's on the sky, as from out by the Webb telescope, the Moon's stands out). **Back
  to the ground** brings you down over wherever your spot has turned to, turning back to the view you had.
- **Go to the Moon:** the Moon's card has **Go there**. You lift off, turn to the Moon and fly to it, faster than
  light: a few seconds, with the Earth falling away behind and the Moon growing ahead, kept in view all the way (to
  land on its far side, you come straight in and then fly round over it), then you come down on the
  place nearest where you were, where the Earth hangs (nearly) straight overhead. The clock keeps the time back home,
  so it's "if I were there right now, what would I see?". On the Moon there's no air: the sky is black even by day,
  with the stars out beside the Sun, there's no twilight and no light pollution, and the grey, dusty ground ends in a
  sharp horizon. By day the eye is set by the sunlit ground all round you, but zoomed in, as through a telescope, only
  by what's in view: on a planet in the black sky, it adapts to the planet, as on a night at home. Its north is the
  Moon's own pole. The Earth is in the sky instead of the Moon, turning, at the
  opposite phase to the Moon's back home, and lighting the lunar night (a full Earth about 50 times as brightly as a
  full Moon lights ours); the eye adapts to it, as it does to the Moon from the Earth, and your home is marked on it
  once it's big enough. From the near side it never rises or sets, only wobbling a little as the Moon rocks to and
  fro; near the edge of the near side it bobs up and down on the horizon each month, and from the far side it's never
  seen at all. When it passes in front of the Sun (a lunar eclipse back home), the Sun goes out, and the Earth's air
  glows round its dark disc in a thin orange-red ring: every sunrise and sunset on the Earth at once, the sunlight bent
  round it that turns the Moon red. It's brightest on the side nearest the Sun. (From high above the Earth, the same
  bending shows the Sun squashed flat on its edge just after it's set.)
  The location button shows where you are in the Moon's own latitude and longitude, and opens a map of the Moon
  with day and night as they are now, where the Earth is overhead, and the places worth knowing: the Apollo landings
  and the robots before and since (Luna, Lunokhod, Chang'e, Chandrayaan-3), the big craters, the dark seas and the
  basins, the poles and 0° N 0° E. It works like the Earth's map: zoom and drag, dots that name themselves as the pointer comes near, a search over the Moon's places, and typed latitude and longitude. Tap a dot, or anywhere, to stand there. On the Moon, **Enlarge Sun & Earth** takes the place of Enlarge Sun & Moon, and the compass shows the Earth on its rim. The info panel works from there too:
  every rise and set is days apart (a day on the Moon lasts a month), with dates, and every distance is from where
  you are. **Lift off** works just the same, rising over the Moon (up to 50,000 km) with it below you, turning
  slowly; and the Earth's card has **Go there** too, flying you back to where you left.
- **Go to Mercury:** Mercury's card has **Go there** too, from the Earth or the Moon, and on Mercury the Earth's
  and the Moon's cards fly you back to either. Between the planets the flight swings out round the Sun if it's in
  the way, never nearer it than 0.2 AU, and where you're going grows from a point of light into its globe. You come down where the Earth (or the Moon) is straight overhead, and the
  clock keeps the time back home. From Mercury the sky is worked out from there: where everything is as its light
  arrives (the Earth's light takes 4 to 12 minutes), and how bright the planets are, lit as they are seen from
  Mercury (checked against JPL Horizons). The Sun is two to three times as wide as from the Earth, and up to ten times as
  bright. The Earth is a planet in the sky, magnitude −5 at its best, with the Moon a fainter star beside it,
  both drawn as the planets are (points, and discs with phases zoomed right in); its card zooms in on the pair.
  Venus, nearly full when it's opposite the Sun, gets brighter than magnitude −7. A day lasts 176 Earth days, two
  of Mercury's years, so every rise and set is weeks apart; and as Mercury swings in close to the Sun, the Sun
  stops in the sky and goes backwards for about a week (by the warm poles, 90° from the hot ones, it rises, sets
  and rises again). Sunrise and sunset are when its top edge comes and goes, as on the Earth. There's no air, so no twilight. The location button opens a map of Mercury from MESSENGER's
  mosaic, with day and night, where the Sun and the Earth are overhead, and its places: the Caloris Basin and
  other big craters, Kuiper and Hokusai with their rays, Discovery Rupes, the icy craters by the poles, the hot
  and warm poles, Hun Kal (which sets 0° longitude) and where MESSENGER crashed. **Lift off** rises over it (to
  7,500 km, and up to 100,000 km), and the info panel has its own overview, the Sun from there, and Mercury's
  facts.
- **Go to Venus:** Venus's card has **Go there** too, from anywhere. It's wrapped in cloud from 48 to 70 km up, so
  the flight comes in just above the clouds and stays up, 75 km over the place nearest where you came from. From
  there you see their top, a bright, almost featureless floor, under a dim sky with a white haze round the Sun.
  Through the clouds, the height buttons stop at each layer, with a note on what's there: into their top (66 km,
  fog, and the Sun a dim disc if it's high), their middle (60 km, the Sun gone), near their base (52 km, where
  the air's as thick as at home), and on below them (40, 20, 5 and 1 km); above them, they go by threes as ever.
  **Land** goes right down to the ground. Under the clouds there's no Sun and no stars: the light is a dull
  overcast, brightest overhead, turning orange and dimming on the way down, until at the ground it's like a dark,
  overcast day at home (Venera measured a few per cent of the sunlight above the clouds), over dark basalt that
  fades into an orange haze a few kilometres off. Night comes after days of dusk, lit only by the ground itself:
  at 465 °C it's just hot enough to glow a dull grey to a dark-adapted eye, and the hot murk round you with it.
  Under the clouds the sky's lines fade to a ghost and the stars' names go, though the Sun, the Earth and the
  planets keep theirs, and the info panel says what the clouds hide; turn off **Atmosphere** to see the sky as if
  they weren't there. From above on the night side, the clouds' top is a dim grey floor, lit by starlight. A day lasts 117 Earth days, and the Sun rises in the west: Venus turns backwards, more slowly
  than it goes round the Sun. The location button opens Magellan's radar map, which sees through the clouds,
  with its places: where every lander came down (the Veneras, the Vegas, and the one Pioneer Venus probe that
  survived hitting the ground), Maxwell Montes, Maat Mons, Sif Mons and other volcanoes, the highland continents of
  Ishtar and Aphrodite, Artemis Corona, Diana Chasma, the craters Mead and Dickinson, Baltis Vallis and the poles,
  each with its story (on the card for where you're standing, and on the world below you, from up above it). The info panel has its own overview and Venus's
  facts. (It's a simple model of the clouds, in `clouds.js`, not the light worked out ray by ray through them.)
- **Go to Mars:** Mars's card has **Go there** too, from anywhere, and you land at the place nearest where you
  came from. Its air is a hundredth as thick as the Earth's, but always dusty, and the dust does almost all the
  scattering: by day the sky is butterscotch (the rusty dust soaks up blue light), but the dust sends blue light on
  forwards, so round the Sun the sky is blue, and at sunset a blue glow spreads round it as it goes down. The
  glow round the Sun is so much brighter than the rest of the sky that it sets the eye. The Sun is about three
  fifths as wide as from home, and a day (a sol) is 24 hours 40 minutes, so time runs as on the Earth. Mars has
  two little moons, worked out from their orbits (see the planets' moons, above) and drawn as the lumpy potatoes
  they are, their long ends towards Mars: **Phobos**, a third as wide as the full Moon from home, rises in the
  west and sets in the east about four hours later, twice a day, and goes dark in Mars's shadow for up to an
  hour on most nights; **Deimos**, a bright star, creeps the other way, up for two and a half days at a time.
  Now and then Phobos crosses the Sun, taking a bite out of it for half a minute (as Perseverance filmed it on 2
  April 2022): the Sun dims, and the eclipse glasses are offered. The Earth is an evening or morning star, as
  Venus is from home. Their cards from Mars say when they rise and set and when they're next in Mars's shadow. The
  location button opens a map of Mars from Viking's pictures, with its places: where every lander came down (Mars 3,
  the Vikings, Pathfinder, Spirit, Opportunity, Phoenix, Curiosity, InSight, Perseverance and Zhurong), Olympus
  Mons and the volcanoes of Tharsis, Valles Marineris, Noctis Labyrinthus, the Hellas and Argyre basins, the great
  plains, the flood channels (Mawrth Vallis among them, on Mark Watney's route in The Martian), Gale, Jezero, Gusev, icy Korolev, Schiaparelli, the Face on Mars, Airy-0 (which sets
  0° longitude) and the poles, each with its story. **Lift off** rises over it (to 10,000 km, past Phobos, and up
  to 250,000 km), and the info panel has its own overview, the Sun from there, and Mars's facts.
- **Go to Phobos and Deimos:** each one's card has **Go there** too, and you land at the place nearest where you came
  from. Standing on one is like standing on the Moon: no air, a black sky, dark grey ground. Each keeps one face to
  Mars, so over that side Mars hangs huge and still in the sky, never moving: from the middle of Phobos's near side
  it's straight overhead, 42° across (eighty times as wide as the full Moon from home), and from Deimos's, 17°. Its
  volcanoes and canyons drift slowly across its face, it goes from full to new and back once each day there (7
  hours 39 minutes on Phobos, 30 hours on Deimos), and full at midnight, it lights the ground as brightly as a dull
  day at home. On the far side Mars is never seen. On most of Phobos's days (on Deimos, only around Mars's
  equinoxes) Mars covers the Sun at noon for up to an hour. Each sees the other as a brilliant star brighter than
  Venus from home: Deimos rises and sets every 10 hours or so seen from Phobos, and Phobos, seen from Deimos, swings
  to and fro across Mars, crossing in front of it and going behind it. Their maps: Phobos's from Mars Express's
  sharpest pictures, with Viking's, and Deimos's from Viking's, with their places from the IAU's names (most of
  Phobos's craters are named for Gulliver's Travels, which had two moons of Mars in it 151 years before they were
  found): Stickney, Hall, Limtoc, Roche, Kepler Dorsum, and Deimos's Swift and Voltaire, among others. Lift off
  rises over each one's globe. Both are taken as round here, though they're lumpy (Phobos is 26 km long and 18 km
  through its poles).
- **Go to Jupiter:** Jupiter's card has **Go there** too, from anywhere. There's no ground, so the flight comes in
  just above the clouds and stays up, 60 km over the place nearest where you came from. Seen from above, its globe
  is Hubble's map of the cloud tops from December 2025 (the OPAL programme), squashed as Jupiter is (7% wider
  across the equator than from pole to pole), darker towards its edge, and with the black shadows of its four big
  moons where they fall on the clouds; close up, finer billows than the map shows fade in. Above the clouds the
  hydrogen scatters blue light, about as much overhead as the Earth's air does, so the sky's blue by day, under a
  thin, yellowish haze, and the Sun is a fifth as wide as from home. In its air (or Venus's), you're carried
  round with it as it turns, as anything floating there would be, so you stay over the same place and the Sun and
  stars cross your sky; higher up, you float still against the stars, and it turns beneath you. The height buttons take you down through the
  three decks of cloud (white ammonia ice, browner ammonium hydrosulphide, then water), each with a note on what's
  there: to where the Galileo probe's signal stopped in 1995, 150 km down, where the sunlight's all but gone; on
  into the dark, until a thousand kilometres down the hot hydrogen glows red; then yellow-white, 3,000 km down;
  into the liquid metallic hydrogen, 10,000 km down; and on to the core, 60,000 km below the clouds, glowing
  blue-white at about 20,000 °C. **Land** goes straight there. (Whether there's a solid core at all is still argued:
  Juno found it's fuzzy, its rock and ice mixed far out into the hydrogen. Here it's a ball 20,000 km across, for
  somewhere to stand.) Its many moons are overhead: Io, wider than the full Moon from home, rises in the east every
  13 hours; Europa and Ganymede are about half as wide, and Callisto a quarter; little Amalthea and Thebe are
  specks, and far-out Himalia and Elara faint stars. Each one's card says when it rises and sets, and when it's
  next in Jupiter's shadow or casting its own on the clouds; under that shadow, the Sun's in total eclipse. The
  Earth is a faint star never more than 12° from the Sun. A day lasts under ten hours. The location button opens
  Hubble's map, with its places: the Great Red Spot, Oval BA, the Galileo probe's entry, where the pieces of comet
  Shoemaker–Levy 9 hit in 1994, the Equatorial Zone, the North Equatorial, South Equatorial and North Temperate
  belts, and the poles with Juno's rings of cyclones, each with its story; anywhere else is named for its band of
  cloud. Jupiter's clouds don't turn together, so the map turns with the Great Red Spot (System II, less the
  spot's drift of about 15° a year). **Lift off** rises up to 3 million km, past all four big moons. (Its air below
  the clouds is a simple model, in `jupiterair.js`.)
- **Go to Io:** Io's card has **Go there** too, and you land at the place nearest where you came from. Io keeps one
  face to Jupiter, so over that side Jupiter hangs still in the black sky, nearly 20° across (nearly forty times as wide
  as the full Moon from home), its bands and storms carried across its face as it turns every 13 hours, the
  shadows of the other big moons now and then crossing its clouds. Its light goes from full to new and back every
  42 hours, a day there: full at midnight, lighting the ground about as brightly as a room lit by one lamp, and new
  at noon, when, every time round, Jupiter covers the Sun for over two hours. On the far side Jupiter is never
  seen. The other moons cross the sky: Europa, at its nearest a little wider than the full Moon from home, rises
  and sets every three and a half days; Ganymede, about as wide as the full Moon at its nearest; Callisto; and
  little Amalthea and Thebe, never far from Jupiter, crossing in front of it and going behind it. Its map is the
  USGS's, from Galileo's and Voyager's pictures, with Galileo's colour (its volcanoes have changed it since), with
  its places from the IAU's names: Loki, the most powerful volcano in the Solar System; Pele, the first volcano
  seen erupting beyond the Earth, with its red ring; Prometheus, Tvashtar, Thor, Surt, Pillan, Amirani, Masubi and
  Culann; the Boösaule Montes, twice as high as Everest, and other mountains; its great regions, named after the
  places the Io of Greek myth wandered through; and the poles, each with its story. Lift off rises over its globe.
- **Go to Europa:** the same, one moon further out. Jupiter hangs 12° across over the side facing it (twenty-four
  times as wide as the full Moon from home), going from full to new and back every three and a half days, a day
  there; full at midnight, it lights the ice about as brightly as twilight at home, and every time round it covers
  the Sun at noon for nearly three hours. Io never strays more than 39° from Jupiter, crossing in front of it every
  three and a half days, one and a half times as wide as the full Moon from home, its shadow a black dot on the
  clouds; Ganymede, as big at its nearest, rises and sets every seven days. Its map is the USGS's, from Galileo's
  and Voyager's pictures, in grey (sharp where Galileo looked closely, blank at the south pole, which was never
  photographed), with its long cracks and ridges, and its places from the IAU's names: Pwyll, a young crater whose
  rays reach 1,000 km; Cilix, which its longitudes are measured from; Tyre and Callanish, the rings of big
  impacts; Conamara and Murias Chaos, where the ice broke up and froze again; Thera Macula, perhaps over a lake
  inside the ice; Tara Regio, where Hubble found sea salt from the ocean below; and the poles, each with its story.
- **Go to Ganymede:** the biggest moon in the Solar System, one further out. Jupiter hangs more than 7½° across over the side
  facing it (fifteen times as wide as the full Moon from home), going from full to new and back every seven days, a
  day there; full at midnight, it lights the ground about as brightly as late twilight at home, and every time
  round it covers the Sun at noon, for between an hour and a half and three and a half hours, as Jupiter's seasons
  turn. Io and Europa swing from one side of Jupiter to the other, crossing in front of it, and Callisto rises and
  sets every twelve and a half days. Its map is the USGS's, from Galileo's and Voyager's pictures, in grey, tinted
  brownish, with its places from the IAU's names: Galileo, Marius, Nicholson, Perrine, Barnard and Melotte Regio,
  its dark old regions, named after astronomers who found Jupiter's moons; Uruk, Harpagia and Phrygia Sulcus,
  bands of grooved ice; Tros and Osiris, with their bright rays; Gilgamesh, Achelous, Kittu and Neith; Enki
  Catena, a chain of craters from a comet torn apart by Jupiter; Memphis Facula, the ghost of a flattened crater;
  and the poles, under their caps of frost.
- **Go to Callisto:** the outermost, and the most cratered world known. Jupiter hangs more than 4° across (eight times as wide
  as the full Moon from home), going from full to new and back every 17 days, a day there, and lighting the ground
  about as brightly as twilight at home as the first stars come out. For three years at a time, every time round,
  it covers the Sun at noon for up to nearly five hours; for the three years in between, its shadow misses
  Callisto. Io, Europa and Ganymede each cross in front of it in turn. Its map is the USGS's, in grey, tinted
  brown, blank at the south pole, with its places from the IAU's names: Valhalla, Asgard and Adlinda, the rings of
  huge impacts; Burr, Doh, Heimdall, Lofn, Har and Tindr; Gipul Catena, another chain of craters; and the poles.
- **Go to Saturn:** Saturn's card has **Go there** too. As over Jupiter, there's no ground, so the flight comes in
  just above the clouds and stays up, 100 km over the place nearest where you came from, and on the way the rings
  grow out of the point of light with its globe. Seen from above, its globe is Hubble's map of the cloud tops from
  2026 (the OPAL programme), with the far north from 2022, when the rings didn't hide it, showing the hexagon round
  the pole; it's squashed (a tenth wider across the equator than from pole to pole), darker towards its edge, with
  its biggest moons' shadows on it, and the rings' shadow lying across the winter half. **The rings, close up:**
  their profile is the Cassini spacecraft's radio occultation of 2005, every 10 km, so the C ring is faint grey
  gauze, the B ring opaque, the Cassini Division a dark gap with ringlets in it, and the A ring has its Encke and
  Keeler gaps, out to the narrow F ring. Each pixel takes the average of however much of them it spans, so they
  don't shimmer, from a whole ring to a pixel far off to a few km close by. They're lit as a layer of lumps of
  ice: from the Sun's side by what they send back, from the other by what comes through, so the thin C ring and
  Cassini Division glow there and the B ring's dark. What's behind them shows through as much as light does, Saturn
  hides them where it's in front, and its shadow cuts across them on its night side. From the clouds they arch
  from horizon to horizon on the side towards the equator, 14,000 to 80,000 km away; over the equator, they're a
  thin line straight overhead. At night the parts of them outside Saturn's shadow still shine. Under their shadow
  the Sun dims, or goes out behind the B ring for hours, and the stars come out by day: the Sun's card says which
  ring it's behind, and how much of its light gets through. The sky's paler than Jupiter's, under a thicker haze,
  and the Sun's a tenth as wide as from home. The height buttons take you down through its deeper clouds (ammonia
  ice, ammonium hydrosulphide at about 100 km, water at about 200 km), on into the dark, where no probe has been;
  the hydrogen glowing red-hot 2,000 km down; metallic hydrogen and helium rain 25,000 km down; and on to the core,
  46,000 km below the clouds, at nearly 12,000 °C (as with Jupiter's, Cassini found it's fuzzy). Its moons are
  overhead: Titan, half as wide as the full Moon from home, a dull orange ball; Tethys, Dione, Rhea and Enceladus a
  third to half as wide; Iapetus a tiny disc, far out. The location button opens Hubble's map, with its places:
  the hexagon, the storms at each pole, the Great White Spot of 2010, Storm Alley, where Cassini dived in in 2017,
  and its bands. A day lasts 10 hours 39 minutes (as its magnetic field turns: its map turns with it). The height
  buttons go up to 4 million km, past Iapetus. (Its air below the clouds is the same simple model as Jupiter's, in
  `giantair.js`, with Saturn's numbers in `saturnair.js`.)
- **Go to Saturn's moons:** each of its seven big moons' cards has **Go there**. Like Jupiter's, each keeps one
  face to Saturn, so over that side Saturn hangs still, huge on the inner ones (38° across from Mimas, 29° from
  Enceladus, 23° from Tethys, 18° from Dione, 13° from Rhea), its rings all but edge on, a thin bright line across
  it, with their shadow on its clouds. From Iapetus, far out on an orbit tipped 15°, Saturn's under 2° across and
  its rings are open. Its light goes from full to new and back once a day there, and full it lights the ground about
  as brightly as a dim room on Mimas and Enceladus, twilight on Tethys, Dione and Rhea, and the full Moon at home on
  Iapetus. Saturn only covers the Sun in the years round its equinoxes: for about six years on Mimas, two on Rhea and
  eleven months on Titan, then every time round, for two to six hours at noon on the side facing it; on Iapetus,
  only a few times round every 14 or 15 years, for up to ten hours. Beside Saturn's shadow, near its equinoxes, the
  rings' shadow falls on the moons whose orbits are tipped a little to them, dimming or hiding the Sun for up to
  two hours on Mimas and Tethys, hundreds of times, and now and then on Rhea, Titan and Iapetus: the Sun's card
  says when, and a moon in it, seen from elsewhere, fades. Each moon's card says how each of the others
  looks from it, worked out from their orbits: how far it strays from Saturn, how often it swings from side to side
  or rises and sets, and how wide it is at its nearest. **Mimas**, with Herschel, a crater a third its own width;
  **Enceladus**, the whitest world, with the four tiger stripes round its south pole that its jets spray from,
  hundreds of km up: from its south, or from above it, they glow over the pole, brightest looking towards the Sun
  (its grains of ice send light on forwards), a few times stronger furthest from Saturn, and lit high above you
  after sunset (`plume.js`; how bright is set by eye from Cassini's pictures, not measured);
  **Tethys**, with Odysseus and the canyon Ithaca Chasma; **Dione** and **Rhea**, cratered, with bright cliffs of ice
  on the sides they trail with, and Rhea's bright-rayed Inktomi; **Iapetus**, coal-dark Cassini Regio on the side
  it leads with, snow-white on the rest, and the ridge round its equator. Their maps are Cassini's (Mimas's is
  NASA's, the others the USGS's mosaics), in grey, tinted (`tools/fetch-saturn-moon-maps.sh`), with their places
  from the IAU's names, each with a note. Mimas's orbit is fitted to JPL's for 1950–2100, as the others' are.
- **Go to Titan:** Saturn's biggest moon, under air half as thick again as the Earth's, and an orange haze that hides
  its ground. As at Venus, the flight comes in just above the haze, 350 km up, where Titan's an orange ball below
  you with a thin, bluer rim of higher haze; the height buttons take you down as Huygens fell, in 2005, through the
  top of the haze, where it opened its parachutes, the coldest air at −203 °C, out of the bottom of the haze 30 km
  up, and down to the ground. There, a tenth of the sunlight gets through, as a dim orange glow from the whole sky
  (the haze is 4.5 deep in green light, as Huygens measured it, less in red and more in blue), the Sun a dull orange
  disc in it, and Saturn and the stars are hidden. Its map is Cassini's of the ground in near-infrared light, which
  gets through the haze, with its places: where Huygens landed, Kraken, Ligeia and Punga Mare and Ontario Lacus,
  seas and lakes of methane; Xanadu; the dunes of Shangri-La and Belet; Selk, where Dragonfly's due to land;
  Menrva; and Sotra Patera, perhaps an ice volcano. (The haze is a simple model, as Venus's clouds are, in
  `titanair.js`.)
- **Go to Uranus:** Uranus's card has **Go there** too. As over Jupiter and Saturn, there's no ground, so the flight
  comes in 100 km above the clouds and stays up. Seen from above, its globe is Hubble's map of the cloud tops from
  2025 (the OPAL programme), a smooth pale blue-green with a brighter cap of haze over the north pole. It lies on its
  side, with its north pole towards the Sun until about 2030, so Hubble only sees the north: the south is filled in
  from the north's bands. It's barely squashed (2%), darker towards its edge. It turns backwards, once in 17 hours
  14 minutes, so the Sun rises in the west, but lying on its side, in 2026 the Sun never sets over most of the north
  and never rises over most of the south. From the clouds the Sun's a nineteenth as wide as from home, the sky's a
  deeper blue-green (the methane in the air takes in red light, drawn as the Earth's ozone is), and its five big
  moons are overhead: Ariel three quarters as wide as the full Moon from home, Miranda and Umbriel half, Titania and
  Oberon less. The height buttons take you down through its clouds (methane ice, hydrogen sulphide at about 60 km,
  then, from models, ammonium hydrosulphide and water), into the dark, the hydrogen glowing red-hot 2,000 km down,
  then the "ices", a hot, dense fluid of water, ammonia and methane, from 5,000 km down, and on to the core, 20,000 km
  below the clouds. The location button opens Hubble's map, with its places: the poles, the polar cap, the northern
  jet stream, the dark spot of 2006 and Berg. Its rings are drawn as they are, narrow and as dark as charcoal: from far
  above, the epsilon ring is a faint ellipse round it, and from its moons, all the rings are a thin line across it. The height buttons go up to 1.5
  million km, past Oberon. (Its air below the clouds is the same simple model as Jupiter's and Saturn's, in
  `giantair.js`, with Uranus's numbers in `uranusair.js`.)
- **Go to Uranus's moons:** each of its five big moons' cards (Miranda, Ariel, Umbriel, Titania and Oberon) has **Go
  there**, and the flight lands you on it. Each keeps one face to Uranus, which hangs still over that side, from
  nearly 23° across on Miranda to 5° on Oberon. But they lie on their sides, as Uranus does (they turn backwards,
  with it, so their north poles are Uranus's), so for decades at a time the Sun circles over one pole: in 2026 it
  never sets over most of the north, and never rises over most of the south, and Uranus, lit from the north, is
  always about half lit. Only around the equinoxes, the last in 2007 and the next around 2050, does Uranus cover the
  Sun, for up to two hours on Miranda and four and a half on Oberon, every time round, for six years on Miranda and
  one on Oberon. Their maps are the USGS's, from Voyager 2's pictures of 1986, in grey. Voyager saw only their
  southern halves, then in summer: the north is made up, filled in from the south, upside down, half way round and
  softened (`tools/fetch-uranus-moon-maps.sh`). Their places, all in the south, are from the IAU's names, each with
  a note: Verona Rupes, perhaps the tallest cliff in the Solar System, and Miranda's three coronae; Ariel's rift
  valleys; Wunda's bright ring on dark Umbriel; Titania's Messina Chasmata; Oberon's dark-floored craters.
- **Go to Neptune:** Neptune's card has **Go there** too. As over the other giants, there's no ground, so the flight
  comes in 100 km above the clouds and stays up. Seen from above, its globe is Hubble's map of the cloud tops from
  2026 (OPAL): pale blue, with faint bands, since its bright white clouds have been few lately. Its south pole is
  tipped towards the Sun until about 2046, so Hubble only sees a little past the equator: the far north is filled in
  from the south. It's squashed by 1.7%. It turns once in 15 hours 58 minutes, the same way as the Earth, and it's
  tipped over by 28°, so its seasons work as ours do, each about 41 years long: in 2026 the Sun never sets near the
  south pole and never rises near the north. From the clouds the Sun's a thirtieth as wide as from home, and 900
  times fainter, the sky's a deeper blue, and Triton, its one big moon, nearly as wide as the full Moon from home,
  rises about every 14 and a half hours, going round backwards. The height buttons take you down through its clouds
  (methane ice, hydrogen sulphide at about 50 km, then, from models, ammonium hydrosulphide and water), into the
  dark, the hydrogen glowing red-hot 2,000 km down, then the "ices" from 5,000 km down, and on to the core, nearly
  20,000 km below the clouds. The location button opens Hubble's map, with its places: the poles, the Great Dark
  Spot, the Wizard's Eye and the Scooter that Voyager 2 saw in 1989, the South Polar Feature, the Northern Dark Spot
  of 2018 and the equator, where the wind blows at up to 2,000 km an hour. Its five faint rings aren't drawn yet. The
  height buttons go up to a million km, past Triton. (Its air below the clouds is the same simple model, with
  Neptune's numbers in `neptuneair.js`.)
- **Go to Triton:** Triton's card has **Go there** too, and the flight lands you on it. It keeps one face to Neptune,
  which hangs still over that side, 8° across, 15 times as wide as the full Moon from home. Triton goes round
  backwards (it turns backwards with it, so its north pole is on Neptune's north side and its leading side at
  90° E, as the IAU has them), on an orbit tipped 23°, so its seasons are strong: in 2026 the Sun stands 29° south
  of its equator at noon, never setting over the far south and never rising over the far north. The Sun is that far
  from its orbit too, so Neptune never goes quite new or full: it swells to nearly full at midnight, lighting the
  ground about as brightly as the full Moon at home, and thins to a crescent at noon. Only from 2044 to 2049, as the
  Sun crosses Triton's orbit, does Neptune cover the Sun, for up to three hours, every time round. Its map is the
  USGS's colour mosaic from Voyager 2's pictures of 1989, its colours softened; Voyager saw only the south and a
  little of the north, so the far north is made up, filled in from the ground south of it
  (`tools/fetch-triton-map.sh`). Its places, from the IAU's names, each have a note: Hili and Mahilani, the geysers
  Voyager saw erupting; Uhlanga Regio, the pink south polar cap; the dark spots of Akupara Maculae; Mazomba, its
  biggest crater; the cantaloupe terrain of Bubembe Regio; Slidr Sulci; Cipango Planum and Leviathan Patera, perhaps
  ice volcanoes; and Ruach and Tuonela Planitia, walled plains like frozen lakes.
- **Go to Pluto:** Pluto's card has **Go there** too, and the flight lands you on it: a dwarf planet with ground to
  stand on, and air a hundred-thousandth as thick as at home, far too thin to light the sky. It and Charon go round a
  point between them, 2,100 km from Pluto's middle, which is where astronomy-engine has Pluto: its middle is shifted
  from there, away from Charon (`setCentreShift` in `astro.js`), or from Charon it would be 6° out. Each keeps one
  face to the other, so Charon hangs still over the side of Pluto facing it, nearly 4° across, seven times as wide
  as the full Moon from home, drawn as its own globe, with its map. Pluto is tipped right over, by 120°, and its
  year lasts 248 of ours: since 1988 the Sun has been north of the equator, and in 2026 it stands 60° north at
  noon, so it never sets north of about 30° N and never rises south of about 30° S, until it crosses the equator in 2109. From here the Sun is a point about a minute of arc across at most, 900 to 2,400 times fainter than at home over Pluto's year. Its
  map is NASA's colour map from New Horizons' pictures of 2015, with its pale heart and dark red Belton Regio (in
  blue, red and near-infrared light, so its colours are stronger than the eye would see); New Horizons saw none of
  the far south, so that's made up, filled in from the ground north of it (`tools/fetch-pluto-maps.sh`). From Pluto and Charon the Sun is that point, with no other moon to enlarge, so the **Enlarge** switch isn't shown, and nothing's enlarged. Its places, from the IAU's names, each have
  a note: Tombaugh Regio, the heart, and Sputnik Planitia, its plain of churning nitrogen ice; Belton Regio, the
  dark band once nicknamed Cthulhu; Wright Mons and Piccard Mons, perhaps ice volcanoes; Tenzing Montes and Al-Idrisi
  Montes, mountains of water ice; the bladed ground of Tartarus Dorsa; Sleipnir and Virgil Fossae; Burney and
  Elliot craters; Hayabusa Terra; and Lowell Regio round the north pole.
- **Go to Charon:** Charon's card has **Go there** too. Pluto hangs still over the side facing it, 7° across, 14
  times as wide as the full Moon from home. Its north pole is Pluto's, and its leading side at 90° W. The Sun is 60°
  north of its orbit in 2026, so Pluto is never new or full, only between a quarter and three quarters lit,
  lighting the ground at most about half as brightly as the full Moon at home. Only from 2104 to 2113 does Pluto
  cover the Sun, for up to three hours, every time round. Its map is from New Horizons too, grey, with a dark red
  cap at each pole (`tools/fetch-pluto-maps.sh`). Its places each have a note: Neverland Regio, the dark red north
  polar cap once nicknamed Mordor; Vulcan Planitia, the smooth southern plains (the New Horizons team's name for
  them, not yet the IAU's); Kubrick Mons, Clarke Montes and Butler Mons, mountains in moats; Argo, Mandjet and
  Caleuche Chasmata, its canyons; and Dorothy, its biggest crater.
- **Go to the Sun:** the Sun's card has **Go there** too. There's nowhere to land, so the flight comes in 6.1 million
  km over its north pole, as close as Parker Solar Probe came, and you stay up (there's no **Land**). The **−**
  button goes down a stop at a time, with a note at each: into the corona, among the prominences, the chromosphere,
  and just above the photosphere, its visible surface, 400 km below you, with its granules, each about 1,000 km
  across. That's as low as you go: below it, there's only glare. The **+** button goes out: as far from it as
  Mercury, as the Earth, Jupiter and Neptune, and on to 120 AU, about where Voyager 1 left the Sun's wind, looking
  down on all the planets going round (turn on their orbits in Layers). Close by, it's drawn as its own globe
  (`glowing` in `scene/earth.js`), as bright as it is, darker and redder towards its edge, its granules fading in
  as they grow to a few pixels, with its faint corona round it (Baumbach's sums), and the eye adapts to it;
  further out, it's a point in its glare again. The **Enlarge** switch isn't shown over it, and nothing's enlarged. Its sunspots and prominences come and go in days, so none are drawn.
  Its places are only its poles and its belts by latitude (`sun.js`), on a plain map with no night side.
- **Overlays:** the Sun's path today with hour marks (on the Moon, Mercury, Venus, Mars and its moons, Jupiter and its moons, Saturn and its moons, Uranus and its moons, Neptune and Triton, Pluto and Charon, through a whole day there,
  with dates: on Mercury it doubles back where the Sun stops and goes back), the solstice and equinox paths, the Moon's path, the ecliptic,
  the celestial equator, and alt/az and RA/Dec grids.
- **What's up tonight:** the info panel plans the night ahead from where you are: when it's dark, when the Moon
  is up and how much of it is lit, each planet you can see with when it rises or sets and when it's best, the
  constellations high up in the middle of the night, and the clusters, nebulae and galaxies worth looking for,
  by eye or with binoculars. That last list takes in your sky's light pollution, the moonlight (Krisciunas and
  Schaefer's model of a moonlit sky) and how high each one gets. Tap a time to go to it, looking at it. In a
  light summer night, under the midnight Sun or in the polar night, it says so.
- **Info panel:** rise, set and transit times, twilight, day length, Moon phases and age, distances, light travel time,
  and the brightest stars in each constellation. Stars have distances too, from their Hipparcos parallaxes: in
  kilometres, in years of light travel (light-years), and the year the light you see left them. Distant stars are hard
  to measure, so those say "about" or give a range, and what was happening on the Earth when that light set off
  ("14 years before Columbus sailed to America"). A star's card also gives how hot it is (from its colour), how much
  light it really gives out (from its distance), how near the poles of the sky come to it as they slowly circle every
  26,000 years (Thuban was the North Star in 2800 BCE, Vega will be around 13,800 CE), how far you'd have to go to see
  one that never rises here, and, for 45 famous stars, what the name means and something to know. Each planet's card gives its size, whether it's going backwards
  against the stars, and when it's next best to see (opposite the Sun, or for Mercury and Venus furthest from it),
  with a note about it, much of it about right now: Venus's phase, how far open Saturn's rings are, how late Jupiter's
  light makes Io's eclipses (Ole Rømer's speed of light), how far round the Sun Pluto has got since it was found.
  In the notes, every planet, moon, constellation and star mentioned is a link to it, and every time (when something
  rises, is highest, sets or comes over the mountains, and the Sun's twilights) takes you to that moment, looking at it.
  Each constellation's card gives its size (from the IAU's boundaries, and its rank of the 88), its story, who first
  drew it, its nearest star, when it's highest at midnight, how much of it you can see from where you are, and, for
  the 13 the Sun passes through, the dates it really does: not the horoscope's, which the sky has drifted from by
  almost a month (and which leave out Ophiuchus).
  Choosing something from the search, the night's list or a link in a card turns you to face it, zoomed in or out
  as you were; **Look at it** on its card then zooms in to suit it, and from then on the view turns with it as it
  moves, like a telescope's motor drive, so it stays in view with time sped up or zoomed right in (the Earth and
  Moon from Venus, say, or the ISS crossing the sky). A **Following …** button by the compass says what it's
  following, and its card's **Look at it** says **Following**; tap either to stop. Zooming keeps it going; turning the view yourself (or Reset view, Look up or Face the
  Earth turning it), choosing something else, or it going out of sight lets it go; going out of sight, a note says why (it set, or went behind the hills, the world below or the clouds). If something's hidden (behind the hills, the world below
  you, or Venus's clouds), you face its way with the hills, the world's edge or the clouds in view, and **Look at
  it** is greyed out, its tooltip saying why.
  The back arrow at the top of a card retraces your steps: go from Saturn to Tethys, and from there to Dione, and it
  takes you back to Tethys, then Saturn, turning to each one, then to the overview (its tooltip says where it goes).
  Back at the overview it zooms back out, still looking the same way: to the usual view on the ground, or as far as
  Reset zoom goes up above the Earth. Things you can't go back to any more (a mountain you've left, the Earth once
  you've landed) are skipped.
- **Point at sky:** on a phone, hold it up and the sky follows it, so you can aim at a star and read its name. It
  uses the compass for north (via `deviceorientationabsolute` on Android, `webkitCompassHeading` on iOS). Phone
  compasses are often a few degrees out and point to magnetic north, so dragging sideways turns the sky into line.
- **Share links:** the address always holds where you're standing, the moment, which way you're looking, the zoom
  and whatever you've picked out, so a link opens exactly the sky you saw. Risen up above the Earth, it also holds how
  high you are and when you took off, so it opens straight onto the same view from space. While the clock is on now (real time), the
  link leaves the time out, so it opens on the sky as it is whenever it's followed. The **Share** button sends it (or
  copies it). Layer toggles stay out of the link, since those are each person's own preferences. Places are kept to
  about a metre, so the link shows exactly what you saw: the same hills and names, even standing on a summit.
- **Hills and mountains:** the real skyline around you, from free elevation maps. The Sun can be up and still hidden:
  from Tromsø in late November it never clears the mountains, and the info panel shows when the Sun, Moon and
  planets are actually **over the mountains** (in Tromsø the Sun first shows again on 21 January, Soldagen). The
  skyline accounts for the Earth's curve and for light bending near the ground. Named peaks you can actually see
  (with no nearer land in the way) are labelled in green. Tap one for its height and distance, or fly to its summit and
  watch the land drop away as you climb. Towns and villages, lighthouses, observatories, and tall towers and
  masts are labelled too, when you can see them.
  Buildings and trees aren't included.
- **Sea, lakes and rivers:** wherever you are, the water you can see mirrors the sky and the hills across it, more
  strongly at a low angle, with a glittering path under the Sun or the Moon. The water comes from OpenStreetMap
  (through OpenFreeMap's map tiles), so it follows the real coast; it's drawn where the land would let you see it, so
  a headland or a slope down to the shore can hide the sea.
- **See through the earth:** turn off **Solid ground** and the hills become a faint outline. Below them the sky is
  always a dark night sky, whatever the time of day, so you can see the stars, planets, Sun and Moon that are below
  the land, and read their labels.
- Works with mouse, keyboard and touch.

### Controls

| Action           | Mouse / touch                | Keyboard        |
| ---------------- | ---------------------------- | --------------- |
| Look around      | Drag the sky, or the compass | Arrow keys      |
| Zoom             | Scroll / pinch / − + buttons | `+` / `-`       |
| Select an object | Click / tap                  |                 |
| Find an object   | The Find box                 | `⌘K` / `Ctrl+K` |
| Point at sky     | Point at sky button (phones) |                 |
| Reset view       | Reset view button            | `0`             |
| Play / pause     | ▶ button                     | Space           |
| Faster / slower  | ⏩ / ⏪                      | `]` / `[`       |
| Back to now      | Now                          | `n`             |

### Link format

```
#body=earth&lat=59.91&lon=10.74&tz=Europe/Oslo&t=2026-12-04T19:22:12Z&az=182.3&alt=21.2&fov=80.0&sel=star:Sirius
```

Every part is optional; whatever a link leaves out stays as it is (here and now, the usual view). `body` is the world
you're standing on: `earth`, `moon`, `mercury`, `venus`, `mars`, `phobos`, `deimos`, `jupiter`, `io`, `europa`, `ganymede`, `callisto`, `saturn`, `mimas`, `enceladus`, `tethys`, `dione`, `rhea`, `titan`, `iapetus`, `uranus`, `miranda`, `ariel`, `umbriel`, `titania`, `oberon`, `neptune`, `triton`, `pluto`, `charon` or `sun`. On another world, `lat` and `lon` are its own, and
`home=59.91,10.74` is your place on the Earth (whose time zone, `tz`, the clock keeps):
`#body=moon&lat=0.6741&lon=23.473&home=59.91,10.74&tz=Europe/Oslo`. Up above any of them, `up` (km) and `from` (when you
took off) say where you're floating; riding a spacecraft, `ride=iss` (or `tiangong`, `hubble`, `jwst`) takes their
place, as the moment alone says where it is and how the view is turned. `sel` is `sun`, `moon`,
`planet:Mars`, `satellite:Io` (a planet's moon), `craft:iss` (or `craft:tiangong`, `craft:hubble`, `craft:jwst`), `star:Sirius` (or a Hipparcos number, `star:32349`), `con:Ori` or
`dso:M31` (a cluster, nebula or galaxy: `dso:NGC5139`, `dso:LMC`). Editing the address in place jumps
there.

From the browser console, `planetarium.clock.set(Date.parse("2027-08-02T10:00Z"))` jumps to any instant.

## Running locally

```bash
npm install
npm start            # live-server on http://localhost:3000
npm run dev          # or serve on http://localhost:8076
# or, with no Node tooling at all:
python3 -m http.server 3000
```

Location access and the motion sensors (Point at sky) need `https://` or `localhost`. To try Point at sky on a
phone before deploying, serve it over HTTPS, for example with a tunnel such as `npx localtunnel --port 3000`.

### Checks

```bash
npm test             # Vitest, once (npm run test:watch to keep watching)
npm run lint:check   # ESLint
npm run format:check # Prettier
```

The same checks run on every pull request. There's no build step, so the tests also check that every file and module
the page loads exists. `three` and `astronomy-engine` are dev dependencies so the tests can use them; the page itself
loads them from a CDN through the import map in `index.html`, and `npm run importmap` keeps that at the versions in
`package.json`.

## Project structure

```
planetarium/
├── index.html
├── css/styles.css
├── src/
│   ├── main.js            # app setup, render loop, eye adaptation, picking, labels
│   ├── astro.js           # astronomy-engine wrapper → horizon (world) frame
│   ├── moon-states.js     # Himalia's and Elara's positions from JPL (generated)
│   ├── satellites.js      # the planets' moons: positions, shadows, eclipses, next events (from anywhere)
│   ├── climb.js           # how high you are, second by second, rising and landing
│   ├── earthpatch.js      # which sharp map tiles to show close up, where you're looking
│   ├── clock.js           # simulated time, rates, smooth jumps
│   ├── timezone.js        # wall-clock time for any location
│   ├── projection.js      # perspective ↔ stereographic projection (JS side)
│   ├── terrain.js         # elevation tiles → skyline profile, and when bodies clear it
│   ├── water.js           # map tiles → where the sea, lakes and rivers are
│   ├── lightpollution.js  # night-lights tiles → the glow of towns on the sky, and the Bortle scale
│   ├── png.js             # decoding map tiles by hand
│   ├── cachedfetch.js     # fetch, keeping a copy in Cache Storage
│   ├── space.js           # positions in space (Sun-centred, J2000), for distances from wherever you stand
│   ├── spacecraft.js      # the ISS, Tiangong, Hubble (CelesTrak, SGP4) and Webb (Horizons): shadow, brightness, passes
│   ├── worlds.js          # the worlds you can stand on (Earth, Moon, Mercury, Venus, Mars, Phobos, Deimos, Jupiter and its big four, Saturn and its seven, Uranus and its five, Neptune and Triton, Pluto and Charon, and over the Sun): their settings, places on them, and their horizons
│   ├── sites.js           # naming places on other worlds, and rising and setting there
│   ├── regions.js         # which country or sea a point on the Earth is in (for what a spacecraft is over)
│   ├── lunar.js           # on the Moon: its places, the Earth's phase and light
│   ├── mercury.js         # on Mercury: its places, and its days and years
│   ├── venus.js           # on Venus: its places, and its days and years
│   ├── mars.js            # on Mars: its places, and its days and years
│   ├── marsmoons.js       # on Phobos and Deimos: their places
│   ├── jupiter.js         # in Jupiter: its places and bands, its days and years, and what's at each depth
│   ├── saturn.js          # in Saturn: its places and bands, its days and years, and what's at each depth
│   ├── uranus.js          # in Uranus: its places and regions, its days and years, and what's at each depth
│   ├── uranusmoons.js     # on Uranus's five big moons: their places, from the IAU's names, and their sizes
│   ├── neptune.js         # in Neptune: its places and regions, its days and years, and what's at each depth
│   ├── triton.js          # on Triton: its places, from the IAU's names, and its size
│   ├── pluto.js           # on Pluto: its places, from the IAU's names, its days and years, and its size
│   ├── charon.js          # on Charon: its places, from the IAU's names, and its size
│   ├── rings.js           # Saturn's and Uranus's rings: their profiles, what's where, and their shadow (JS twin of scene/rings.js)
│   ├── io.js              # on Io: its places, its size and pull
│   ├── europa.js          # on Europa: its places, its size and pull
│   ├── ganymede.js        # on Ganymede: its places, its size and pull
│   ├── callisto.js        # on Callisto: its places, its size and pull
│   ├── mimas.js           # on Mimas: its places, its size and pull (and enceladus.js, tethys.js, dione.js, rhea.js, iapetus.js)
│   ├── titan.js           # on Titan: its places, its size and pull, and what's at each height
│   ├── titanair.js        # Titan's haze: how much light gets through at each height, and its orange ball from outside
│   ├── planetshine.js     # the light a planet throws on its moons (Mars's on Phobos, Jupiter's on its big four, Saturn's on its seven)
│   ├── clouds.js          # Venus's clouds: the fog, the overcast and the orange light below them
│   ├── giantair.js        # a giant planet's air: its clouds, the dark below them, and the glow all the way to the core
│   ├── jupiterair.js      # Jupiter's air, from giantair.js: the Galileo probe's measurements, and models below
│   ├── saturnair.js       # Saturn's air, from giantair.js: colder, its clouds deeper
│   ├── uranusair.js       # Uranus's air, from giantair.js: colder still, with methane, over a deep fluid of "ices"
│   ├── neptuneair.js      # Neptune's air, from giantair.js: as Uranus's, in a stronger pull, with a heat of its own
│   ├── places.js          # each world's places, map, and where the Sun and the Earth are overhead
│   ├── ride.js            # riding a spacecraft: the frame that turns with its orbit, the flight across to it
│   ├── voyage.js          # flying from one world to another (round the Sun, if it's in the way)
│   ├── stars.js           # more about the stars: names, temperatures, true brightness, pole stars
│   ├── sun.js             # over the Sun: its poles and belts, its turning, and the heights worth stopping at
│   ├── eclipses.js        # the Earth's shadow on the Moon, the red ring round it, and finding eclipses
│   ├── constants.js       # sizes and distances shared by the astronomy and the drawing
│   ├── constellations.js  # the constellations: sizes, stories, who drew them, the Sun’s real dates
│   ├── deepsky.js         # clusters, nebulae and galaxies: names, distances, notes, and when you can see them
│   ├── tonight.js         # what's up tonight: the dark hours, the Moon, the planets, faint things to find
│   ├── trail.js           # the trail of what you've looked at, for the info panel's back arrow
│   ├── scene/
│   │   ├── atmosphere.js  # scattering model (GLSL + JS twin)
│   │   ├── earth.js       # the Earth (and the Moon) seen from above, drawn into the sky, and the air along its edge
│   │   ├── earthpatch.js  # the sharp map tiles close up, drawn into textures
│   │   ├── bodies.js      # Sun, Moon, ground
│   │   ├── points.js      # stars and planets as points
│   │   ├── deepsky.js     # clusters, nebulae and galaxies as soft glows
│   │   ├── planets.js     # planets as discs, zoomed right in (phases, Saturn's rings)
│   │   ├── rings.js       # Saturn's and Uranus's rings close up, from their profiles: lit, see-through, and in the planet's shadow
│   │   ├── lines.js       # lines on the sky (refraction-aware)
│   │   ├── overlays.js    # constellations, grids, paths
│   │   ├── orbits.js      # the Moon's, the Earth's and the planets' orbits, in perspective
│   │   ├── moonorbits.js  # the moons' orbits round their planets: on the sky, or in perspective close by
│   │   └── glsl.js        # shared shader code: tone mapping, sky lookup, refraction
│   └── ui/                # time bar, compass, location dialog, Moon map, info panel, layers, search, labels, camera
├── data/                  # stars, constellations, cities, land, country and sea outlines, Webb's path, Saturn's rings (compact JSON)
├── textures/            # the Moon, Mercury, Venus (radar), Mars, Phobos, Deimos, Jupiter and its big four, Saturn and its seven, Uranus and its five, Neptune and Triton, Pluto and Charon, a plain map of the Sun, the Milky Way, and the Earth by day, by night and its seas
├── test/                  # Vitest tests
└── tools/                 # scripts that produced data/, and the import map updater
```

## Data & credits

- Positions: [astronomy-engine](https://github.com/cosinekitty/astronomy) by Don Cross (MIT)
- 3D: [three.js](https://threejs.org) (MIT)
- Spacecraft orbits: [CelesTrak](https://celestrak.org) (from the US Space Force's tracking), via
  [planetarium-orbits](https://github.com/druewilding/planetarium-orbits), worked forward with
  [satellite.js](https://github.com/shashwatak/satellite-js) (MIT)
- The Webb telescope's path: [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) (from NASA Goddard's flight
  dynamics team)
- Stars (Hipparcos, to mag 6), constellation lines and star names:
  [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause)
- Star distances: parallaxes from the Hipparcos new reduction (van Leeuwen 2007, ESA), via the
  [Gaia archive](https://gea.esac.esa.int/archive/)
- Milky Way: [NASA SVS Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851) (the star-free Milky Way layer,
  public domain), with the blurry glows of clusters and galaxies filled in (`tools/clean-milkyway.py`), since
  they're drawn on their own
- Clusters, nebulae and galaxies: places, brightness and sizes from [d3-celestial](https://github.com/ofrohn/d3-celestial)'s
  Messier and bright deep-sky lists (BSD-3-Clause), with a few more added by hand (`tools/convert-deepsky.mjs`);
  distances are the usual modern estimates
- Moonlit sky (for what's up tonight): Krisciunas & Schaefer, [A model of the brightness of moonlight](https://doi.org/10.1086/132921) (1991)
- Moon texture: [NASA SVS CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) (LRO, public domain)
- Mercury texture: MESSENGER's MDIS enhanced-colour mosaic (NASA/JHU APL/Carnegie Institution of Washington,
  public domain), toned down to about a third of its colour, its gaps filled from the black-and-white mosaic, from the
  [USGS planetary map server](https://planetarymaps.usgs.gov/) (`tools/fetch-mercury-map.sh`)
- Places on Mercury: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/); where
  MESSENGER came down, from NASA. Its orientation (0° set by Hun Kal, at 20° W) is the IAU model, via astronomy-engine.
  The Earth's brightness from there: Mallama and others (2017)
- Venus map: Magellan's colourised radar mosaic (NASA/JPL, public domain), toned down to about two fifths of its
  colour, from the [USGS planetary map server](https://planetarymaps.usgs.gov/) (`tools/fetch-venus-map.sh`)
- Places on Venus: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/); where the
  Venera, Vega and Pioneer Venus landers came down, from NASA's records. Its orientation (0° through the crater Ariadne) is the IAU
  model, via astronomy-engine. Its clouds and the light below them: the Venera 9–14 light measurements and the Venus
  International Reference Atmosphere (temperatures and pressures at each height)
- Mars map: the USGS's colour mosaic of Viking's pictures (MDIM 2.1, NASA/JPL/USGS, public domain), its blue toned
  down for the dust's butterscotch, from the [USGS planetary map server](https://planetarymaps.usgs.gov/)
  (`tools/fetch-mars-map.sh`)
- Places on Mars: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/); where the
  landers came down, from NASA's and the other missions' records. Its orientation (0° through the crater Airy-0) is
  the IAU model, via astronomy-engine. Its dusty air: a typical optical depth of a half, with the dust's colours and
  scattering roughly as the rovers and orbiters have measured them; the shapes of Phobos and Deimos are the IAU's
  ellipsoids
- Phobos map: the USGS's global mosaic of Mars Express's Super Resolution Channel pictures with Viking's (Willner and
  others, 2008; ESA/DLR/FU Berlin, NASA/JPL, USGS), its few gaps near the poles filled from the USGS's shaded relief
  map. Deimos map: Philip Stooke's, from Viking's pictures on Peter Thomas's shape model (2001), from the [USGS
  planetary map server](https://planetarymaps.usgs.gov/) (`tools/fetch-mars-moon-maps.sh`)
- Places on Phobos and Deimos: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/).
  Each is turned with its long end towards Mars (0° N 0° E), as the IAU's longitudes have it
- Jupiter map: Hubble's OPAL global map of 11–12 December 2025 (Simon, Wong and Orton; NASA, ESA, STScI), true
  colour, from [MAST](https://archive.stsci.edu/hlsp/opal), its latitudes turned planetocentric and its poles
  (which Hubble sees edge on) filled in plain (`tools/fetch-jupiter-map.sh`)
- Places on Jupiter: the bands as the British Astronomical Association's guide has them; the Great Red Spot's drift
  from JUPOS's measurements (via [Project Pluto](https://www.projectpluto.com/grs_lon.txt)); the Galileo probe's entry
  from NASA. Its air: the Galileo probe's measurements down to 150 km, and models of Jupiter's insides below that.
  Its pole and System III are the IAU's, via astronomy-engine
- Io map: the USGS's global mosaic of Galileo's and Voyager's pictures with Galileo's colour (NASA/JPL, USGS), its
  colour toned down to about two thirds, from the [USGS planetary map
  server](https://planetarymaps.usgs.gov/) (`tools/fetch-jupiter-moon-maps.sh`)
- Europa map: the USGS's global mosaic of Galileo's and Voyager's pictures (NASA/JPL, USGS), 500 m a pixel, tinted
  the cream of its ice, its blank south pole filled in plain, from the same server (`tools/fetch-jupiter-moon-maps.sh`)
- Ganymede and Callisto maps: the USGS's global mosaics of Galileo's and Voyager's pictures (NASA/JPL, USGS), 1 km a
  pixel, tinted, their blank patches filled in plain, from the same server (`tools/fetch-jupiter-moon-maps.sh`)
- Places on Io, Europa, Ganymede and Callisto: the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/),
  as east longitudes. Each is turned with 0° N 0° E towards Jupiter, as the IAU's longitudes have it
- Saturn map: Hubble's OPAL global maps of 2026 and, for the band its rings hid then and the far north, 2022 (Simon,
  Wong and Orton; NASA, ESA, STScI), from [MAST](https://archive.stsci.edu/hlsp/opal), the older one's colours
  matched to the newer's, tinted to Saturn's colour, and its latitudes turned planetocentric
  (`tools/fetch-saturn-map.sh`)
- Saturn's rings: the Cassini radio occultation profile of 3 May 2005 (Rev 7, X band, 10 km resolution; Marouf and
  others), from NASA's Planetary Data System [Ring-Moon Systems Node](https://pds-rings.seti.org/), the F ring added
  as a strand (`tools/fetch-saturn-rings.mjs`); their brightness and colour from Cassini's pictures, lit by the
  classic single-scattering sums for a layer of particles
- Places on Saturn: the hexagon, the polar storms, the Great White Spot of 2010, Storm Alley and Cassini's plunge
  (9.4° N, 53° W, on 15 September 2017) from NASA's Cassini results. Its air: models of Saturn's insides; its core
  from Cassini's ring seismology (Mankovich and Fuller, 2021). Its pole and System III are the IAU's, via
  astronomy-engine
- Maps of Saturn's moons: Cassini's pictures (NASA/JPL/Space Science Institute): Mimas's NASA's global map of June
  2017 ([PIA17214](https://photojournal.jpl.nasa.gov/catalog/PIA17214)); Enceladus's, Tethys's, Dione's, Rhea's and
  Iapetus's the USGS's global mosaics (with Voyager's pictures filling gaps on Dione, Rhea and Iapetus); Titan's the
  USGS's of Cassini's near-infrared map of its ground (938 nm), all in grey and tinted
  (`tools/fetch-saturn-moon-maps.sh`). Places on them: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/), with Huygens's landing place from ESA. Titan's haze: the
  Huygens probe's measurements (Tomasko and others, 2005, 2008)
- Uranus map: Hubble's OPAL global map of 2025 (Simon, Wong and Orton; NASA, ESA, STScI), from
  [MAST](https://archive.stsci.edu/hlsp/opal), its south filled in from the north, its colours softened and tinted to
  Uranus's colour, and its latitudes turned planetocentric (`tools/fetch-uranus-map.sh`)
- Places on Uranus: the polar cap from Hubble's yearly OPAL maps, the north polar cyclone from radio telescopes (the
  VLA, Akins and others, 2023), the dark spot of 2006 from Hubble (Hammel and others, 2009), Berg from Keck and
  Hubble (Sromovsky and others). Its air: hydrogen sulphide above the clouds (Irwin and others, 2018), models of its
  insides below. Its pole and spin are the IAU's, via astronomy-engine
- Uranus's rings: each ring's radius, width and optical depth from Voyager 2's and the Earth's occultations (French
  and others, 1991; Esposito and others, 1991), as NASA's Planetary Rings Node lists them
- Maps of Uranus's moons: the USGS's, from Voyager 2's pictures (NASA/JPL/USGS), as [NASA's 3D
  Resources](https://github.com/nasa/NASA-3D-Resources) publish them, in grey, their unseen north made up from their
  south (`tools/fetch-uranus-moon-maps.sh`). Places on them: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/)
- Neptune map: Hubble's OPAL global map of 2026 (Simon, Wong and Orton; NASA, ESA, STScI), from
  [MAST](https://archive.stsci.edu/hlsp/opal), its far north filled in from the south, its colours softened and tinted
  to Neptune's colour, and its latitudes turned planetocentric (`tools/fetch-neptune-map.sh`)
- Places on Neptune: the Great Dark Spot, the Wizard's Eye and the Scooter from Voyager 2's pictures (Smith and
  others, 1989), the South Polar Feature and its turn from Karkoschka (2011), the warm south pole from the Very Large
  Telescope (Orton and others, 2007), the Northern Dark Spot from Hubble (Simon and others, 2019). Its numbers: NASA's
  Neptune fact sheet; models of its insides below the clouds. Its pole and spin are the IAU's, via astronomy-engine
- Map of Triton: the USGS's colour mosaic from Voyager 2's pictures (Paul Schenk, 2014; NASA/JPL/USGS), from the
  [USGS planetary map server](https://planetarymaps.usgs.gov/), its colours softened and its unseen north made up
  (`tools/fetch-triton-map.sh`). Places on it: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/); its geysers from Soderblom and others (1990)
- Maps of Pluto and Charon: Pluto's is NASA's [colour map](https://science.nasa.gov/resource/pluto-global-color-map/)
  from New Horizons' pictures (NASA/JHUAPL/SwRI); Charon's the USGS's mosaic (July 2017, 300 m a pixel;
  NASA/JHUAPL/SwRI, USGS), from the [USGS planetary map server](https://planetarymaps.usgs.gov/), tinted. Their
  unseen south is made up (`tools/fetch-pluto-maps.sh`). Places on them: the IAU's [Gazetteer of Planetary
  Nomenclature](https://planetarynames.wr.usgs.gov/), and the New Horizons team's names for Vulcan Planitia and the
  nicknames Cthulhu and Mordor. Their poles and Pluto's spin are the IAU's, via astronomy-engine; Charon's orbit is
  fitted to JPL Horizons (PLU060), as the other moons' are
- Mimas's orbit: fitted to JPL Horizons (SAT441), as the other moons' are
- Places on the Moon: craters and seas from the IAU's [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), landing sites from NASA and the missions' published positions. Its orientation (where 0° N 0° E is, and its wobble) is the IAU model, via astronomy-engine
- Earth by day and its city lights: NASA's Blue Marble: Next Generation and Black Marble (VIIRS, 2016), public
  domain, from [NASA GIBS](https://www.earthdata.nasa.gov/gibs): the whole-Earth maps (`tools/fetch-earth-maps.mjs`)
  and, close up, its map tiles
- The Earth's seas (for the Sun's reflection): NASA's Blue Marble, as prepared for the
  [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets)
- Light pollution: NASA's [Black Marble](https://earthobservatory.nasa.gov/features/NightLights) night lights (VIIRS,
  2016, public domain), as tiles from [NASA GIBS](https://www.earthdata.nasa.gov/gibs). The model is fitted to come
  out near the [World Atlas of Artificial Night Sky Brightness](https://doi.org/10.1126/sciadv.1600377) (Falchi et al. 2016)
- Coastlines, countries, seas and cities: [Natural Earth](https://www.naturalearthdata.com) (public domain)
- Mountain, place and landmark names: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL),
  from [planetarium-labels](https://github.com/druewilding/planetarium-labels) (built from
  [Geofabrik](https://download.geofabrik.de)'s extracts)
- Water: [OpenFreeMap](https://openfreemap.org) vector tiles, © [OpenMapTiles](https://www.openmaptiles.org),
  data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)
- Terrain: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), built by Mapzen from SRTM, EU-DEM,
  Kartverket, GMTED, ETOPO1 and others ([attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md))

## Roadmap

1. ✅ The sky from your location
2. Earth from orbit: ✅ textured globe, day/night terminator, ✅ the Moon's, the Earth's and the planets' orbits;
   ✅ rising far enough to see the solar system from outside (over the Sun); still to come: true-scale sizes
3. Fly-to travel between bodies: ✅ to the Moon and back, ✅ to Mercury, ✅ to Venus, ✅ to Mars, ✅ to Phobos and
   Deimos, ✅ to Jupiter, ✅ to its four big moons, ✅ to Saturn, ✅ to its seven big moons, ✅ to Uranus, ✅ to its five big moons, ✅ to Neptune, ✅ to Triton, ✅ to Pluto and Charon, ✅ to the Sun; still to come: orbit trails
4. ✅ Standing on the Moon: Earth's phases, the two-week day; ✅ and on Mercury: the huge Sun, its backwards loop, the
   176-day day; ✅ and on Venus: above, in and under its clouds, the 117-day day; ✅ and on Mars: Phobos and Deimos
   overhead; ✅ and on Phobos and Deimos: Mars hanging still and huge, eclipsing the Sun; ✅ and in Jupiter: above
   its clouds, down through them, and on down to its core, with its moons overhead; ✅ and on Jupiter's four big
   moons: Jupiter hanging still and huge, eclipsing the Sun every time round; ✅ and in Saturn: above its clouds,
   under its rings and their shadow, and down to its core; ✅ and on Saturn's seven big moons: Saturn hanging still,
   its rings edge on; ✅ and on Titan, down through its haze; ✅ Enceladus's jets, ✅ the rings' shadow on the moons;
   ✅ and in Uranus: lying on its side, its blue-green sky, down to its core; ✅ and on Uranus's five big moons:
   Uranus hanging still, half lit, and the Sun circling over the north for decades; ✅ Uranus's rings; ✅ and in Neptune: its storms, its
   fast winds, Triton going round backwards, down to its core; ✅ and on Triton: Neptune hanging still, its
   geysers, the Sun south for decades; ✅ and on Pluto and Charon: each hanging still in the other's sky, the Sun
   north for decades; still to come: Neptune's rings,
   Titan's seas and rain, Phobos's and Deimos's true, lumpy shapes
5. Planets and moons: ✅ discs with phases and Saturn's rings, ✅ Jupiter's four big moons, their shadows and
   eclipses, ✅ Pluto, ✅ the big moons of Mars, Saturn, Uranus, Neptune and Pluto
6. ✅ The Martian sky, with its blue sunset
7. ✅ Eclipses: find them and jump to them, the red Moon, the Moon's shadow on the Earth, the red ring round the Earth from the Moon
8. ✅ Shareable links (place, time, view in the URL)
9. More of the night sky from the ground: ✅ light pollution, ✅ the deep-sky objects, ✅ "what's up tonight";
   still to come:
   - meteor showers: where each one's radiant is, when it peaks, how many you'd see an hour with the Moon and the
     radiant where they are, and the odd streak
   - variable stars that really vary as the clock runs: Algol dimming every 2 days 21 hours, Mira over 11 months
   - twinkling low down, and the Earth's shadow and the Belt of Venus after sunset
10. The International Space Station: ✅ see it cross the sky and vanish into the Earth's shadow, with its next
    passes (and Tiangong's and Hubble's), ✅ ride on it (and the others, Webb too), ✅ the Earth close
    below in detail, its cities' lights from the same night-lights tiles as the light pollution, and the air along its
    edge

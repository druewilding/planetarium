#!/bin/sh
# Fetches the map of Saturn's clouds into textures/saturn.jpg (2048 × 1024):
# longitude and latitude evenly spaced (180° W at the left, 0° in the middle, the north
# pole at the top), as the other worlds' maps are.
#
# It's the Hubble Space Telescope's map from its OPAL programme (Outer Planet
# Atmospheres Legacy: Simon, Wong and Orton), made from two turns of Saturn in 2026, in
# colour (filters at 395, 502 and 631 nm), with the darkening towards the edge of the
# disc taken out. Its longitudes are System III's, as Jupiter's (see
# fetch-jupiter-map.sh), here turned round to east longitudes, 0° in the middle.
#
# Hubble can't see all of Saturn at once:
# - In 2026 its rings hide a band just north of the equator (about 3° to 15° N), and the
#   far north is seen edge on. Both are filled from OPAL's map from 2022, when Saturn
#   was tipped the other way, showing the north, and the hexagon round its pole. That
#   map's colours are matched to 2026's over the latitudes both see well.
# - Then the whole map is tinted to the colour Saturn's disc is drawn (`surface` in
#   PLANETS, src/astro.js: OPAL's colours come out greenish), keeping its brightness.
# - Its latitudes are planetographic (square to the squashed globe's surface); here
#   they're planetocentric (seen from its centre), as worlds.js places things.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-saturn-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
opal="https://archive.stsci.edu/hlsps/opal"
curl -sfL -o "$tmp/2026.tif" "$opal/cycle33/saturn/hlsp_opal_hst_wfc3-uvis_saturn-2026a_f395n-f502n-f631n_v1_globalmap.tif"
curl -sfL -o "$tmp/2022.tif" "$opal/cycle29/saturn/hlsp_opal_hst_wfc3-uvis_saturn-2022a_f395n-f502n-f631n_v1_globalmap.tif"
# (1800 × 900, 5 pixels a degree. Rolled half round: 0° from the left edge to the middle.)
for y in 2026 2022; do magick "$tmp/$y.tif" -alpha off -roll +900+0 "$tmp/$y.png"; done

# Each channel's mean over 20° to 60° N (rows 150 to 350), as "r g b".
means() {
  magick "$1" -crop 1800x200+0+150 +repage -resize 1x1! -format "%[fx:r] %[fx:g] %[fx:b]" info:
}
set -- $(means "$tmp/2026.png") $(means "$tmp/2022.png")
magick "$tmp/2022.png" -channel R -evaluate multiply "$(echo "$1 / $4" | bc -l)" \
  -channel G -evaluate multiply "$(echo "$2 / $5" | bc -l)" \
  -channel B -evaluate multiply "$(echo "$3 / $6" | bc -l)" +channel "$tmp/2022-matched.png"

# Where 2026's map has Saturn: not black, and not within four degrees of where it stops
# (the edges are dimmed, by the rings' shadow or by being seen edge on), nor in the far
# north (from 66° to 72° N, fading over to 2022's). Feathered.
magick "$tmp/2026.png" -colorspace gray -threshold 8% -morphology Erode Rectangle:1x41 -blur 0x4 \
  \( -size 1x900 xc: -fx "lat = 90 - (j + 0.5) / 5; lat > 72 ? 0 : lat < 66 ? 1 : (72 - lat) / 6" -scale 1800x900! \) \
  -compose multiply -composite "$tmp/mask.png"
magick "$tmp/2022-matched.png" "$tmp/2026.png" "$tmp/mask.png" -compose over -composite "$tmp/both.png"

# Tinted: each channel scaled so the map's mean colour is Saturn's `surface`, [0.95, 0.85,
# 0.62] (as light: the map's values are squared to get that, so their square roots here).
set -- $(magick "$tmp/both.png" -resize 1x1! -format "%[fx:r] %[fx:g] %[fx:b]" info:)
luma="$(echo "0.2126 * $1 + 0.7152 * $2 + 0.0722 * $3" | bc -l)"
tr="$(echo "sqrt(0.95)" | bc -l)"
tg="$(echo "sqrt(0.85)" | bc -l)"
tb="$(echo "sqrt(0.62)" | bc -l)"
tluma="$(echo "0.2126 * $tr + 0.7152 * $tg + 0.0722 * $tb" | bc -l)"
magick "$tmp/both.png" -channel R -evaluate multiply "$(echo "$tr / $1 * $luma / $tluma" | bc -l)" \
  -channel G -evaluate multiply "$(echo "$tg / $2 * $luma / $tluma" | bc -l)" \
  -channel B -evaluate multiply "$(echo "$tb / $3 * $luma / $tluma" | bc -l)" +channel "$tmp/tinted.png"

# Planetographic to planetocentric: (1 − f)² = 0.81367, f being 1 − 54,364 / 60,268.
magick "$tmp/tinted.png" -resize 2048x1024! \
  -fx "p{i, (90 - atan(tan((0.5 - (j + 0.5) / h) * pi) / 0.81367) * 180 / pi) / 180 * h - 0.5}" \
  -quality 88 "$out/saturn.jpg"
echo "Wrote $out/saturn.jpg ($(wc -c < "$out/saturn.jpg") bytes)"

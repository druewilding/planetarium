#!/bin/sh
# Fetches the map of Jupiter's clouds into textures/jupiter.jpg (4096 × 2048):
# longitude and latitude evenly spaced (180° W at the left, 0° in the middle, the north
# pole at the top), as the other worlds' maps are.
#
# It's the Hubble Space Telescope's map from its OPAL programme (Outer Planet
# Atmospheres Legacy: Simon, Wong and Orton), made from two turns of Jupiter on 11 and
# 12 December 2025, in true colour (filters at 395, 502 and 631 nm), with the darkening
# towards the edge of the disc taken out. Its longitudes are System III's, west, from 0°
# at the left; here they're turned round to east longitudes, 0° in the middle (see
# jupiterAxes in src/worlds.js, which turns them with the Great Red Spot).
#
# Two changes:
# - Its latitudes are planetographic (square to the squashed globe's surface); here
#   they're planetocentric (seen from its centre), as worlds.js places things.
# - Hubble sees the poles edge on: past about 80° they're missing, and towards there
#   too bright. They fade, from 70°, to each pole's own colour round 65°, plain.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-jupiter-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -sfL -o "$tmp/map.tif" \
  "https://archive.stsci.edu/hlsps/opal/cycle32/jupiter/hlsp_opal_hst_wfc3-uvis_jupiter-2025a_f395n-f502n-f631n_v1_globalmap.tif"
# (3600 × 1800, 10 pixels a degree. Rolled half round: 0° from the left edge to the middle.)
magick "$tmp/map.tif" -alpha off -roll +1800+0 "$tmp/rolled.png"
north=$(magick "$tmp/rolled.png" -crop 3600x60+0+220 -resize 1x1! -format "rgb(%[fx:int(255*r)],%[fx:int(255*g)],%[fx:int(255*b)])" info:)
south=$(magick "$tmp/rolled.png" -crop 3600x60+0+1520 -resize 1x1! -format "rgb(%[fx:int(255*r)],%[fx:int(255*g)],%[fx:int(255*b)])" info:)
# (Each pole's colour, over the top and bottom halves, and how much of it: none within
# 70° of the equator, all of it from 80°.)
magick -size 3600x900 "xc:$north" -size 3600x900 "xc:$south" -append "$tmp/poles.png"
magick -size 1x1800 xc: -fx "lat = abs(90 - (j + 0.5) / 10); lat < 70 ? 0 : lat > 80 ? 1 : (lat - 70) / 10" \
  -scale 3600x1800! "$tmp/mask.png"
magick "$tmp/rolled.png" "$tmp/poles.png" "$tmp/mask.png" -compose over -composite "$tmp/filled.png"
# Planetographic to planetocentric: (1 − f)² = 0.87447, f being 1 − 66,854 / 71,492.
magick "$tmp/filled.png" -resize 4096x2048! \
  -fx "p{i, (90 - atan(tan((0.5 - (j + 0.5) / h) * pi) / 0.87447) * 180 / pi) / 180 * h - 0.5}" \
  -quality 88 "$out/jupiter.jpg"
echo "Wrote $out/jupiter.jpg ($(wc -c < "$out/jupiter.jpg") bytes)"

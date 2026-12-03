#!/bin/sh
# Fetches the map of Mars into textures/mars.jpg: 2048 × 1024, longitude and
# latitude evenly spaced (180° W at the left, 0° in the middle, the north pole at
# the top), as the other worlds' maps are.
#
# It's the USGS's colour mosaic of Viking's pictures (MDIM 2.1), from its map
# server: taken with the Sun high, so it shows what's light and dark (the rusty
# dust, the darker rock where the wind sweeps it clean, the ice caps) rather than
# shadows, which the shader adds. Its colours are a little too blue for the eye:
# the dust gets back some of its butterscotch, with the blue taken down (less so
# in the bright ice, which stays white). The last few degrees round each pole are
# patchy, and blurred.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-mars-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
WMS="https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/mars/mars_simp_cyl.map&SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=2048&HEIGHT=1024&FORMAT=image/png"
curl -sf -o "$tmp/colour.png" "$WMS&LAYERS=MDIM21_color"
magick "$tmp/colour.png" -alpha off -channel G -fx "u*(0.94+0.06*u.intensity^3)" -channel B -fx "u*(0.7+0.3*u.intensity^3)" +channel "$tmp/warm.png"
magick -size 2048x30 gradient:white-black \( -size 2048x964 xc:black \) \( -size 2048x30 gradient:black-white \) \
  -append -level 0,30% "$tmp/poles.png"
magick "$tmp/warm.png" \( +clone -blur 0x8 \) "$tmp/poles.png" -composite -quality 88 "$out/mars.jpg"
echo "Wrote $out/mars.jpg ($(wc -c < "$out/mars.jpg") bytes)"

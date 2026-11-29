#!/bin/sh
# Fetches the map of Mercury into textures/mercury.jpg: 2048 × 1024, longitude
# and latitude evenly spaced (180° W at the left, 0° in the middle, the north
# pole at the top), as the globe's shader reads it, and as the Moon's is.
#
# It's MESSENGER's enhanced-colour mosaic from the USGS map server, taken back
# to about a third of its colour (the real Mercury is a brownish grey): it was
# photographed with the Sun high, so it shows what's light and dark (the rays
# round young craters) rather than shadows, which the shader adds. Its few
# holes (and the poles, which it misses) are filled from the black-and-white
# mosaic, brightened to match.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-mercury-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
WMS="https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/mercury/mercury_simp_cyl.map&SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=2048&HEIGHT=1024&FORMAT=image/png&TRANSPARENT=true"
curl -sf -o "$tmp/colour.png" "$WMS&LAYERS=MESSENGER_Color"
curl -sf -o "$tmp/grey.png" "$WMS&LAYERS=MESSENGER_v8"
# Underneath: the black-and-white mosaic, as bright as the colour one on average.
magick "$tmp/grey.png" -background "gray(45%)" -flatten -colorspace gray -evaluate multiply 1.5 -colorspace sRGB "$tmp/base.png"
# Where the colour mosaic has nothing (see-through, or black), let the one below show, with soft edges.
magick \( "$tmp/colour.png" -alpha extract -threshold 50% \) \
  \( "$tmp/colour.png" -alpha off -colorspace gray -threshold 6% -morphology Erode Disk:2 \) \
  -compose multiply -composite -morphology Erode Disk:2 -blur 0x2 "$tmp/mask.png"
magick "$tmp/colour.png" -alpha off "$tmp/mask.png" -compose copy-opacity -composite "$tmp/top.png"
magick "$tmp/base.png" "$tmp/top.png" -compose over -composite -modulate 100,35,100 "$tmp/merged.png"
# The last few degrees round each pole are patchy (long shadows, and the colour
# mosaic’s ragged edge): blur them, wholly within 5° of each pole, fading out by 7°.
magick -size 2048x40 gradient:white-black \( -size 2048x944 xc:black \) \( -size 2048x40 gradient:black-white \) \
  -append -level 0,30% "$tmp/poles.png"
magick "$tmp/merged.png" \( +clone -blur 0x10 \) "$tmp/poles.png" -composite -quality 88 "$out/mercury.jpg"
echo "Wrote $out/mercury.jpg ($(wc -c < "$out/mercury.jpg") bytes)"

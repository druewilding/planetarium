#!/bin/sh
# Fetches the map of Venus into textures/venus.jpg: 2048 × 1024, longitude and
# latitude evenly spaced (180° W at the left, 0° in the middle, the north pole at
# the top), as the other worlds' maps are.
#
# It's Magellan's radar mosaic from the USGS map server, in the colours it's
# usually shown in: radar sees through the clouds, and shows rough ground (lava
# flows, mountains, crater rims) bright and smooth plains dark. The orange is
# chosen to match the light at the ground (as Venera 13 photographed it): no eye
# could see the planet like this. The gaps in Magellan's coverage are already
# filled in that layer (a few show as smooth stripes in the far north).
#
# It's only for the map of places: from above, the globe is the top of the
# clouds (see cloudTopsMap in src/clouds.js).
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-venus-map.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
WMS="https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/venus/venus_simp_cyl.map&SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=2048&HEIGHT=1024&FORMAT=image/png"
curl -sf -o "$tmp/colour.png" "$WMS&LAYERS=MAGELLAN_color"
# (Toned down to about two fifths of its colour, as Mercury's map is toned down: at full
# strength it looks like lava, not rock in a dim orange light.)
magick "$tmp/colour.png" -alpha off -modulate 100,40,100 -quality 85 "$out/venus.jpg"
echo "Wrote $out/venus.jpg ($(wc -c < "$out/venus.jpg") bytes)"

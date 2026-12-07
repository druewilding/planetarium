#!/bin/sh
# Fetches the maps of Mars's two moons into textures/phobos.jpg (4096 × 2048) and
# textures/deimos.jpg (2048 × 1024): longitude and latitude evenly spaced (180° W at
# the left, 0° in the middle, facing Mars, the north pole at the top), as the other
# worlds' maps are.
#
# Phobos: the USGS's global mosaic of Mars Express's sharpest pictures (its Super
# Resolution Channel) with Viking's filling in (Willner and others, 2008), 16 pixels
# a degree. A few patches near the poles were never photographed, and are black: they
# are filled from the USGS's shaded relief map, drawn from Viking's pictures, brought
# to the same brightness.
#
# Deimos: Philip Stooke's map from Viking's pictures (2001), on Peter Thomas's shape
# model, from the USGS's map server. Its southern third was hardly seen, and is smooth.
#
# Both are grey: they're tinted the dark, slightly reddish grey both moons are (as
# satellites.js has them), and the shader adds the shadows.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-mars-moon-maps.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
WMS="https://planetarymaps.usgs.gov/cgi-bin/mapserv?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&FORMAT=image/png&LAYERS=VIKING"
TINT="-channel G -evaluate multiply 0.94 -channel B -evaluate multiply 0.88 +channel"

# Phobos.
curl -sfL -o "$tmp/phobos.tif" "https://planetarymaps.usgs.gov/mosaic/Phobos_ME_SRC_Mosaic_Global_16ppd.tif"
curl -sf -o "$tmp/relief.png" "$WMS&map=/maps/mars/phobos_simp_cyl.map&WIDTH=4096&HEIGHT=2048"
magick "$tmp/phobos.tif" -resize 4096x2048! -colorspace Gray "$tmp/photo.png"
# (The gaps: black, grown a little and softened, so the fill blends in.)
magick "$tmp/photo.png" -blur 0x3 -threshold 10% -negate -morphology Dilate Disk:8 -blur 0x8 "$tmp/gaps.png"
# (The relief map, brought to the photo's brightness and contrast round about.)
mean=$(magick "$tmp/photo.png" -format "%[fx:mean]" info:)
sd=$(magick "$tmp/photo.png" -format "%[fx:standard_deviation]" info:)
magick "$tmp/relief.png" -colorspace Gray -normalize \
  -fx "$mean + (u - 0.5) * $sd * 2.5" "$tmp/fill.png"
magick "$tmp/photo.png" "$tmp/fill.png" "$tmp/gaps.png" -compose over -composite \
  -colorspace sRGB -type TrueColor $TINT -quality 88 "$out/phobos.jpg"
echo "Wrote $out/phobos.jpg ($(wc -c < "$out/phobos.jpg") bytes)"

# Deimos.
curl -sf -o "$tmp/deimos.png" "$WMS&map=/maps/mars/deimos_simp_cyl.map&WIDTH=2048&HEIGHT=1024"
magick "$tmp/deimos.png" -colorspace Gray -colorspace sRGB -type TrueColor $TINT -quality 88 "$out/deimos.jpg"
echo "Wrote $out/deimos.jpg ($(wc -c < "$out/deimos.jpg") bytes)"

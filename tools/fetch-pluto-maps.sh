#!/bin/sh
# Fetches the maps of Pluto and Charon into textures/pluto.jpg and textures/charon.jpg
# (2048 × 1024 each): longitude and latitude evenly spaced (180° W at the left, 0° in the
# middle, facing the other one, the north pole at the top), as the other worlds' maps are.
#
# Pluto's is NASA's colour map from New Horizons' pictures (blue, red and near-infrared, so
# its colours are stronger than the eye's: the pale heart, the dark red Belton Regio),
# from 0° E at the left, so turned half way round. Charon's is the USGS's mosaic (July 2017,
# 300 m a pixel, 80 MB), in black and white, tinted grey, with a reddish brown over its
# poles. New Horizons flew past in July 2015, when the south of each was in a night decades
# long, so it saw only the north, and the south down to about 30° S in places. The rest is
# made up, as on Triton's map (see fetch-triton-map.sh): each gap from the nearest ground
# seen north of it, stretched south and softened, with a little of the texture of the
# north, upside down and half way round.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-pluto-maps.sh textures (with
# CHARON_TIF=path, from a copy of Charon's mosaic already downloaded)
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -sf -o "$tmp/pluto.jpg" "https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/p/l/pluto_color_mapmosaic.jpg"
magick "$tmp/pluto.jpg" -resize "2048x1024!" -roll +1024+0 "$tmp/pluto-raw.png"
# (It has thin black streaks inside the ground seen, a few pixels wide: filled from round them.)
magick "$tmp/pluto-raw.png" -colorspace Gray -threshold 1% "$tmp/valid.png"
magick "$tmp/valid.png" -morphology Close Disk:5 "$tmp/valid.png" -compose minus_src -composite \
  -morphology Dilate Disk:2 -negate "$tmp/good.png"
magick "$tmp/pluto-raw.png" "$tmp/good.png" -compose multiply -composite -blur 0x6 "$tmp/sum.png"
magick "$tmp/good.png" -blur 0x6 "$tmp/weight.png"
magick "$tmp/pluto-raw.png" "$tmp/sum.png" "$tmp/weight.png" "$tmp/good.png" \
  -fx "u[3] > 0.5 ? u : (u[2] > 0.02 ? v / u[2] : 0)" "$tmp/pluto-colour.png"
if [ -n "$CHARON_TIF" ]; then cp "$CHARON_TIF" "$tmp/charon.tif"; else curl -sfL -o "$tmp/charon.tif" "https://planetarymaps.usgs.gov/mosaic/Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif"; fi
magick "$tmp/charon.tif" -resize "2048x1024!" -colorspace Gray "$tmp/charon-grey.png"

# Fill in the south of a map ($1, in colour or not), into $2: upside down, so the gaps are
# filled from the ground north of them, as Triton's are from the south.
fill() {
  magick "$1" -flip "$tmp/map.png"
  # (What was seen: white, shrunk a little, as the edges of the pictures are darkened. Black
  # shadows on the ground seen are small: filled in first.)
  magick "$tmp/map.png" -colorspace Gray -threshold 1% -morphology Close Disk:16 -morphology Erode Disk:12 "$tmp/seen.png"
  magick "$tmp/map.png" "$tmp/seen.png" -compose multiply -composite "$tmp/base.png"
  cp "$tmp/seen.png" "$tmp/known.png"
  for k in 2 4 8 16 32 64 128 256 512; do
    for f in base known; do
      magick "$tmp/$f.png" -background black -gravity south -splice 0x512 +gravity -roll +0-$k \
        -crop 2048x1024+0+0 +repage "$tmp/from$f.png"
    done
    mv "$tmp/frombase.png" "$tmp/from.png"
    magick "$tmp/fromknown.png" \( "$tmp/known.png" -negate \) -compose multiply -composite "$tmp/mask.png"
    magick "$tmp/base.png" "$tmp/from.png" "$tmp/mask.png" -compose over -composite "$tmp/base.png"
    magick "$tmp/known.png" "$tmp/fromknown.png" -compose lighten -composite "$tmp/known.png"
  done
  # (Softened, mostly along the rows, so the stretch doesn't show as streaks, with a little
  # of the ground's texture from the other side, upside down and half way round.)
  magick "$tmp/base.png" -virtual-pixel tile -morphology Convolve Blur:0x48 -blur 0x10 "$tmp/smooth.png"
  magick "$tmp/map.png" \( +clone -blur 0x8 \) -fx "u - v + 0.5" -flip -roll +1024+0 "$tmp/detail.png"
  magick "$tmp/smooth.png" "$tmp/detail.png" -fx "u + 0.5 * (v - 0.5)" "$tmp/fill.png"
  magick "$tmp/seen.png" -morphology Erode Disk:6 -blur 0x10 "$tmp/soft.png"
  magick "$tmp/fill.png" "$tmp/map.png" "$tmp/soft.png" -compose over -composite -flip "$2"
}
fill "$tmp/pluto-colour.png" "$tmp/pluto-filled.png"
fill "$tmp/charon-grey.png" "$tmp/charon-filled.png"

magick "$tmp/pluto-filled.png" -quality 80 "$out/pluto.jpg"
echo "Wrote $out/pluto.jpg ($(wc -c < "$out/pluto.jpg") bytes)"

# Charon: grey, a little warm, and reddish brown from about 65° towards each pole.
magick -size 2048x1024 gradient:white-black -fx "abs(2 * u - 1)" -level 70%,92% "$tmp/poles.png"
magick "$tmp/charon-filled.png" -colorspace sRGB \
  -channel R -evaluate multiply 1.0 -channel G -evaluate multiply 0.98 -channel B -evaluate multiply 0.95 +channel \
  "$tmp/grey-tint.png"
magick "$tmp/charon-filled.png" -colorspace sRGB \
  -channel R -evaluate multiply 1.15 -channel G -evaluate multiply 0.8 -channel B -evaluate multiply 0.62 +channel \
  "$tmp/red-tint.png"
magick "$tmp/grey-tint.png" "$tmp/red-tint.png" "$tmp/poles.png" -compose over -composite -quality 80 "$out/charon.jpg"
echo "Wrote $out/charon.jpg ($(wc -c < "$out/charon.jpg") bytes)"

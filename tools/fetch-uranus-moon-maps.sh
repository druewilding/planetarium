#!/bin/sh
# Fetches the maps of Uranus's five big moons into textures/miranda.jpg, ariel.jpg,
# umbriel.jpg, titania.jpg and oberon.jpg (2048 × 1024): longitude and latitude evenly
# spaced (180° W at the left, 0° in the middle, facing Uranus, the north pole at the top),
# as the other worlds' maps are.
#
# They're the USGS's maps from Voyager 2's pictures, in grey, as NASA's 3D Resources
# publish them (1440 × 720, already with 0° in the middle). Voyager flew past in January
# 1986, when their south poles faced the Sun, so it saw only their southern halves (and
# Miranda's down to about 15° S in places): the rest is black. Here it's filled in, made
# up: from the map itself, turned upside down and half way round (so the two halves don't
# match mark for mark), softened, and its contrast taken half way to the average grey.
# Where that's black too (near the equator, where neither half was seen), it's filled from
# a third of the way round, and so on, then from further south (Miranda and Titania were
# seen only well south of the equator in most places): the further it's taken from, the
# more it's softened, and anything left is the average grey. Then each is tinted: Titania and Oberon a little reddish, the others grey.
#
# Needs curl and ImageMagick. Usage: sh tools/fetch-uranus-moon-maps.sh textures
set -e
out="${1:-textures}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
NASA3D="https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/Images%20and%20Textures"

# A moon's map ($1, its name in NASA's files $2), tinted (red, green and blue multiplied
# by $3, $4 and $5).
moon() {
  curl -sfL -o "$tmp/$1.tif" "$NASA3D/Uranus%20-%20$2/Uranus%20-%20$2.tif"
  magick "$tmp/$1.tif" -colorspace Gray -resize "2048x1024!" "$tmp/src.png"
  # (The average of the part that was seen, not counting the black.)
  mean=$(magick "$tmp/src.png" \( +clone -threshold 2% \) -compose multiply -composite -format "%[fx:mean]" info:)
  seen=$(magick "$tmp/src.png" -threshold 2% -format "%[fx:mean]" info:)
  grey=$(echo "255 * $mean / $seen" | bc -l | cut -d. -f1)
  # (What was seen: white. The gaps: black, grown a little and softened, so the fill blends in.)
  magick "$tmp/src.png" -threshold 2% "$tmp/seen.png"
  soft() { magick "$1" -negate -morphology Dilate Disk:6 -blur 0x6 "$2"; }
  soft "$tmp/seen.png" "$tmp/gaps.png"
  magick "$tmp/src.png" \( -size 2048x1024 "xc:rgb($grey,$grey,$grey)" -colorspace Gray \) "$tmp/gaps.png" \
    -compose over -composite "$tmp/filled.png"
  # (The made-up part: the seen part upside down and half way round, softened; then, where
  # that was never seen either, near the equator, the seen part from a third of the way
  # round, and so on, and then from further south.)
  cp "$tmp/filled.png" "$tmp/fill.png"
  cp "$tmp/seen.png" "$tmp/known.png"
  # (Each move, how much it's softened and how much of its contrast is kept: the further
  # from what was seen, the less, so its marks, Wunda's bright ring, say, don't show twice.)
  for step in "-flip -roll +1024+0|3|0.5" "-roll +683+0|6|0.3" "-roll +1365+0|6|0.3" "-flip -roll +341+0|6|0.3" \
    "-roll +512-128|8|0.25" "-roll +1536-192|8|0.25" "-roll +256-256|8|0.25"; do
    move="${step%%|*}"
    rest="${step#*|}"
    # shellcheck disable=SC2086
    magick "$tmp/filled.png" $move -blur "0x${rest%%|*}" -fx "$grey / 255 + ${rest#*|} * (u - $grey / 255)" "$tmp/from.png"
    # shellcheck disable=SC2086
    magick "$tmp/seen.png" $move -morphology Erode Disk:6 "$tmp/fromseen.png"
    soft "$tmp/known.png" "$tmp/unknown.png"
    magick "$tmp/unknown.png" \( "$tmp/fromseen.png" -blur 0x6 \) -compose multiply -composite "$tmp/mask.png"
    magick "$tmp/fill.png" "$tmp/from.png" "$tmp/mask.png" -compose over -composite "$tmp/fill.png"
    magick "$tmp/known.png" "$tmp/fromseen.png" -compose lighten -composite "$tmp/known.png"
  done
  magick "$tmp/src.png" "$tmp/fill.png" "$tmp/gaps.png" -compose over -composite -colorspace sRGB -type TrueColor \
    -channel R -evaluate multiply "$3" -channel G -evaluate multiply "$4" -channel B -evaluate multiply "$5" \
    +channel -quality 72 "$out/$1.jpg"
  echo "Wrote $out/$1.jpg ($(wc -c < "$out/$1.jpg") bytes)"
}

moon miranda Miranda 1 1 1
moon ariel Ariel 1 1 1
moon umbriel Umbriel 1 1 1
moon titania Titania 1 0.97 0.94
moon oberon Oberon 1 0.95 0.91

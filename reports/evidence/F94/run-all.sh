#!/bin/bash
# F94: the browser proof on the BUILT site, in the two engines, the two widths, with and without «reduce motion», and once without the view
# transitions (the way A).   reports/evidence/F94/run-all.sh <dist>
set -u
DIST="${1:?give the folder of the built site}"
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$HERE/raw"
failed=0
for engine in chromium webkit; do
  for width in 1280 390; do
    for motion in full reduce; do
      ENGINE=$engine WIDTH=$width MOTION=$motion node "$HERE/browser-proof.mjs" "$DIST" > "$HERE/raw/run-$engine-$width-$motion.txt" 2>&1 || failed=1
      tail -1 "$HERE/raw/run-$engine-$width-$motion.txt"
    done
  done
done
for width in 1280 390; do
  ENGINE=chromium WIDTH=$width MOTION=full VT=off node "$HERE/browser-proof.mjs" "$DIST" > "$HERE/raw/run-chromium-$width-full-no-vt.txt" 2>&1 || failed=1
  tail -1 "$HERE/raw/run-chromium-$width-full-no-vt.txt"
done
exit $failed

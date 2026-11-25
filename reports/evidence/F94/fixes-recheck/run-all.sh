#!/bin/bash
# F94 · the judge's recheck of the fixes (UAT-325, 326, 328, 329), from the root of the working tree, through the machine's queue:
#   bash reports/evidence/F94/fixes-recheck/run-all.sh
# The same method as reports/evidence/F94/recheck (judge.mjs, proto-frames.mjs, the judge's kit config), plus fixes.mjs (the four fixes, looked at one by one).
set -u
R=reports/evidence/F94/fixes-recheck
mkdir -p $R/raw
for engine in chromium webkit; do for width in 1280 390; do for motion in full reduce; do
  ENGINE=$engine WIDTH=$width MOTION=$motion node $R/judge.mjs dist > $R/raw/judge-$engine-$width-$motion.txt 2>&1
done; done; done
for width in 1280 390; do ENGINE=chromium WIDTH=$width MOTION=full VT=off node $R/judge.mjs dist > $R/raw/judge-chromium-$width-full-novt.txt 2>&1; done
for w in pc ph; do W=$w node mjrp-scripts/visual_parity/run.mjs $R/run/f94.config.mjs > $R/raw/sensor-f94-$w.txt 2>&1; echo "exit=$?" >> $R/raw/sensor-f94-$w.txt; done
ENGINE=chromium node $R/proto-frames.mjs > $R/raw/proto-frames.txt 2>&1
tail -n 1 $R/raw/judge-*.txt; tail -n 3 $R/raw/sensor-f94-*.txt $R/raw/proto-frames.txt

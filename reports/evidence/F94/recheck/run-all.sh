#!/bin/bash
# F94 · the judge's recheck, all of it, from the root of the working tree (through the machine's queue):
#   MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender MJRP_HEAVY_NICE=off python3 mjrp-scripts/machine_load.py run --label f94-judge-runs --wait 3600 -- \
#     bash reports/evidence/F94/recheck/run-all.sh
# 1 the project's sensor (sensors.visual; the Home is at /start since F85, the config's own switch)  2 the judge's F94 config, both widths
# 3 the motion on the real clock and the frames at fixed ms: 2 engines x 2 widths x motion full / reduce, and Chromium without view transitions
set -u
R=reports/evidence/F94/recheck
mkdir -p $R/raw
VISUAL_HOME_PATH=/start VISUAL_EVIDENCE_DIR=../../$R/sensor node mjrp-scripts/visual_parity/run.mjs test/visual/visual.config.mjs > $R/raw/sensor-project.txt 2>&1; echo "exit=$?" >> $R/raw/sensor-project.txt
for w in pc ph; do W=$w node mjrp-scripts/visual_parity/run.mjs $R/run/f94.config.mjs > $R/raw/sensor-f94-$w.txt 2>&1; echo "exit=$?" >> $R/raw/sensor-f94-$w.txt; done
for engine in chromium webkit; do for width in 1280 390; do for motion in full reduce; do
  ENGINE=$engine WIDTH=$width MOTION=$motion node $R/judge.mjs dist > $R/raw/judge-$engine-$width-$motion.txt 2>&1
done; done; done
for width in 1280 390; do ENGINE=chromium WIDTH=$width MOTION=full VT=off node $R/judge.mjs dist > $R/raw/judge-chromium-$width-full-novt.txt 2>&1; done
tail -n 1 $R/raw/judge-*.txt

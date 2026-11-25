#!/bin/bash
# F94 · the judge, second part (through the machine's queue): the judge's F94 kit config at both widths, the prototype's frames and the pairs,
# and the fire that runs again when a slow screen arrives.
set -u
R=reports/evidence/F94/recheck
for w in pc ph; do W=$w node mjrp-scripts/visual_parity/run.mjs $R/run/f94.config.mjs > $R/raw/sensor-f94-$w.txt 2>&1; echo "exit=$?" >> $R/raw/sensor-f94-$w.txt; done
ENGINE=chromium node $R/proto-frames.mjs > $R/raw/proto-frames.txt 2>&1
node $R/replay.mjs dist > $R/raw/replay-run.txt 2>&1
tail -n 3 $R/raw/sensor-f94-pc.txt $R/raw/sensor-f94-ph.txt $R/raw/proto-frames.txt $R/raw/replay-run.txt

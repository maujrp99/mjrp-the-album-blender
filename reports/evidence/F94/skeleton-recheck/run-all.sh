#!/bin/bash
# F94 UAT-327 recheck: the earlier judges re-run on the fix (cwd = the worktree)
S=/private/tmp/claude-501/-Users-maujrp-mjrp-projects-MJRP-AlbumsBalancedPlaylists-v0--claude-worktrees-fix-albums-loading-and-cache-d92daf/51dfc930-aae7-48cd-ba9b-2140b7676e80/scratchpad/skeleton-recheck
for engine in chromium webkit; do for width in 1280 390; do for motion in full reduce; do
  ENGINE=$engine WIDTH=$width MOTION=$motion node $S/judge.mjs dist > $S/raw/judge-$engine-$width-$motion.txt 2>&1
done; done; done
for width in 1280 390; do ENGINE=chromium WIDTH=$width MOTION=full VT=off node $S/judge.mjs dist > $S/raw/judge-chromium-$width-full-novt.txt 2>&1; done
node $S/fixes.mjs dist > $S/raw/fixes.txt 2>&1
WIN=1 node $S/fixes-window.mjs dist > $S/raw/fixes-window.txt 2>&1
echo done > $S/raw/ALLDONE

# skel probe · 144/156

```
PASS  after · chromium-1280 · fast · no skeleton, ever
PASS  after · chromium-1280 · fast · ends 250–420 ms  [["screen-held","",90,0,106],["moving screen-passag","::view-transition-group(root)",250,0,306],["moving screen-passag","::view-transition-new(app-screen)",210,90,354],["moving screen-passag","::view-transition-old(app-screen)",90,0,139]]
PASS  after · chromium-1280 · slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms  [90,4,103]
PASS  after · chromium-1280 · slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)  [170,[210,170,402]]
PASS  after · chromium-1280 · slow · no VT spent on skeleton, old screen never flashes back  [false,0]
PASS  after · chromium-1280 · slow · screen arrives, skeleton gone
PASS  after · chromium-1280 · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 98, skeleton null)  {"arrival":98,"skeleton":null,"rises":0}
PASS  after · chromium-1280 · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 153, skeleton null)  {"arrival":153,"skeleton":null,"rises":0}
PASS  after · chromium-1280 · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 185, skeleton null)  {"arrival":185,"skeleton":null,"rises":0}
PASS  after · chromium-1280 · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
FAIL  after · chromium-1280 · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":1,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-1280 · no error of the page
PASS  after · chromium-1280 · only 127.0.0.1 was reached  fonts.googleapis.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
PASS  after · chromium-1280-reduce · fast · no skeleton, ever
PASS  after · chromium-1280-reduce · fast · ends 250–420 ms  []
FAIL  after · chromium-1280-reduce · slow reduce · old screen gone ≤ 150 ms  {"gone":155,"skT":155,"rises":0}
PASS  after · chromium-1280-reduce · slow reduce · skeleton in the page 140–200 ms  155
PASS  after · chromium-1280-reduce · slow reduce · nothing moves (no fade/scale animation on held or skeleton)  [null,null]
PASS  after · chromium-1280-reduce · slow · screen arrives, skeleton gone
PASS  after · chromium-1280-reduce · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 71, skeleton null)  {"arrival":71,"skeleton":null,"rises":0}
PASS  after · chromium-1280-reduce · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 114, skeleton null)  {"arrival":114,"skeleton":null,"rises":0}
PASS  after · chromium-1280-reduce · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 147, skeleton null)  {"arrival":147,"skeleton":null,"rises":0}
PASS  after · chromium-1280-reduce · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-1280-reduce · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-1280-reduce · no error of the page
PASS  after · chromium-1280-reduce · only 127.0.0.1 was reached  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
PASS  after · chromium-390 · fast · no skeleton, ever
PASS  after · chromium-390 · fast · ends 250–420 ms  [["screen-held","",90,0,116],["moving screen-passag","::view-transition-group(root)",250,0,316],["moving screen-passag","::view-transition-new(app-screen)",210,90,366],["moving screen-passag","::view-transition-old(app-screen)",90,0,148]]
PASS  after · chromium-390 · slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms  [90,13,112]
PASS  after · chromium-390 · slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)  [162,[210,162,396]]
PASS  after · chromium-390 · slow · no VT spent on skeleton, old screen never flashes back  [false,0]
PASS  after · chromium-390 · slow · screen arrives, skeleton gone
PASS  after · chromium-390 · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 113, skeleton null)  {"arrival":113,"skeleton":null,"rises":0}
PASS  after · chromium-390 · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 140, skeleton null)  {"arrival":140,"skeleton":null,"rises":0}
PASS  after · chromium-390 · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 179, skeleton null)  {"arrival":179,"skeleton":null,"rises":0}
PASS  after · chromium-390 · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
FAIL  after · chromium-390 · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":1,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-390 · no error of the page
PASS  after · chromium-390 · only 127.0.0.1 was reached  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
PASS  after · chromium-390-reduce · fast · no skeleton, ever
PASS  after · chromium-390-reduce · fast · ends 250–420 ms  []
FAIL  after · chromium-390-reduce · slow reduce · old screen gone ≤ 150 ms  {"gone":164,"skT":164,"rises":0}
PASS  after · chromium-390-reduce · slow reduce · skeleton in the page 140–200 ms  164
PASS  after · chromium-390-reduce · slow reduce · nothing moves (no fade/scale animation on held or skeleton)  [null,null]
PASS  after · chromium-390-reduce · slow · screen arrives, skeleton gone
PASS  after · chromium-390-reduce · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 78, skeleton null)  {"arrival":78,"skeleton":null,"rises":0}
PASS  after · chromium-390-reduce · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 110, skeleton null)  {"arrival":110,"skeleton":null,"rises":0}
PASS  after · chromium-390-reduce · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 149, skeleton null)  {"arrival":149,"skeleton":null,"rises":0}
PASS  after · chromium-390-reduce · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-390-reduce · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-390-reduce · no error of the page
PASS  after · chromium-390-reduce · only 127.0.0.1 was reached  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
PASS  after · webkit-1280 · fast · no skeleton, ever
PASS  after · webkit-1280 · fast · ends 250–420 ms  [["moving screen-passag","::view-transition-old(root)",250,0,17],["moving screen-passag","::view-transition-old(root)",250,0,17],["screen-held","",90,0,114],["moving screen-passag","::view-transition-group(root)",250,0,314],["moving screen-passag","::view-transition-old(root)",250,0,314],["moving screen-passag","::view-transition-old(root)",250,0,314],["moving screen-passag","::view-transition-old
PASS  after · webkit-1280 · slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms  [90,18,106]
PASS  after · webkit-1280 · slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)  [174,[210,174,406]]
PASS  after · webkit-1280 · slow · no VT spent on skeleton, old screen never flashes back  [false,0]
PASS  after · webkit-1280 · slow · screen arrives, skeleton gone
PASS  after · webkit-1280 · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 98, skeleton null)  {"arrival":98,"skeleton":null,"rises":0}
PASS  after · webkit-1280 · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 168, skeleton null)  {"arrival":168,"skeleton":null,"rises":0}
PASS  after · webkit-1280 · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 200, skeleton null)  {"arrival":200,"skeleton":null,"rises":0}
PASS  after · webkit-1280 · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
FAIL  after · webkit-1280 · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":1,"end":"O Menu de Mistura","skeleton":false}
PASS  after · webkit-1280 · no error of the page
PASS  after · webkit-1280 · only 127.0.0.1 was reached  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
PASS  after · webkit-1280-reduce · fast · no skeleton, ever
PASS  after · webkit-1280-reduce · fast · ends 250–420 ms  []
FAIL  after · webkit-1280-reduce · slow reduce · old screen gone ≤ 150 ms  {"gone":171,"skT":171,"rises":0}
PASS  after · webkit-1280-reduce · slow reduce · skeleton in the page 140–200 ms  171
PASS  after · webkit-1280-reduce · slow reduce · nothing moves (no fade/scale animation on held or skeleton)  [null,null]
PASS  after · webkit-1280-reduce · slow · screen arrives, skeleton gone
PASS  after · webkit-1280-reduce · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 72, skeleton null)  {"arrival":72,"skeleton":null,"rises":0}
PASS  after · webkit-1280-reduce · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 135, skeleton null)  {"arrival":135,"skeleton":null,"rises":0}
PASS  after · webkit-1280-reduce · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 148, skeleton null)  {"arrival":148,"skeleton":null,"rises":0}
PASS  after · webkit-1280-reduce · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · webkit-1280-reduce · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · webkit-1280-reduce · no error of the page
PASS  after · webkit-1280-reduce · only 127.0.0.1 was reached  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
PASS  after · webkit-390 · fast · no skeleton, ever
PASS  after · webkit-390 · fast · ends 250–420 ms  [["moving screen-passag","::view-transition-old(root)",250,0,21],["moving screen-passag","::view-transition-old(root)",250,0,21],["screen-held","",90,0,109],["moving screen-passag","::view-transition-group(root)",250,0,310],["moving screen-passag","::view-transition-old(root)",250,0,310],["moving screen-passag","::view-transition-old(root)",250,0,310],["moving screen-passag","::view-transition-old
PASS  after · webkit-390 · slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms  [90,16,103]
PASS  after · webkit-390 · slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)  [168,[210,168,404]]
PASS  after · webkit-390 · slow · no VT spent on skeleton, old screen never flashes back  [false,0]
PASS  after · webkit-390 · slow · screen arrives, skeleton gone
PASS  after · webkit-390 · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 108, skeleton null)  {"arrival":108,"skeleton":null,"rises":0}
PASS  after · webkit-390 · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 141, skeleton null)  {"arrival":141,"skeleton":null,"rises":0}
PASS  after · webkit-390 · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 172, skeleton null)  {"arrival":172,"skeleton":null,"rises":0}
PASS  after · webkit-390 · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
FAIL  after · webkit-390 · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":1,"end":"O Menu de Mistura","skeleton":false}
PASS  after · webkit-390 · no error of the page
PASS  after · webkit-390 · only 127.0.0.1 was reached  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
PASS  after · webkit-390-reduce · fast · no skeleton, ever
PASS  after · webkit-390-reduce · fast · ends 250–420 ms  []
FAIL  after · webkit-390-reduce · slow reduce · old screen gone ≤ 150 ms  {"gone":179,"skT":179,"rises":0}
PASS  after · webkit-390-reduce · slow reduce · skeleton in the page 140–200 ms  179
PASS  after · webkit-390-reduce · slow reduce · nothing moves (no fade/scale animation on held or skeleton)  [null,null]
PASS  after · webkit-390-reduce · slow · screen arrives, skeleton gone
PASS  after · webkit-390-reduce · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 76, skeleton null)  {"arrival":76,"skeleton":null,"rises":0}
PASS  after · webkit-390-reduce · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 120, skeleton null)  {"arrival":120,"skeleton":null,"rises":0}
PASS  after · webkit-390-reduce · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 157, skeleton null)  {"arrival":157,"skeleton":null,"rises":0}
PASS  after · webkit-390-reduce · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · webkit-390-reduce · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · webkit-390-reduce · no error of the page
PASS  after · webkit-390-reduce · only 127.0.0.1 was reached  fonts.googleapis.com, apis.google.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
PASS  after · chromium-1280-novt · fast · no skeleton, ever
PASS  after · chromium-1280-novt · fast · ends 250–420 ms  [["screen-held","",100,0,108],["#app","",100,0,108],["#app","",200,0,325]]
PASS  after · chromium-1280-novt · slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms  [100,18,135]
PASS  after · chromium-1280-novt · slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)  [169,[200,169,385]]
PASS  after · chromium-1280-novt · slow · no VT spent on skeleton, old screen never flashes back  [false,0]
PASS  after · chromium-1280-novt · slow · screen arrives, skeleton gone
PASS  after · chromium-1280-novt · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 203, skeleton null)  {"arrival":203,"skeleton":null,"rises":0}
PASS  after · chromium-1280-novt · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 117, skeleton null)  {"arrival":117,"skeleton":null,"rises":0}
PASS  after · chromium-1280-novt · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 150, skeleton null)  {"arrival":150,"skeleton":null,"rises":0}
PASS  after · chromium-1280-novt · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
FAIL  after · chromium-1280-novt · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":6,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-1280-novt · no error of the page
PASS  after · chromium-1280-novt · only 127.0.0.1 was reached  fonts.googleapis.com, identitytoolkit.googleapis.com, firestore.googleapis.com, www.google.com
PASS  after · chromium-1280-novt-reduce · fast · no skeleton, ever
PASS  after · chromium-1280-novt-reduce · fast · ends 250–420 ms  []
FAIL  after · chromium-1280-novt-reduce · slow reduce · old screen gone ≤ 150 ms  {"gone":159,"skT":159,"rises":0}
PASS  after · chromium-1280-novt-reduce · slow reduce · skeleton in the page 140–200 ms  159
PASS  after · chromium-1280-novt-reduce · slow reduce · nothing moves (no fade/scale animation on held or skeleton)  [null,null]
PASS  after · chromium-1280-novt-reduce · slow · screen arrives, skeleton gone
PASS  after · chromium-1280-novt-reduce · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 71, skeleton null)  {"arrival":71,"skeleton":null,"rises":0}
PASS  after · chromium-1280-novt-reduce · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 114, skeleton null)  {"arrival":114,"skeleton":null,"rises":0}
PASS  after · chromium-1280-novt-reduce · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 151, skeleton null)  {"arrival":151,"skeleton":null,"rises":0}
PASS  after · chromium-1280-novt-reduce · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-1280-novt-reduce · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-1280-novt-reduce · no error of the page
PASS  after · chromium-1280-novt-reduce · only 127.0.0.1 was reached  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
PASS  after · chromium-390-novt · fast · no skeleton, ever
PASS  after · chromium-390-novt · fast · ends 250–420 ms  [["screen-held","",100,0,101],["#app","",100,0,101],["#app","",200,0,334]]
PASS  after · chromium-390-novt · slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms  [100,12,129]
PASS  after · chromium-390-novt · slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)  [162,[200,162,394]]
PASS  after · chromium-390-novt · slow · no VT spent on skeleton, old screen never flashes back  [false,0]
PASS  after · chromium-390-novt · slow · screen arrives, skeleton gone
PASS  after · chromium-390-novt · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 202, skeleton null)  {"arrival":202,"skeleton":null,"rises":0}
PASS  after · chromium-390-novt · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 235, skeleton null)  {"arrival":235,"skeleton":null,"rises":0}
PASS  after · chromium-390-novt · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 145, skeleton null)  {"arrival":145,"skeleton":null,"rises":0}
PASS  after · chromium-390-novt · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
FAIL  after · chromium-390-novt · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":6,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-390-novt · no error of the page
PASS  after · chromium-390-novt · only 127.0.0.1 was reached  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
PASS  after · chromium-390-novt-reduce · fast · no skeleton, ever
PASS  after · chromium-390-novt-reduce · fast · ends 250–420 ms  []
FAIL  after · chromium-390-novt-reduce · slow reduce · old screen gone ≤ 150 ms  {"gone":163,"skT":163,"rises":0}
PASS  after · chromium-390-novt-reduce · slow reduce · skeleton in the page 140–200 ms  163
PASS  after · chromium-390-novt-reduce · slow reduce · nothing moves (no fade/scale animation on held or skeleton)  [null,null]
PASS  after · chromium-390-novt-reduce · slow · screen arrives, skeleton gone
PASS  after · chromium-390-novt-reduce · arrive 60 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 79, skeleton null)  {"arrival":79,"skeleton":null,"rises":0}
PASS  after · chromium-390-novt-reduce · arrive 100 ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival 117, skeleton null)  {"arrival":117,"skeleton":null,"rises":0}
PASS  after · chromium-390-novt-reduce · arrive 135 ms factory delay · ends on the screen, one clean passage (arrival 151, skeleton null)  {"arrival":151,"skeleton":null,"rises":0}
PASS  after · chromium-390-novt-reduce · second tap after 60 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-390-novt-reduce · second tap after 600 ms · the old screen does not flash back, ends on Mistura, no skeleton left  {"rises":0,"end":"O Menu de Mistura","skeleton":false}
PASS  after · chromium-390-novt-reduce · no error of the page
PASS  after · chromium-390-novt-reduce · only 127.0.0.1 was reached  fonts.googleapis.com, firestore.googleapis.com, identitytoolkit.googleapis.com, www.google.com
```

```json
[
 {
  "tag": "chromium-1280",
  "slow": {
   "heldFade": [
    90,
    4,
    103
   ],
   "gone": 103,
   "skT": 170,
   "skAnim": [
    210,
    170,
    402
   ],
   "rises": 0
  },
  "arrive60": {
   "arrival": 98,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 153,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 185,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 1,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-1280-reduce",
  "slow": {
   "gone": 155,
   "skT": 155,
   "rises": 0
  },
  "arrive60": {
   "arrival": 71,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 114,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 147,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-390",
  "slow": {
   "heldFade": [
    90,
    13,
    112
   ],
   "gone": 112,
   "skT": 162,
   "skAnim": [
    210,
    162,
    396
   ],
   "rises": 0
  },
  "arrive60": {
   "arrival": 113,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 140,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 179,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 1,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-390-reduce",
  "slow": {
   "gone": 164,
   "skT": 164,
   "rises": 0
  },
  "arrive60": {
   "arrival": 78,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 110,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 149,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "webkit-1280",
  "slow": {
   "heldFade": [
    90,
    18,
    106
   ],
   "gone": 106,
   "skT": 174,
   "skAnim": [
    210,
    174,
    406
   ],
   "rises": 0
  },
  "arrive60": {
   "arrival": 98,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 168,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 200,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 1,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "webkit-1280-reduce",
  "slow": {
   "gone": 171,
   "skT": 171,
   "rises": 0
  },
  "arrive60": {
   "arrival": 72,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 135,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 148,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "webkit-390",
  "slow": {
   "heldFade": [
    90,
    16,
    103
   ],
   "gone": 103,
   "skT": 168,
   "skAnim": [
    210,
    168,
    404
   ],
   "rises": 0
  },
  "arrive60": {
   "arrival": 108,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 141,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 172,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 1,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "webkit-390-reduce",
  "slow": {
   "gone": 179,
   "skT": 179,
   "rises": 0
  },
  "arrive60": {
   "arrival": 76,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 120,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 157,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-1280-novt",
  "slow": {
   "heldFade": [
    100,
    18,
    135
   ],
   "gone": 135,
   "skT": 169,
   "skAnim": [
    200,
    169,
    385
   ],
   "rises": 0
  },
  "arrive60": {
   "arrival": 203,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 117,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 150,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 6,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-1280-novt-reduce",
  "slow": {
   "gone": 159,
   "skT": 159,
   "rises": 0
  },
  "arrive60": {
   "arrival": 71,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 114,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 151,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-390-novt",
  "slow": {
   "heldFade": [
    100,
    12,
    129
   ],
   "gone": 129,
   "skT": 162,
   "skAnim": [
    200,
    162,
    394
   ],
   "rises": 0
  },
  "arrive60": {
   "arrival": 202,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 235,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 145,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 6,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 },
 {
  "tag": "chromium-390-novt-reduce",
  "slow": {
   "gone": 163,
   "skT": 163,
   "rises": 0
  },
  "arrive60": {
   "arrival": 79,
   "skeleton": null,
   "rises": 0
  },
  "arrive100": {
   "arrival": 117,
   "skeleton": null,
   "rises": 0
  },
  "arrive135": {
   "arrival": 151,
   "skeleton": null,
   "rises": 0
  },
  "second60": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  },
  "second600": {
   "rises": 0,
   "end": "O Menu de Mistura",
   "skeleton": false
  }
 }
]
```